const path = require('path');
const express = require('express');
const db = require('../database/db');

const informasiRoutes = require('./routes/informasiRoutes');
const paketRoutes = require('./routes/paketRoutes');
const usersRoutes = require('./routes/usersRoutes');
const tagihanRoutes = require('./routes/tagihanRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Izinkan request dari Live Server / file lokal ke backend localhost:3000
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Sajikan file frontend statis dari folder frontend/
const frontendDir = path.join(__dirname, '..', 'frontend');
app.use(express.static(frontendDir));

// Mount CRUD API routes
app.use('/api/informasi', informasiRoutes);
app.use('/api/paket', paketRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/tagihan', tagihanRoutes);

// Endpoint khusus registrasi (meneruskan ke logic POST /api/users)
app.post('/api/register', (req, res, next) => {
  req.url = '/';
  usersRoutes(req, res, next);
});

// Endpoint khusus login untuk memverifikasi akun di database
app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username/email dan password wajib diisi.'
      });
    }

    const user = await db.get(
      `
        SELECT u.id, u.nama, u.username, u.email, u.no_hp, u.alamat, u.paket_id,
               p.nama_paket, p.kecepatan, p.harga AS harga_paket, p.kuota AS kuota_paket
        FROM users u
        LEFT JOIN paket_internet p ON u.paket_id = p.id
        WHERE (u.username = ? OR u.email = ?) AND u.password = ?
      `,
      [username.trim(), username.trim(), password]
    );

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Username/email atau password tidak sesuai.'
      });
    }

    res.json({
      success: true,
      message: 'Login berhasil.',
      user
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Fallback halaman utama
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server Gate-IN berjalan di http://localhost:${PORT}`);
  });
}

module.exports = app;
