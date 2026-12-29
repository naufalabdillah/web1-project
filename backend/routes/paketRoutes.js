const express = require('express');
const db = require('../../database/db');

const router = express.Router();

// READ ALL - Ambil semua paket internet
router.get('/', async (req, res) => {
  try {
    const rows = await db.all('SELECT * FROM paket_internet ORDER BY harga ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// READ ONE - Ambil satu paket internet berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const row = await db.get('SELECT * FROM paket_internet WHERE id = ?', [req.params.id]);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Paket internet tidak ditemukan.' });
    }
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE - Tambah paket internet baru
router.post('/', async (req, res) => {
  try {
    const { nama_paket, kecepatan, harga, kuota, deskripsi } = req.body;
    if (!nama_paket || !kecepatan || harga === undefined || !kuota || !deskripsi) {
      return res.status(400).json({
        success: false,
        message: 'Semua field paket (nama_paket, kecepatan, harga, kuota, deskripsi) wajib diisi.'
      });
    }

    const result = await db.run(
      `
        INSERT INTO paket_internet (nama_paket, kecepatan, harga, kuota, deskripsi)
        VALUES (?, ?, ?, ?, ?)
      `,
      [nama_paket.trim(), kecepatan.trim(), Number(harga), kuota.trim(), deskripsi.trim()]
    );

    const created = await db.get('SELECT * FROM paket_internet WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ success: true, message: 'Paket internet berhasil ditambahkan.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE - Ubah paket internet
router.put('/:id', async (req, res) => {
  try {
    const existing = await db.get('SELECT * FROM paket_internet WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Paket internet tidak ditemukan.' });
    }

    const { nama_paket, kecepatan, harga, kuota, deskripsi } = req.body;
    await db.run(
      `
        UPDATE paket_internet
        SET nama_paket = ?, kecepatan = ?, harga = ?, kuota = ?, deskripsi = ?
        WHERE id = ?
      `,
      [
        nama_paket ?? existing.nama_paket,
        kecepatan ?? existing.kecepatan,
        harga !== undefined ? Number(harga) : existing.harga,
        kuota ?? existing.kuota,
        deskripsi ?? existing.deskripsi,
        req.params.id
      ]
    );

    const updated = await db.get('SELECT * FROM paket_internet WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Paket internet berhasil diperbarui.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE - Hapus paket internet
router.delete('/:id', async (req, res) => {
  try {
    const existing = await db.get('SELECT * FROM paket_internet WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Paket internet tidak ditemukan.' });
    }

    await db.run('DELETE FROM paket_internet WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Paket internet berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
