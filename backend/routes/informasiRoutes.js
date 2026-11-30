const express = require('express');
const db = require('../../database/db');

const router = express.Router();

// READ ALL - Ambil semua data informasi
router.get('/', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM informasi ORDER BY id ASC').all();
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// READ ONE - Ambil satu informasi berdasarkan ID
router.get('/:id', (req, res) => {
  try {
    const row = db.prepare('SELECT * FROM informasi WHERE id = ?').get(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Informasi tidak ditemukan.' });
    }
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE - Tambah informasi baru
router.post('/', (req, res) => {
  try {
    const { judul, kategori, ringkasan, konten, ikon } = req.body;
    if (!judul || !kategori || !ringkasan || !konten) {
      return res.status(400).json({
        success: false,
        message: 'Field judul, kategori, ringkasan, dan konten wajib diisi.'
      });
    }

    const result = db
      .prepare(`
        INSERT INTO informasi (judul, kategori, ringkasan, konten, ikon)
        VALUES (?, ?, ?, ?, ?)
      `)
      .run(judul.trim(), kategori.trim(), ringkasan.trim(), konten.trim(), ikon || 'bi-wifi');

    const created = db.prepare('SELECT * FROM informasi WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Informasi berhasil ditambahkan.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE - Ubah informasi berdasarkan ID
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM informasi WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Informasi tidak ditemukan.' });
    }

    const { judul, kategori, ringkasan, konten, ikon } = req.body;
    db.prepare(`
      UPDATE informasi
      SET judul = ?, kategori = ?, ringkasan = ?, konten = ?, ikon = ?, updated_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(
      judul ?? existing.judul,
      kategori ?? existing.kategori,
      ringkasan ?? existing.ringkasan,
      konten ?? existing.konten,
      ikon ?? existing.ikon,
      req.params.id
    );

    const updated = db.prepare('SELECT * FROM informasi WHERE id = ?').get(req.params.id);
    res.json({ success: true, message: 'Informasi berhasil diperbarui.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE - Hapus informasi berdasarkan ID
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM informasi WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Informasi tidak ditemukan.' });
    }

    db.prepare('DELETE FROM informasi WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Informasi berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
