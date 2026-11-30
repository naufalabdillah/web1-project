const express = require('express');
const db = require('../../database/db');

const router = express.Router();

const USER_SELECT = `
  SELECT u.id, u.nama, u.username, u.email, u.no_hp, u.alamat, u.paket_id, u.created_at,
         p.nama_paket, p.kecepatan, p.harga AS harga_paket, p.kuota AS kuota_paket, p.deskripsi AS deskripsi_paket
  FROM users u
  LEFT JOIN paket_internet p ON u.paket_id = p.id
`;

function createInitialBill(userId, paketId) {
  const paket = db.prepare('SELECT * FROM paket_internet WHERE id = ?').get(paketId);
  if (!paket) return null;

  const now = new Date();
  const bulanNama = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const kode = `INV-GI-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${userId}${String(Math.floor(100 + Math.random() * 900))}`;
  const jatuhTempoDate = new Date(now.getFullYear(), now.getMonth() + 1, 20);
  const jatuhTempo = jatuhTempoDate.toISOString().slice(0, 10);

  const info = db
    .prepare(`
      INSERT INTO tagihan (user_id, paket_id, kode_tagihan, bulan_tagihan, jumlah, status_bayar, jatuh_tempo)
      VALUES (?, ?, ?, ?, ?, 'Belum Lunas', ?)
    `)
    .run(userId, paket.id, kode, bulanNama, paket.harga, jatuhTempo);

  return db.prepare('SELECT * FROM tagihan WHERE id = ?').get(info.lastInsertRowid);
}

// READ ALL - Ambil semua user beserta paketnya
router.get('/', (req, res) => {
  try {
    const rows = db.prepare(`${USER_SELECT} ORDER BY u.id ASC`).all();
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// READ ONE - Ambil satu user berdasarkan ID
router.get('/:id', (req, res) => {
  try {
    const row = db.prepare(`${USER_SELECT} WHERE u.id = ?`).get(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE - Tambah/registrasi user baru
router.post('/', (req, res) => {
  try {
    const { nama, username, email, password, no_hp, alamat, paket_id } = req.body;
    if (!nama || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nama, username, email, dan password wajib diisi.'
      });
    }

    const duplicate = db
      .prepare('SELECT id FROM users WHERE username = ? OR email = ?')
      .get(username.trim(), email.trim());
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'Username atau email sudah terdaftar.'
      });
    }

    const resolvedPaketId = paket_id ? Number(paket_id) : 1;
    const paketExists = db.prepare('SELECT id FROM paket_internet WHERE id = ?').get(resolvedPaketId);
    if (!paketExists) {
      return res.status(400).json({ success: false, message: 'Paket internet yang dipilih tidak valid.' });
    }

    const result = db
      .prepare(`
        INSERT INTO users (nama, username, email, password, no_hp, alamat, paket_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        nama.trim(),
        username.trim(),
        email.trim(),
        password,
        no_hp ? no_hp.trim() : '',
        alamat ? alamat.trim() : '',
        resolvedPaketId
      );

    createInitialBill(result.lastInsertRowid, resolvedPaketId);

    const created = db.prepare(`${USER_SELECT} WHERE u.id = ?`).get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Registrasi user berhasil.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE - Ubah data user atau paket yang dipilih
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    const { nama, email, no_hp, alamat, paket_id, password } = req.body;
    const newPaketId = paket_id !== undefined ? Number(paket_id) : existing.paket_id;

    if (newPaketId !== null) {
      const paketExists = db.prepare('SELECT id, harga FROM paket_internet WHERE id = ?').get(newPaketId);
      if (!paketExists) {
        return res.status(400).json({ success: false, message: 'Paket internet tidak ditemukan.' });
      }
    }

    db.prepare(`
      UPDATE users
      SET nama = ?, email = ?, password = ?, no_hp = ?, alamat = ?, paket_id = ?
      WHERE id = ?
    `).run(
      nama ?? existing.nama,
      email ?? existing.email,
      password ?? existing.password,
      no_hp ?? existing.no_hp,
      alamat ?? existing.alamat,
      newPaketId,
      req.params.id
    );

    // Jika paket berubah, perbarui tagihan yang belum lunas atau buat tagihan baru
    if (paket_id !== undefined && Number(paket_id) !== existing.paket_id) {
      const newPaket = db.prepare('SELECT * FROM paket_internet WHERE id = ?').get(newPaketId);
      const unpaid = db
        .prepare("SELECT id FROM tagihan WHERE user_id = ? AND status_bayar = 'Belum Lunas' ORDER BY id DESC LIMIT 1")
        .get(req.params.id);

      if (unpaid && newPaket) {
        db.prepare('UPDATE tagihan SET paket_id = ?, jumlah = ? WHERE id = ?').run(
          newPaket.id,
          newPaket.harga,
          unpaid.id
        );
      } else if (newPaket) {
        createInitialBill(Number(req.params.id), newPaket.id);
      }
    }

    const updated = db.prepare(`${USER_SELECT} WHERE u.id = ?`).get(req.params.id);
    res.json({ success: true, message: 'Data user berhasil diperbarui.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE - Hapus user
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'User berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
