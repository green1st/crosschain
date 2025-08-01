# CrossChain Bridge Application

Aplikasi crosschain bridge untuk mengkonversi RLUSD ke USDC dan mengirimkannya ke berbagai jaringan blockchain menggunakan Bitget sebagai jembatan.

## Arsitektur

### Frontend (React + Tailwind CSS)
- **Framework**: React dengan Vite
- **Styling**: Tailwind CSS + shadcn/ui components
- **Lokasi**: `/frontend`

### Backend (Flask)
- **Framework**: Flask dengan SQLAlchemy
- **Database**: SQLite
- **CORS**: Enabled untuk komunikasi frontend-backend
- **Lokasi**: `/backend`

## Alur Transaksi

1. **Input Pengguna**: 
   - Jumlah RLUSD yang akan di-crosschain
   - Pilihan jaringan tujuan (Ethereum, BSC, Solana, dll.)
   - XRPL seed untuk menandatangani transaksi
   - Alamat wallet tujuan

2. **Proses Backend**:
   - Mendapatkan alamat deposit Bitget untuk RLUSD
   - Mengirim RLUSD dari wallet pengguna ke Bitget
   - Konversi RLUSD ke USDC di Bitget
   - Withdraw USDC ke alamat tujuan di jaringan yang dipilih

3. **Progress Tracking**:
   - 25%: Mengirim RLUSD ke Bitget
   - 50%: Konversi RLUSD ke USDC
   - 75%: Penarikan USDC ke jaringan tujuan
   - 100%: Transaksi selesai

## API Endpoints

### `/api/crosschain/start-crosschain` (POST)
Memulai proses crosschain transaction.

**Request Body:**
```json
{
  "rlusd_amount": "100",
  "destination_network": "ethereum",
  "xrpl_seed": "your_xrpl_seed",
  "destination_address": "0x742d35Cc6634C0532925a3b8D4C2F8b4C4e4d5f"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "xrpl_transaction": "xrpl_tx_1754021597",
    "convert_order_id": "convert_1754021599",
    "withdraw_order_id": "withdraw_1754021601",
    "original_amount": "100",
    "converted_amount": "99.8",
    "destination_network": "ethereum",
    "destination_address": "0x742d35Cc6634C0532925a3b8D4C2F8b4C4e4d5f"
  }
}
```

### `/api/crosschain/supported-networks` (GET)
Mendapatkan daftar jaringan yang didukung.

### `/api/crosschain/transaction-status/<transaction_id>` (GET)
Mendapatkan status transaksi berdasarkan ID.

### `/api/crosschain/health` (GET)
Health check endpoint.

## Jaringan yang Didukung

- **Ethereum (ETH)** - ERC20
- **Binance Smart Chain (BNB)** - BEP20
- **Solana (SOL)** - SPL
- **Polygon (MATIC)** - Polygon
- **Arbitrum (ARB)** - Arbitrum
- **Optimism (OP)** - Optimism

## Setup dan Instalasi

### Prerequisites
- Node.js 20+
- Python 3.11+
- npm atau pnpm

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Backend Setup
```bash
cd backend
source venv/bin/activate
pip install -r requirements.txt
python src/main.py
```

### Build untuk Produksi
```bash
# Build frontend
cd frontend
npm run build

# Copy build ke backend static folder
cp -r dist/* ../backend/src/static/

# Jalankan backend
cd ../backend
source venv/bin/activate
python src/main.py
```

## Integrasi API Bitget

### Placeholder Implementation
Saat ini aplikasi menggunakan placeholder untuk API Bitget. Untuk implementasi real, Anda perlu:

1. **Mengisi kredensial API Bitget** di `/backend/src/routes/crosschain.py`:
   ```python
   self.api_key = "YOUR_BITGET_API_KEY"
   self.secret_key = "YOUR_BITGET_SECRET_KEY"
   self.passphrase = "YOUR_BITGET_PASSPHRASE"
   ```

2. **Mengaktifkan panggilan API real** dengan mengganti placeholder functions:
   - `get_deposit_address()`: Panggil `GET /api/spot/v1/wallet/deposit-address`
   - `convert_currency()`: Panggil `POST /api/spot/v1/convert`
   - `withdraw()`: Panggil `POST /api/spot/v1/wallet/withdrawal`

3. **Mengintegrasikan XRPL library** untuk transaksi XRPL real:
   ```bash
   pip install xrpl-py
   ```

### Endpoint API Bitget yang Digunakan

1. **Get Deposit Address**
   - Endpoint: `GET /api/spot/v1/wallet/deposit-address`
   - Parameters: `coin=RLUSD`, `chain=XRPL`

2. **Convert Currency**
   - Endpoint: `POST /api/spot/v1/convert`
   - Body: `fromCoin=RLUSD`, `toCoin=USDC`, `amount=100`

3. **Withdraw**
   - Endpoint: `POST /api/spot/v1/wallet/withdrawal`
   - Body: `coin=USDC`, `address=destination`, `chain=ERC20`, `amount=99.8`

## Keamanan

### Saat Ini (Development)
- XRPL seed disimpan sementara di frontend untuk demo
- Tidak ada validasi keamanan yang ketat

### Untuk Produksi
- **Jangan pernah** menyimpan seed atau private key di frontend
- Implementasikan enkripsi end-to-end untuk seed
- Gunakan HSM (Hardware Security Module) untuk menyimpan kunci API
- Implementasikan rate limiting dan monitoring
- Tambahkan 2FA untuk transaksi besar
- Audit keamanan menyeluruh

## Testing

Aplikasi telah ditest dengan:
- ✅ UI responsif dan fungsional
- ✅ Form validation
- ✅ Progress tracking
- ✅ API integration (placeholder)
- ✅ Error handling dasar
- ✅ Transaction summary display

## Deployment

Aplikasi siap untuk deployment dengan:
- Frontend build terintegrasi dengan backend
- CORS enabled
- Static file serving
- Environment variables support

## Catatan Penting

⚠️ **PERINGATAN**: Ini adalah prototipe dengan placeholder API. Jangan gunakan dengan dana real tanpa implementasi keamanan yang proper dan testing menyeluruh.

## Struktur File

```
crosschain-app/
├── frontend/
│   ├── src/
│   │   ├── components/ui/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── dist/ (build output)
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── crosschain.py
│   │   │   └── user.py
│   │   ├── models/
│   │   ├── static/ (frontend build)
│   │   └── main.py
│   ├── venv/
│   └── requirements.txt
└── README.md
```

## Kontribusi

Untuk mengembangkan aplikasi ini lebih lanjut:

1. Fork repository
2. Buat feature branch
3. Implementasikan fitur baru
4. Test secara menyeluruh
5. Submit pull request

## Lisensi

MIT License - Silakan gunakan dan modifikasi sesuai kebutuhan.

