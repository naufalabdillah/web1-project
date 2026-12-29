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
router.get('/', async (req, res) => {
  try {
    const { user_id } = req.query;
    const rows = user_id
      ? await db.all(`${TAGIHAN_SELECT} WHERE t.user_id = ? ORDER BY t.id DESC`, [user_id])
      : await db.all(`${TAGIHAN_SELECT} ORDER BY t.id DESC`);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// READ ONE - Ambil satu tagihan berdasarkan ID
router.get('/:id', async (req, res) => {
  try {
    const row = await db.get(`${TAGIHAN_SELECT} WHERE t.id = ?`, [req.params.id]);
    if (!row) {
      return res.status(404).json({ success: false, message: 'Tagihan tidak ditemukan.' });
    }
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// CREATE - Buat tagihan baru
router.post('/', async (req, res) => {
  try {
    const { user_id, paket_id, kode_tagihan, bulan_tagihan, jumlah, status_bayar, jatuh_tempo } = req.body;
    if (!user_id || !paket_id || !bulan_tagihan || !jatuh_tempo) {
      return res.status(400).json({
        success: false,
        message: 'Field user_id, paket_id, bulan_tagihan, dan jatuh_tempo wajib diisi.'
      });
    }

    const user = await db.get('SELECT id FROM users WHERE id = ?', [user_id]);
    const paket = await db.get('SELECT id, harga FROM paket_internet WHERE id = ?', [paket_id]);
    if (!user || !paket) {
      return res.status(400).json({ success: false, message: 'User atau paket internet tidak ditemukan.' });
    }

    const generatedKode =
      kode_tagihan || `INV-GI-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    const result = await db.run(
      `
        INSERT INTO tagihan (user_id, paket_id, kode_tagihan, bulan_tagihan, jumlah, status_bayar, jatuh_tempo)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        Number(user_id),
        Number(paket_id),
        generatedKode,
        bulan_tagihan.trim(),
        jumlah !== undefined ? Number(jumlah) : paket.harga,
        status_bayar || 'Belum Lunas',
        jatuh_tempo
      ]
    );

    const created = await db.get(`${TAGIHAN_SELECT} WHERE t.id = ?`, [result.lastInsertRowid]);
    res.status(201).json({ success: true, message: 'Tagihan berhasil dibuat.', data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// UPDATE - Perbarui tagihan (misal ubah status_bayar menjadi Lunas)
router.put('/:id', async (req, res) => {
  try {
    const existing = await db.get('SELECT * FROM tagihan WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Tagihan tidak ditemukan.' });
    }

    const { bulan_tagihan, jumlah, status_bayar, jatuh_tempo } = req.body;
    await db.run(
      `
        UPDATE tagihan
        SET bulan_tagihan = ?, jumlah = ?, status_bayar = ?, jatuh_tempo = ?
        WHERE id = ?
      `,
      [
        bulan_tagihan ?? existing.bulan_tagihan,
        jumlah !== undefined ? Number(jumlah) : existing.jumlah,
        status_bayar ?? existing.status_bayar,
        jatuh_tempo ?? existing.jatuh_tempo,
        req.params.id
      ]
    );

    const updated = await db.get(`${TAGIHAN_SELECT} WHERE t.id = ?`, [req.params.id]);
    res.json({ success: true, message: 'Tagihan berhasil diperbarui.', data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE - Hapus tagihan
router.delete('/:id', async (req, res) => {
  try {
    const existing = await db.get('SELECT id FROM tagihan WHERE id = ?', [req.params.id]);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Tagihan tidak ditemukan.' });
    }

    await db.run('DELETE FROM tagihan WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Tagihan berhasil dihapus.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
