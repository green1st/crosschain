# Panduan Instalasi CrossChain Bridge

## Prerequisites

Pastikan Anda telah menginstal:
- **Node.js** versi 18 atau lebih baru
- **Python** versi 3.8 atau lebih baru
- **Git** (untuk clone repository)

## Langkah Instalasi

### 1. Clone Repository

```bash
git clone https://github.com/Lasbon-Technology-Indonesia/crosschian.git
cd crosschian
```

### 2. Setup Frontend (React)

```bash
cd frontend
npm install
npm run build
```

### 3. Setup Backend (Express.js)

```bash
cd ../backend
npm install
```

### 4. Salin Build Frontend ke Backend

```bash
cp -r ../frontend/dist/* src/static/
```

### 5. Jalankan Aplikasi

```bash
node index.js
```

Aplikasi akan berjalan di `http://127.0.0.1:5000`

## Development Mode

Jika Anda ingin menjalankan dalam mode development:

### Frontend (Terminal 1)
```bash
cd frontend
npm run dev
```
Frontend akan berjalan di `http://localhost:5173`

### Backend (Terminal 2)
```bash
cd backend
node index.js
```
Backend akan berjalan di `http://127.0.0.1:5000`

## Struktur Proyek

```
crosschian/
├── frontend/          # React frontend
│   ├── src/
│   ├── public/
│   └── package.json
├── backend/           # Express.js backend
│   ├── index.js
│   ├── package.json
│   └── src/static/ (frontend build)
└── README.md
```

## Troubleshooting



### Error: Port already in use
Ubah port di `backend/index.js`:
```javascript
const PORT = process.env.PORT || 5001; // Ganti 5000 ke 5001
```

### Frontend tidak terhubung ke Backend
Pastikan CORS sudah enabled di backend dan frontend build sudah disalin ke `backend/src/static/`

