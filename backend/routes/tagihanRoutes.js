const express = require('express');
const db = require('../../database/db');

const router = express.Router();

const TAGIHAN_SELECT = `
  SELECT t.*, u.nama AS nama_user, u.username, p.nama_paket, p.kecepatan
  FROM tagihan t
  JOIN users u ON t.user_id = u.id
  JOIN paket_internet p ON t.paket_id = p.id
`;

// READ ALL - Ambil semua tagihan (bisa difilter berdasarkan ?user_id=)
router.get('/', (req, res) => {
  try {
    const { user_id } = req.query;
    let rows;
    if (user_id) {
      rows = db.prepare(`${TAGIHAN_SELECT} WHERE t.user_id = ? ORDER BY t.id DESC`).all(user_id);
    } else {
      rows = db.prepare(`${TAGIHAN_SELECT} ORDER BY t.id DESC`).all();
    }
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// READ ONE - Ambil satu tagihan berdasarkan ID
router.get('/:id', (req, res) => {
  try {
    const row = db.prepare(`${TAGIHAN_SELECT} WHERE t.id = ?`).get(req.params.id);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Tagihan tidak ditemukan.' });
    }
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE - Buat tagihan baru
router.post('/', (req, res) => {
  try {
    const { user_id, paket_id, kode_tagihan, bulan_tagihan, jumlah, status_bayar, jatuh_tempo } = req.body;
    if (!user_id || !paket_id || !bulan_tagihan || !jatuh_tempo) {
      return res.status(400).json({
        success: false,
        message: 'Field user_id, paket_id, bulan_tagihan, dan jatuh_tempo wajib diisi.'
      });
    }

    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(user_id);
    const paket = db.prepare('SELECT id, harga FROM paket_internet WHERE id = ?').get(paket_id);
    if (!user || !paket) {
      return res.status(400).json({ success: false, message: 'User atau paket internet tidak ditemukan.' });
    }

    const generatedKode =
      kode_tagihan || `INV-GI-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const result = db
      .prepare(`
        INSERT INTO tagihan (user_id, paket_id, kode_tagihan, bulan_tagihan, jumlah, status_bayar, jatuh_tempo)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        Number(user_id),
        Number(paket_id),
        generatedKode,
        bulan_tagihan.trim(),
        jumlah !== undefined ? Number(jumlah) : paket.harga,
        status_bayar || 'Belum Lunas',
        jatuh_tempo
      );

    const created = db.prepare(`${TAGIHAN_SELECT} WHERE t.id = ?`).get(result.lastInsertRowid);
    res.status(201).json({ success: true, message: 'Tagihan berhasil dibuat.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE - Perbarui tagihan (misal ubah status_bayar menjadi Lunas)
router.put('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT * FROM tagihan WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Tagihan tidak ditemukan.' });
    }

    const { bulan_tagihan, jumlah, status_bayar, jatuh_tempo } = req.body;
    db.prepare(`
      UPDATE tagihan
      SET bulan_tagihan = ?, jumlah = ?, status_bayar = ?, jatuh_tempo = ?
      WHERE id = ?
    `).run(
      bulan_tagihan ?? existing.bulan_tagihan,
      jumlah !== undefined ? Number(jumlah) : existing.jumlah,
      status_bayar ?? existing.status_bayar,
      jatuh_tempo ?? existing.jatuh_tempo,
      req.params.id
    );

    const updated = db.prepare(`${TAGIHAN_SELECT} WHERE t.id = ?`).get(req.params.id);
    res.json({ success: true, message: 'Tagihan berhasil diperbarui.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE - Hapus tagihan
router.delete('/:id', (req, res) => {
  try {
    const existing = db.prepare('SELECT id FROM tagihan WHERE id = ?').get(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Tagihan tidak ditemukan.' });
    }

    db.prepare('DELETE FROM tagihan WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Tagihan berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
