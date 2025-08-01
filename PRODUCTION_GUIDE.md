# Panduan Implementasi Produksi

## ⚠️ PERINGATAN KEAMANAN

Aplikasi ini sudah menggunakan **implementasi XRPL dan Bitget API yang nyata**, namun menggunakan placeholder untuk kredensial API. **JANGAN GUNAKAN DENGAN DANA NYATA** tanpa mengganti kredensial API dengan yang sebenarnya.

## Perubahan yang Diperlukan untuk Transaksi Nyata

### 1. Setup Environment Variables

Buat file `.env` di direktori `backend/` berdasarkan `.env.example`:

```bash
cp .env.example .env
```

Kemudian edit file `.env` dan ganti dengan kredensial Bitget Anda yang sebenarnya:

```env
# Bitget API Configuration
BITGET_API_KEY=your_actual_bitget_api_key_here
BITGET_SECRET_KEY=your_actual_bitget_secret_key_here
BITGET_PASSPHRASE=your_actual_bitget_passphrase_here
BITGET_BASE_URL=https://api.bitget.com

# XRPL Configuration
XRPL_NETWORK=mainnet
XRPL_WEBSOCKET_URL=wss://xrplcluster.com/

# RLUSD Token Configuration (ganti dengan issuer RLUSD yang benar)
RLUSD_ISSUER=rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH

# Application Configuration
NODE_ENV=production
PORT=5000
```

### 2. Implementasi yang Sudah Siap

✅ **XRPL Integration:** Sudah menggunakan library `xrpl` yang sebenarnya
- Koneksi ke XRPL mainnet/testnet
- Signing dan submit transaksi RLUSD
- Error handling yang proper
- Automatic connect/disconnect

✅ **Bitget API Integration:** Sudah menggunakan API calls yang sebenarnya
- HMAC-SHA256 signature authentication
- Proper headers dan timestamp
- Real API endpoints untuk deposit, convert, withdraw
- Error handling dengan response dari Bitget

✅ **Security Features:**
- Environment variables untuk kredensial
- Proper error logging
- Input validation
- CORS configuration

### 3. Testing dengan Kredensial Nyata

Setelah mengganti kredensial di file `.env`:

1. **Test Bitget API Connection:**
   ```bash
   # Jalankan server
   npm start
   
   # Test health endpoint
   curl http://localhost:5000/api/health
   ```

2. **Test dengan Jumlah Kecil:**
   - Gunakan testnet XRPL terlebih dahulu
   - Test dengan jumlah RLUSD yang kecil
   - Verifikasi setiap step berhasil

3. **Monitor Logs:**
   - Semua step akan ter-log dengan emoji dan status
   - Error akan ditampilkan dengan detail
   - Transaction hash dan order ID akan ter-log

### 4. Keamanan Produksi

**Environment Variables:**
```bash
# Jangan commit file .env ke Git
echo ".env" >> .gitignore

# Set environment variables di production server
export BITGET_API_KEY="your_key"
export BITGET_SECRET_KEY="your_secret"
# dst...
```

**XRPL Seed Security:**
- Seed XRPL masih dikirim dari frontend (untuk demo)
- Untuk produksi, implementasikan signing di client-side
- Atau gunakan hardware wallet integration

### 5. Monitoring dan Logging

Aplikasi sudah include logging yang comprehensive:

```javascript
// Contoh log output:
🏦 Getting deposit address for RLUSD on XRPL...
✅ Deposit address retrieved: rBitgetAddress123...
💸 Sending 100 RLUSD from XRPL to rBitgetAddress123...
📝 Sender address: rUserAddress456...
🔄 Preparing transaction...
✍️  Signing transaction...
📡 Submitting transaction to XRPL...
✅ XRPL transaction successful! Hash: ABC123...
💱 Converting 100 RLUSD to USDC...
✅ Conversion successful. Order ID: convert_123...
💸 Withdrawing 99.80 USDC to 0x742d35... on ethereum...
✅ Withdrawal successful. Withdraw ID: withdraw_456...
🎉 CrossChain transaction completed successfully!
```

### 6. Error Handling

Aplikasi sudah include error handling untuk:
- XRPL connection issues
- Invalid seeds atau addresses
- Bitget API errors
- Network timeouts
- Invalid amounts

### 7. API Endpoints

**Health Check:**
```
GET /api/health
```
Response:
```json
{
  "status": "OK",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "environment": "production",
  "xrpl_network": "mainnet",
  "bitget_configured": true
}
```

**Supported Networks:**
```
GET /api/crosschain/supported-networks
```

**Start CrossChain:**
```
POST /api/crosschain/start-crosschain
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

