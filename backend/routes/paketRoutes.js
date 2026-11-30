const express = require('express');
const db = require('../../database/db');

const router = express.Router();

// READ ALL - Ambil semua paket internet
router.get('/', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM paket_internet ORDER BY harga ASC').all();
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// READ ONE - Ambil satu paket internet berdasarkan ID
router.get('/:id', (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM paket_internet WHERE id = ?').get(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Paket internet tidak ditemukan.' });
    }
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE - Tambah paket internet baru
router.post('/', (req, res) => {
  try {
    const { nama_paket, kecepatan, harga, kuota, deskripsi } = req.body;
    if (!nama_paket || !kecepatan || harga === undefined || !kuota || !deskripsi) {
      return res.status(400).json({
        success: false,
        message: 'Semua field paket (nama_paket, kecepatan, harga, kuota, deskripsi) wajib diisi.'
      });
    }

    const result = db
      .prepare(`
        INSERT INTO paket_internet (nama_paket, kecepatan, harga, kuota, deskripsi)
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(nama_paket.trim(), kecepatan.trim(), Number(harga), kuota.trim(), deskripsi.trim());

    const created = db.prepare('SELECT * FROM paket_internet WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Paket internet berhasil ditambahkan.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE - Ubah paket internet
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM paket_internet WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Paket internet tidak ditemukan.' });
    }

    const { nama_paket, kecepatan, harga, kuota, deskripsi } = req.body;
    db.prepare(`
      UPDATE paket_internet
      SET nama_paket = ?, kecepatan = ?, harga = ?, kuota = ?, deskripsi = ?
      WHERE id = ?
    `).run(
      nama_paket ?? existing.nama_paket,
      kecepatan ?? existing.kecepatan,
      harga !== undefined ? Number(harga) : existing.harga,
      kuota ?? existing.kuota,
      deskripsi ?? existing.deskripsi,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM paket_internet WHERE id = ?').get(req.params.id);
    res.json({ success: true, message: 'Paket internet berhasil diperbarui.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE - Hapus paket internet
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM paket_internet WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Paket internet tidak ditemukan.' });
    }

    db.prepare('DELETE FROM paket_internet WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Paket internet berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
