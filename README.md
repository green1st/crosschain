# CrossChain Bridge - RLUSD to USDC

Aplikasi CrossChain Bridge yang memungkinkan pengguna untuk mengkonversi RLUSD dari XRPL menjadi USDC di berbagai jaringan blockchain menggunakan Bitget sebagai jembatan.

## 🚀 Fitur Utama

- **CrossChain Bridge:** Konversi RLUSD (XRPL) → USDC (Multi-chain)
- **Multi-Network Support:** Ethereum, BSC, Solana, Polygon, Arbitrum, Optimism
- **Real-time Progress Tracking:** Progress bar dengan status update
- **Secure Transaction:** Implementasi XRPL dan Bitget API yang nyata
- **User-friendly Interface:** UI modern dengan React + Tailwind CSS

## 🏗️ Arsitektur

```
User XRPL Wallet → Bitget Exchange → Destination Network
     (RLUSD)    →    (Convert)    →      (USDC)
```

**Alur Transaksi:**
1. 🏦 Dapatkan alamat deposit Bitget untuk RLUSD
2. 💸 Kirim RLUSD dari wallet XRPL user ke Bitget
3. 💱 Konversi RLUSD ke USDC di Bitget
4. 💸 Withdraw USDC dari Bitget ke jaringan tujuan

## 🛠️ Tech Stack

**Frontend:**
- React 18
- Tailwind CSS
- Shadcn/ui Components
- Lucide Icons

**Backend:**
- Node.js + Express.js
- XRPL Library (Real implementation)
- Bitget API Integration (Real implementation)
- Crypto-js untuk signature
- CORS enabled

## 📦 Instalasi

### Prerequisites
- Node.js 18+
- npm atau yarn

### Setup

1. **Clone Repository**
```bash
git clone https://github.com/Lasbon-Technology-Indonesia/crosschian.git
cd crosschian
```

2. **Setup Frontend**
```bash
cd frontend
npm install
npm run build
```

3. **Setup Backend**
```bash
cd ../backend
npm install
```

4. **Environment Configuration**
```bash
# Copy environment template
cp .env.example .env

# Edit .env dengan kredensial Bitget Anda
nano .env
```

5. **Copy Frontend Build**
```bash
cp -r ../frontend/dist/* src/static/
```

6. **Jalankan Aplikasi**
```bash
npm start
```

Aplikasi akan berjalan di `http://localhost:5000`

## ⚙️ Konfigurasi Environment

Buat file `.env` di direktori `backend/`:

```env
# Bitget API Configuration
BITGET_API_KEY=your_bitget_api_key_here
BITGET_SECRET_KEY=your_bitget_secret_key_here
BITGET_PASSPHRASE=your_bitget_passphrase_here
BITGET_BASE_URL=https://api.bitget.com

# XRPL Configuration
XRPL_NETWORK=mainnet
XRPL_WEBSOCKET_URL=wss://xrplcluster.com/
RLUSD_ISSUER=rN7n7otQDd6FczFgLdSqtcsAUxDkw6fzRH

# Application Configuration
NODE_ENV=production
PORT=5000
```

## 🔧 Implementasi

### XRPL Integration ✅
- **Library:** `xrpl` (official XRPL JavaScript library)
- **Features:** Real transaction signing, mainnet/testnet support
- **Security:** Proper wallet handling dan error management

### Bitget API Integration ✅
- **Authentication:** HMAC-SHA256 signature
- **Endpoints:** Deposit address, Convert, Withdrawal
- **Error Handling:** Comprehensive error responses

### Security Features ✅
- Environment variables untuk kredensial sensitif
- Input validation dan sanitization
- Proper error logging dan monitoring
- CORS configuration

## 🚦 Status Implementasi

| Component | Status | Description |
|-----------|--------|-------------|
| Frontend UI | ✅ Complete | React + Tailwind, responsive design |
| Backend API | ✅ Complete | Express.js dengan real API integration |
| XRPL Integration | ✅ Real | Menggunakan library `xrpl` official |
| Bitget API | ✅ Real | Real API calls dengan proper authentication |
| Error Handling | ✅ Complete | Comprehensive error management |
| Logging | ✅ Complete | Detailed logging dengan emoji status |

## 📋 Untuk Produksi

**Yang sudah siap:**
- ✅ Real XRPL transaction implementation
- ✅ Real Bitget API integration dengan signature
- ✅ Environment variables configuration
- ✅ Error handling dan logging
- ✅ Security best practices

**Yang perlu Anda lakukan:**
1. Ganti placeholder kredensial di `.env` dengan kredensial Bitget Anda
2. Test dengan jumlah kecil terlebih dahulu
3. Monitor logs untuk memastikan semua berjalan lancar

Lihat `PRODUCTION_GUIDE.md` untuk panduan lengkap implementasi produksi.

## 🔍 API Endpoints

### Health Check
```
GET /api/health
```

### Supported Networks
```
GET /api/crosschain/supported-networks
```

### Start CrossChain Transaction
```
POST /api/crosschain/start-crosschain
```

## 📝 Logging

Aplikasi menggunakan comprehensive logging:

```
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

## ⚠️ Disclaimer

Aplikasi ini menggunakan implementasi XRPL dan Bitget API yang nyata. Pastikan untuk:
- Test dengan jumlah kecil terlebih dahulu
- Gunakan testnet untuk development
- Backup seed/private key Anda
- Monitor transaksi dengan seksama

## 📄 License

MIT License

