const pool = require('../config/db');

// CREATE - tambah ke favorit
async function addFavorit(req, res) {
  try {
    const { event_id } = req.body;
    const user_id = req.user.id;

    if (!event_id) {
      return res.status(400).json({ message: 'Event wajib diisi' });
    }

    const cekEvent = await pool.query('SELECT id FROM event WHERE id = $1', [event_id]);
    if (cekEvent.rows.length === 0) {
      return res.status(404).json({ message: 'Event tidak ditemukan' });
    }

    const cekFavorit = await pool.query(
      'SELECT id FROM favorit WHERE user_id = $1 AND event_id = $2',
      [user_id, event_id]
    );
    if (cekFavorit.rows.length > 0) {
      return res.status(409).json({ message: 'Event ini sudah ada di favorit' });
    }

    const result = await pool.query(
      'INSERT INTO favorit (user_id, event_id) VALUES ($1, $2) RETURNING *',
      [user_id, event_id]
    );

    res.status(201).json({ message: 'Berhasil ditambahkan ke favorit', favorit: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// READ - lihat semua favorit milik sendiri
async function getMyFavorit(req, res) {
  try {
    const result = await pool.query(
      `SELECT favorit.id AS favorit_id, event.* 
       FROM favorit JOIN event ON favorit.event_id = event.id
       WHERE favorit.user_id = $1
       ORDER BY favorit.id DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// SEARCH - cari di favorit sendiri berdasarkan nama event
async function searchFavorit(req, res) {
  try {
    const { q } = req.query;
    const result = await pool.query(
      `SELECT favorit.id AS favorit_id, event.* 
       FROM favorit JOIN event ON favorit.event_id = event.id
       WHERE favorit.user_id = $1 AND event.nama_event ILIKE $2
       ORDER BY favorit.id DESC`,
      [req.user.id, `%${q || ''}%`]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// DELETE - hapus dari favorit
async function deleteFavorit(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM favorit WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Favorit tidak ditemukan' });
    }
    res.json({ message: 'Berhasil dihapus dari favorit' });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

module.exports = { addFavorit, getMyFavorit, searchFavorit, deleteFavorit };