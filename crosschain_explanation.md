# Penjelasan Proses Cross-Chain (RLUSD ke USDC via Bitget)

Dokumen ini menjelaskan secara rinci alur proses cross-chain dari perspektif pengguna di UI hingga bagaimana Bitget memproses transaksi di sisi backend.




## 1. Interaksi Pengguna di UI (Aplikasi Cross-Chain)

Proses dimulai ketika pengguna berinteraksi dengan antarmuka aplikasi cross-chain yang telah kita buat. Langkah-langkahnya adalah sebagai berikut:

1.  **Import XRPL Seed:** Pengguna memasukkan `XRPL Seed` mereka ke dalam kolom yang disediakan. Seed ini digunakan untuk mendapatkan alamat dompet XRPL pengguna dan memverifikasi kepemilikan RLUSD. Penting untuk dicatat bahwa seed ini tidak disimpan oleh aplikasi, melainkan hanya digunakan secara temporer untuk menandatangani transaksi.
2.  **Tampilan Saldo RLUSD:** Setelah seed diimpor, aplikasi akan memanggil API backend (`/api/xrpl/account-info`) untuk mendapatkan informasi akun XRPL pengguna, termasuk saldo XRP dan saldo RLUSD. Saldo RLUSD ini kemudian ditampilkan di UI.
3.  **Input Transaksi:** Pengguna kemudian memasukkan jumlah RLUSD yang ingin mereka transfer, memilih `Destination Network` (misalnya, Ethereum, Binance Smart Chain, dll.), dan memasukkan `Destination Address` di jaringan tujuan tersebut.
4.  **Mulai Transaksi Cross-Chain:** Setelah semua informasi diisi, pengguna mengklik tombol `Start CrossChain Transaction`. Ini akan memicu panggilan API ke backend (`/api/crosschain/start-crosschain`) dengan membawa data `rlusd_amount`, `destination_network`, `xrpl_seed`, dan `destination_address`.




## 2. Proses di Backend (Aplikasi Cross-Chain)

Ketika tombol `Start CrossChain Transaction` ditekan, backend aplikasi kita akan menjalankan serangkaian langkah-langkah terotomatisasi:

1.  **Mendapatkan Alamat Deposit Bitget (RLUSD):**
    *   Backend memanggil fungsi `bitgetService.getDepositAddress("RLUSD", "XRPL")`.
    *   **Logika BitgetService:** Dalam implementasi kita, alamat deposit dan `Destination Tag` untuk RLUSD di Bitget telah di-*hardcode* menjadi `rGDreBvnHrX1get7na3J4oowN19ny4GzFn` dan `102717160`. Ini berarti backend tidak perlu memanggil API Bitget untuk mendapatkan alamat ini, melainkan langsung menggunakan nilai yang sudah ditentukan.
    *   **Tujuan:** Alamat ini adalah alamat dompet XRPL di Bitget yang akan menerima RLUSD dari pengguna.

2.  **Mengirim RLUSD dari XRPL ke Bitget:**
    *   Backend memanggil fungsi `xrplService.sendRLUSD(xrpl_seed, bitgetDepositAddress, rlusd_amount, destinationTag)`.
    *   **Logika XRPLService:**
        *   Koneksi ke jaringan XRPL (`wss://xrplcluster.com/`) dibuat.
        *   Dari `xrpl_seed` yang diberikan pengguna, dompet XRPL (`Wallet`) dibuat secara *on-the-fly*.
        *   Transaksi `Payment` disiapkan di XRPL, dengan `Account` pengirim adalah dompet pengguna, `Amount` adalah jumlah RLUSD yang ditentukan pengguna (dengan `currency` `524C555344000000000000000000000000000000` dan `issuer` `rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De`), dan `Destination` adalah alamat deposit Bitget yang telah di-*hardcode* beserta `DestinationTag`.
        *   Transaksi ditandatangani menggunakan seed pengguna (secara lokal, seed tidak pernah meninggalkan aplikasi).
        *   Transaksi disubmit ke jaringan XRPL.
    *   **Tujuan:** Mentransfer RLUSD dari dompet pengguna ke dompet Bitget di jaringan XRPL.

3.  **Bitget Membaca Deposit:**
    *   **Trigger:** Bitget memiliki sistem pemantauan (listener) yang terus-menerus memindai transaksi masuk di alamat deposit mereka di jaringan XRPL.
    *   **Bagaimana Deposit Dibaca:** Ketika transaksi RLUSD dari dompet pengguna tiba di alamat deposit Bitget, sistem Bitget akan:
        *   Mendeteksi transaksi masuk.
        *   Memverifikasi `Destination Tag` yang melekat pada transaksi. `Destination Tag` ini sangat krusial karena berfungsi sebagai identifikasi unik untuk akun pengguna di dalam sistem internal Bitget. Tanpa tag ini, Bitget tidak akan tahu ke akun pengguna mana deposit tersebut harus dikreditkan.
        *   Setelah verifikasi `Destination Tag` berhasil, Bitget akan mengkreditkan jumlah RLUSD yang diterima ke saldo RLUSD di akun internal pengguna di Bitget.
    *   **Penting:** Proses ini sepenuhnya otomatis di sisi Bitget. Aplikasi kita hanya perlu memastikan bahwa transaksi RLUSD dikirim dengan alamat dan `Destination Tag` yang benar.

4.  **Konversi RLUSD ke USDC di Bitget:**
    *   **Trigger:** Setelah deposit RLUSD berhasil dikreditkan ke akun pengguna di Bitget (yang dideteksi secara internal oleh Bitget), backend aplikasi kita memanggil fungsi `bitgetService.convertCurrency("RLUSD", "USDC", rlusd_amount)`.
    *   **Logika BitgetService:** Backend kita memanggil API konversi Bitget untuk menukar RLUSD yang baru saja didepositkan menjadi USDC. Jumlah USDC yang diterima akan sedikit lebih rendah karena adanya biaya konversi (disimulasikan sebagai 0.2% dalam kode kita).
    *   **Tujuan:** Mengubah aset dari RLUSD menjadi USDC di dalam ekosistem Bitget, mempersiapkannya untuk penarikan ke jaringan tujuan.

5.  **Penarikan USDC dari Bitget ke Jaringan Tujuan:**
    *   **Trigger:** Setelah konversi berhasil, backend aplikasi kita memanggil fungsi `bitgetService.withdraw("USDC", destination_address, destination_network, converted_amount)`.
    *   **Logika BitgetService:** Backend kita memanggil API penarikan Bitget. Bitget akan memproses penarikan USDC ke `destination_address` yang ditentukan pengguna di `destination_network` yang dipilih.
    *   **Tujuan:** Mengirim USDC dari Bitget ke dompet pengguna di jaringan blockchain tujuan (misalnya, Ethereum, Solana, dll.).




## 3. Kesimpulan

Secara keseluruhan, proses cross-chain ini mengandalkan Bitget sebagai jembatan terpusat. Aplikasi kita memfasilitasi pengiriman aset ke Bitget dan memicu operasi internal Bitget (konversi dan penarikan) melalui API mereka. Keberhasilan proses ini sangat bergantung pada:

*   **Akurasi Data:** Memastikan `Destination Tag` yang benar disertakan saat mengirim RLUSD ke Bitget.
*   **Ketersediaan API Bitget:** Bitget harus menyediakan API yang berfungsi untuk konversi dan penarikan.
*   **Ketersediaan Likuiditas:** Bitget harus memiliki likuiditas yang cukup untuk pasangan perdagangan RLUSD/USDC dan USDC di jaringan tujuan.

Dengan memahami setiap langkah ini, kita dapat memastikan bahwa aplikasi cross-chain berfungsi sesuai harapan dan memberikan pengalaman yang mulus bagi pengguna.

