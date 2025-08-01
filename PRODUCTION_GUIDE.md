# Panduan Implementasi Produksi

## ⚠️ PERINGATAN KEAMANAN

Aplikasi ini saat ini menggunakan **PLACEHOLDER** untuk API Bitget dan XRPL. **JANGAN GUNAKAN DENGAN DANA NYATA** tanpa implementasi keamanan yang proper.

## Perubahan yang Diperlukan untuk Transaksi Nyata

### 1. Kredensial API Bitget

Buka file `backend/index.js` dan ganti placeholder di kelas `BitgetService`:

```javascript
class BitgetService {
    constructor() {
        // GANTI DENGAN KREDENSIAL BITGET ANDA
        this.api_key = "YOUR_ACTUAL_BITGET_API_KEY";
        this.secret_key = "YOUR_ACTUAL_BITGET_SECRET_KEY"; 
        this.passphrase = "YOUR_ACTUAL_BITGET_PASSPHRASE";
        this.base_url = "https://api.bitget.com";
    }
}
```

### 2. Implementasi API Bitget Real

Ganti fungsi placeholder dengan panggilan API yang sebenarnya:

#### A. Get Deposit Address
```javascript
async getDepositAddress(coin, chain) {
    // Implementasi real menggunakan Bitget API
    // Contoh: const response = await axios.get(`${this.base_url}/api/spot/v1/wallet/deposit-address?coin=${coin}&chain=${chain}`, { headers: this._getHeaders("GET", `/api/spot/v1/wallet/deposit-address?coin=${coin}&chain=${chain}`)}); 
    // return response.data;
    return { code: '00000', data: { address: 'bitget_deposit_address_for_rlusd' } }; // Placeholder
}
```

#### B. Convert Currency
```javascript
async convertCurrency(fromCoin, toCoin, amount) {
    // Implementasi real menggunakan Bitget API
    // Contoh: const response = await axios.post(`${this.base_url}/api/spot/v1/convert`, { fromCoin, toCoin, amount }, { headers: this._getHeaders("POST", "/api/spot/v1/convert", { fromCoin, toCoin, amount })});
    // return response.data;
    const convertedAmount = parseFloat(amount) * 0.998; // Placeholder
    return { code: '00000', data: { orderId: `convert_${Date.now()}`, convertedAmount: convertedAmount.toFixed(2) } }; // Placeholder
}
```

#### C. Withdraw
```javascript
async withdraw(coin, address, chain, amount) {
    // Implementasi real menggunakan Bitget API
    // Contoh: const response = await axios.post(`${this.base_url}/api/spot/v1/wallet/withdrawal`, { coin, address, chain, amount }, { headers: this._getHeaders("POST", "/api/spot/v1/wallet/withdrawal", { coin, address, chain, amount })});
    // return response.data;
    return { code: '00000', data: { withdrawId: `withdraw_${Date.now()}` } }; // Placeholder
}
```

**Jangan lupa tambahkan fungsi `_getHeaders` untuk otentikasi Bitget API (sesuai dokumentasi Bitget).**

### 3. Implementasi XRPL Real

Install library XRPL:
```bash
cd backend
npm install xrpl
```

Ganti fungsi `sendRLUSD` di kelas `XRPLService`:

```javascript
const { Client, Wallet, xrpToDrops, IssuedCurrency } = require("xrpl");

class XRPLService {
    constructor() {
        // Gunakan mainnet untuk produksi
        this.client = new Client("wss://xrplcluster.com/");
        // Untuk testnet: new Client("wss://s.altnet.rippletest.net:51233/");
    }

    async sendRLUSD(seed, destination, amount, destinationTag = null) {
        await this.client.connect();
        try {
            const wallet = Wallet.fromSeed(seed);

            const payment = {
                TransactionType: "Payment",
                Account: wallet.classicAddress,
                Amount: {
                    currency: "RLUSD",
                    value: String(amount),
                    issuer: "rRLUSDIssuerAddress..." // GANTI dengan issuer RLUSD yang benar
                },
                Destination: destination,
                DestinationTag: destinationTag,
            };

            const prepared = await this.client.autofill(payment);
            const signed = wallet.sign(prepared);
            const result = await this.client.submitAndWait(signed.tx_blob);

            return {
                success: result.result.engine_result === "tesSUCCESS",
                txHash: result.result.hash,
                transaction: result.result
            };

        } catch (error) {
            console.error("XRPL Transaction Error:", error);
            return { success: false, error: error.message };
        } finally {
            await this.client.disconnect();
        }
    }
}
```

### 4. Environment Variables

Buat file `.env` di direktori `backend/`:

```env
BITGET_API_KEY=your_api_key_here
BITGET_SECRET_KEY=your_secret_key_here
BITGET_PASSPHRASE=your_passphrase_here
XRPL_NETWORK=mainnet
RLUSD_ISSUER=rRLUSDIssuerAddress...
```

Lalu update `backend/index.js` untuk menggunakan environment variables (misalnya dengan `dotenv`):

```javascript
require("dotenv").config();

class BitgetService {
    constructor() {
        this.api_key = process.env.BITGET_API_KEY;
        this.secret_key = process.env.BITGET_SECRET_KEY;
        this.passphrase = process.env.BITGET_PASSPHRASE;
        this.base_url = "https://api.bitget.com";
    }
}
```

Install `dotenv`:
```bash
npm install dotenv
```

### 5. Keamanan XRPL Seed

**SANGAT PENTING:** Jangan pernah menyimpan atau mengirim seed XRPL melalui frontend dalam produksi.

Implementasi yang lebih aman:

#### Option A: Hardware Wallet Integration
Integrasikan dengan hardware wallet seperti Ledger untuk signing.

#### Option B: Server-side Signing Service
Buat service terpisah untuk signing yang tidak expose seed ke frontend.

#### Option C: Client-side Signing
Gunakan library JavaScript XRPL untuk signing di client, hanya kirim signed transaction ke backend.

### 6. Error Handling & Logging

Tambahkan logging yang proper:

```javascript
// Di awal index.js
const winston = require("winston");

const logger = winston.createLogger({
    level: "info",
    format: winston.format.json(),
    transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: "error.log", level: "error" }),
        new winston.transports.File({ filename: "combined.log" }),
    ],
});

// Contoh penggunaan di route
app.post("/api/crosschain/start-crosschain", async (req, res) => {
    try {
        // ... existing code ...
        logger.info(`CrossChain transaction started for amount: ${rlusd_amount}`);

    } catch (error) {
        logger.error(`CrossChain Transaction Error: ${error.message}`);
        res.status(500).json({ success: false, message: error.message });
    }
});
```

Install `winston`:
```bash
npm install winston
```

### 7. Rate Limiting

Implementasikan rate limiting untuk mencegah abuse:

```javascript
const rateLimit = require("express-rate-limit");

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: "Too many requests from this IP, please try again after 15 minutes",
});

// Apply to all requests or specific routes
app.use(limiter);

// Contoh penggunaan di route
app.post("/api/crosschain/start-crosschain", limiter, async (req, res) => {
    // ... existing code ...
});
```

Install `express-rate-limit`:
```bash
npm install express-rate-limit
```

### 8. Database untuk Transaction Tracking

Implementasikan database untuk tracking transaksi (contoh menggunakan Mongoose dengan MongoDB):

```javascript
// Install mongoose
// npm install mongoose

const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    rlusdAmount: { type: String, required: true },
    usdcAmount: { type: String },
    destinationNetwork: { type: String, required: true },
    destinationAddress: { type: String, required: true },
    xrplTxHash: { type: String },
    bitgetConvertId: { type: String },
    bitgetWithdrawId: { type: String },
    status: { type: String, default: "pending" },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});

const Transaction = mongoose.model("Transaction", transactionSchema);

// Contoh penggunaan di route
app.post("/api/crosschain/start-crosschain", async (req, res) => {
    try {
        // ... existing code ...
        const newTransaction = new Transaction({
            userId: "someUserId", // Ganti dengan ID pengguna yang sebenarnya
            rlusdAmount: rlusd_amount,
            usdcAmount: convertResult.data.convertedAmount,
            destinationNetwork: destination_network,
            destinationAddress: destination_address,
            xrplTxHash: xrplTxResult.txHash,
            bitgetConvertId: convertResult.data.orderId,
            bitgetWithdrawId: withdrawResult.data.withdrawId,
            status: "completed",
        });
        await newTransaction.save();

    } catch (error) {
        // ... error handling ...
    }
});
```

### 9. Testing

Sebelum produksi, test dengan:

1. **Testnet XRPL** terlebih dahulu
2. **Bitget Sandbox** jika tersedia
3. **Jumlah kecil** di mainnet
4. **Load testing** untuk performa
5. **Security audit** oleh profesional

### 10. Monitoring & Alerts

Implementasikan monitoring untuk:
- Failed transactions
- API errors
- Unusual activity patterns
- System performance

## Checklist Produksi

- [ ] Kredensial API Bitget real
- [ ] Implementasi API Bitget real
- [ ] Implementasi XRPL real
- [ ] Environment variables
- [ ] Keamanan seed handling
- [ ] Error handling & logging
- [ ] Rate limiting
- [ ] Database transaction tracking
- [ ] Testing menyeluruh
- [ ] Monitoring & alerts
- [ ] Security audit
- [ ] Backup & recovery plan

## ⚠️ DISCLAIMER

Penggunaan aplikasi ini untuk transaksi finansial nyata adalah risiko Anda sendiri. Pastikan untuk melakukan audit keamanan menyeluruh dan testing ekstensif sebelum deployment produksi.



## Struktur File

```
crosschain-app/
├── frontend/
│   ├── src/
│   ├── public/
│   └── package.json
├── backend/
│   ├── index.js
│   ├── package.json
│   └── src/static/ (frontend build)
└── README.md
```

