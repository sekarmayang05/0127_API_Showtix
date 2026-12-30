const pool = require('../config/db');

// CREATE - khusus admin
async function createTipeTiket(req, res) {
  try {
    const { event_id, nama_tipe, harga, kuota_total } = req.body;

    if (!event_id || !nama_tipe || !harga || !kuota_total) {
      return res.status(400).json({ message: 'Event, nama tipe, harga, dan kuota wajib diisi' });
    }

    if (!/^[A-Za-z0-9\s]+$/.test(nama_tipe)) {
      return res.status(400).json({ message: 'Nama tipe tiket hanya boleh berisi huruf dan angka, tidak boleh simbol' });
    }

    if (Number(harga) < 1000) {
      return res.status(400).json({ message: 'Harga minimal Rp 1.000' });
    }

    if (Number(kuota_total) <= 0) {
      return res.status(400).json({ message: 'Kuota harus lebih besar dari 0' });
    }

    const cekEvent = await pool.query('SELECT id FROM event WHERE id = $1', [event_id]);
    if (cekEvent.rows.length === 0) {
      return res.status(404).json({ message: 'Event tidak ditemukan' });
    }

    const result = await pool.query(
      `INSERT INTO tipe_tiket (event_id, nama_tipe, harga, kuota_total)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [event_id, nama_tipe, harga, kuota_total]
    );

    res.status(201).json({ message: 'Tipe tiket berhasil ditambahkan', tipe_tiket: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// READ ALL (bisa difilter per event_id) - admin & pengguna
async function getAllTipeTiket(req, res) {
  try {
    const { event_id } = req.query;
    let query = 'SELECT * FROM tipe_tiket';
    let params = [];

    if (event_id) {
      query += ' WHERE event_id = $1';
      params.push(event_id);
    }
    query += ' ORDER BY id ASC';

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// READ BY ID - admin & pengguna
async function getTipeTiketById(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM tipe_tiket WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Tipe tiket tidak ditemukan' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// UPDATE - khusus admin
async function updateTipeTiket(req, res) {
  try {
    const { id } = req.params;
    const { nama_tipe, harga, kuota_total } = req.body;

    const cek = await pool.query('SELECT * FROM tipe_tiket WHERE id = $1', [id]);
    if (cek.rows.length === 0) {
      return res.status(404).json({ message: 'Tipe tiket tidak ditemukan' });
    }

    if (nama_tipe && !/^[A-Za-z0-9\s]+$/.test(nama_tipe)) {
      return res.status(400).json({ message: 'Nama tipe tiket hanya boleh berisi huruf dan angka, tidak boleh simbol' });
    }

    if (harga !== undefined && Number(harga) < 1000) {
      return res.status(400).json({ message: 'Harga minimal Rp 1.000' });
    }

    if (kuota_total !== undefined) {
      if (Number(kuota_total) <= 0) {
        return res.status(400).json({ message: 'Kuota harus lebih besar dari 0' });
      }
      if (kuota_total < cek.rows[0].tiket_terjual) {
        return res.status(400).json({ message: 'Kuota tidak boleh kurang dari jumlah tiket yang sudah terjual' });
      }
    }

    const result = await pool.query(
      `UPDATE tipe_tiket SET nama_tipe=$1, harga=$2, kuota_total=$3 WHERE id=$4 RETURNING *`,
      [nama_tipe, harga, kuota_total, id]
    );

    res.json({ message: 'Tipe tiket berhasil diperbarui', tipe_tiket: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// DELETE - khusus admin
async function deleteTipeTiket(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM tipe_tiket WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Tipe tiket tidak ditemukan' });
    }
    res.json({ message: 'Tipe tiket berhasil dihapus' });
  } catch (err) {
    res.status(400).json({ message: 'Tipe tiket tidak bisa dihapus, kemungkinan sudah ada pemesanan terkait', error: err.message });
  }
}

// SEARCH - admin & pengguna
async function searchTipeTiket(req, res) {
  try {
    const { q } = req.query;
    const result = await pool.query(
      'SELECT * FROM tipe_tiket WHERE nama_tipe ILIKE $1 ORDER BY id ASC',
      [`%${q || ''}%`]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

module.exports = {
  createTipeTiket, getAllTipeTiket, getTipeTiketById, updateTipeTiket, deleteTipeTiket, searchTipeTiket
};