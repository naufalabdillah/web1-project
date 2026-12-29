const express = require('express');
const db = require('../../database/db');

const router = express.Router();

// READ ALL - Ambil semua data informasi
router.get('/', async (req, res) => {
  try {
    const rows = await db.all('SELECT * FROM informasi ORDER BY id ASC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// READ ONE - Ambil satu informasi berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const row = await db.get('SELECT * FROM informasi WHERE id = ?', [req.params.id]);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Informasi tidak ditemukan.' });
    }
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE - Tambah informasi baru
router.post('/', async (req, res) => {
  try {
    const { judul, kategori, ringkasan, konten, ikon } = req.body;
    if (!judul || !kategori || !ringkasan || !konten) {
      return res.status(400).json({
        success: false,
        message: 'Field judul, kategori, ringkasan, dan konten wajib diisi.'
      });
    }

    const result = await db.run(
      `
        INSERT INTO informasi (judul, kategori, ringkasan, konten, ikon)
        VALUES (?, ?, ?, ?, ?)
      `,
      [judul.trim(), kategori.trim(), ringkasan.trim(), konten.trim(), ikon || 'bi-wifi']
    );

    const created = await db.get('SELECT * FROM informasi WHERE id = ?', [result.lastInsertRowid]);
    res.status(201).json({ success: true, message: 'Informasi berhasil ditambahkan.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE - Ubah informasi berdasarkan ID
router.put('/:id', async (req, res) => {
  try {
    const existing = await db.get('SELECT * FROM informasi WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Informasi tidak ditemukan.' });
    }

    const { judul, kategori, ringkasan, konten, ikon } = req.body;
    await db.run(
      `
        UPDATE informasi
        SET judul = ?, kategori = ?, ringkasan = ?, konten = ?, ikon = ?, updated_at = datetime('now', 'localtime')
        WHERE id = ?
      `,
      [
        judul ?? existing.judul,
        kategori ?? existing.kategori,
        ringkasan ?? existing.ringkasan,
        konten ?? existing.konten,
        ikon ?? existing.ikon,
        req.params.id
      ]
    );

    const updated = await db.get('SELECT * FROM informasi WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Informasi berhasil diperbarui.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE - Hapus informasi berdasarkan ID
router.delete('/:id', async (req, res) => {
  try {
    const existing = await db.get('SELECT * FROM informasi WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Informasi tidak ditemukan.' });
    }

    await db.run('DELETE FROM informasi WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Informasi berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
