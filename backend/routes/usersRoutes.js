const express = require('express');
const db = require('../../database/db');

const router = express.Router();

const USER_SELECT = `
  SELECT u.id, u.nama, u.username, u.email, u.no_hp, u.alamat, u.paket_id, u.created_at,
         p.nama_paket, p.kecepatan, p.harga AS harga_paket, p.kuota AS kuota_paket, p.deskripsi AS deskripsi_paket
  FROM users u
  LEFT JOIN paket_internet p ON u.paket_id = p.id
`;

async function createInitialBill(userId, paketId) {
  const paket = await db.get('SELECT * FROM paket_internet WHERE id = ?', [paketId]);
  if (!paket) return null;

  const now = new Date();
  const bulanNama = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  const kode = `INV-GI-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}-${userId}${String(Math.floor(100 + Math.random() * 900))}`;
  const jatuhTempoDate = new Date(now.getFullYear(), now.getMonth() + 1, 20);
  const jatuhTempo = jatuhTempoDate.toISOString().slice(0, 10);

  const info = await db.run(
    `
      INSERT INTO tagihan (user_id, paket_id, kode_tagihan, bulan_tagihan, jumlah, status_bayar, jatuh_tempo)
      VALUES (?, ?, ?, ?, ?, 'Belum Lunas', ?)
    `,
    [userId, paket.id, kode, bulanNama, paket.harga, jatuhTempo]
  );

  return db.get('SELECT * FROM tagihan WHERE id = ?', [info.lastInsertRowid]);
}

// READ ALL - Ambil semua user beserta paketnya
router.get('/', async (req, res) => {
  try {
    const rows = await db.all(`${USER_SELECT} ORDER BY u.id ASC`);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// READ ONE - Ambil satu user berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const row = await db.get(`${USER_SELECT} WHERE u.id = ?`, [req.params.id]);
    if (!row) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE - Tambah/registrasi user baru
router.post('/', async (req, res) => {
  try {
    const { nama, username, email, password, no_hp, alamat, paket_id } = req.body;
    if (!nama || !username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nama, username, email, dan password wajib diisi.'
      });
    }

    const duplicate = await db.get(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username.trim(), email.trim()]
    );
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: 'Username atau email sudah terdaftar.'
      });
    }

    const resolvedPaketId = paket_id ? Number(paket_id) : 1;
    const paketExists = await db.get('SELECT id FROM paket_internet WHERE id = ?', [resolvedPaketId]);
    if (!paketExists) {
      return res.status(400).json({ success: false, message: 'Paket internet yang dipilih tidak valid.' });
    }

    const result = await db.run(
      `
        INSERT INTO users (nama, username, email, password, no_hp, alamat, paket_id)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        nama.trim(),
        username.trim(),
        email.trim(),
        password,
        no_hp ? no_hp.trim() : '',
        alamat ? alamat.trim() : '',
        resolvedPaketId
      ]
    );

    await createInitialBill(result.lastInsertRowid, resolvedPaketId);

    const created = await db.get(`${USER_SELECT} WHERE u.id = ?`, [result.lastInsertRowid]);
    res.status(201).json({ success: true, message: 'Registrasi user berhasil.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE - Ubah data user atau paket yang dipilih
router.put('/:id', async (req, res) => {
  try {
    const existing = await db.get('SELECT * FROM users WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    const { nama, email, no_hp, alamat, paket_id, password } = req.body;
    const newPaketId = paket_id !== undefined ? Number(paket_id) : existing.paket_id;

    if (newPaketId !== null) {
      const paketExists = await db.get('SELECT id, harga FROM paket_internet WHERE id = ?', [newPaketId]);
      if (!paketExists) {
        return res.status(400).json({ success: false, message: 'Paket internet tidak ditemukan.' });
      }
    }

    await db.run(
      `
        UPDATE users
        SET nama = ?, email = ?, password = ?, no_hp = ?, alamat = ?, paket_id = ?
        WHERE id = ?
      `,
      [
        nama ?? existing.nama,
        email ?? existing.email,
        password ?? existing.password,
        no_hp ?? existing.no_hp,
        alamat ?? existing.alamat,
        newPaketId,
        req.params.id
      ]
    );

    // Jika paket berubah, perbarui tagihan yang belum lunas atau buat tagihan baru
    if (paket_id !== undefined && Number(paket_id) !== existing.paket_id) {
      const newPaket = await db.get('SELECT * FROM paket_internet WHERE id = ?', [newPaketId]);
      const unpaid = await db.get(
        "SELECT id FROM tagihan WHERE user_id = ? AND status_bayar = 'Belum Lunas' ORDER BY id DESC LIMIT 1",
        [req.params.id]
      );

      if (unpaid && newPaket) {
        await db.run('UPDATE tagihan SET paket_id = ?, jumlah = ? WHERE id = ?', [
          newPaket.id,
          newPaket.harga,
          unpaid.id
        ]);
      } else if (newPaket) {
        await createInitialBill(Number(req.params.id), newPaket.id);
      }
    }

    const updated = await db.get(`${USER_SELECT} WHERE u.id = ?`, [req.params.id]);
    res.json({ success: true, message: 'Data user berhasil diperbarui.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE - Hapus user
router.delete('/:id', async (req, res) => {
  try {
    const existing = await db.get('SELECT id FROM users WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'User tidak ditemukan.' });
    }

    await db.run('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'User berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
