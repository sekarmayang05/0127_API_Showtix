const pool = require('../config/db');

// CREATE - khusus admin
async function createEvent(req, res) {
  try {
    const { kategori_id, nama_event, deskripsi, lokasi, tanggal_event, jam, tanggal_tutup, info_rekening } = req.body;

    if (!kategori_id || !nama_event || !tanggal_event || !jam || !tanggal_tutup) {
      return res.status(400).json({ message: 'Kategori, nama event, tanggal event, jam, dan tanggal tutup wajib diisi' });
    }

    if (!/^[A-Za-z0-9\s]+$/.test(nama_event)) {
      return res.status(400).json({ message: 'Nama event hanya boleh berisi huruf dan angka, tidak boleh simbol' });
    }

    const sekarang = new Date();
    const tglEvent = new Date(tanggal_event);
    const tglTutup = new Date(tanggal_tutup);

    if (tglEvent < new Date(sekarang.toDateString())) {
      return res.status(400).json({ message: 'Tanggal event tidak boleh sudah lewat' });
    }

    if (tglTutup >= tglEvent) {
      return res.status(400).json({ message: 'Tanggal tutup pemesanan harus sebelum tanggal event' });
    }

    const poster = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await pool.query(
      `INSERT INTO event (kategori_id, nama_event, deskripsi, lokasi, poster, tanggal_event, jam, tanggal_tutup, info_rekening)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [kategori_id, nama_event, deskripsi, lokasi, poster, tanggal_event, jam, tanggal_tutup, info_rekening]
    );

    res.status(201).json({ message: 'Event berhasil ditambahkan', event: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// READ ALL - admin & pengguna
async function getAllEvent(req, res) {
  try {
    const result = await pool.query(
      `SELECT event.*, kategori.nama_kategori 
       FROM event JOIN kategori ON event.kategori_id = kategori.id
       ORDER BY event.id ASC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// READ BY ID - admin & pengguna
async function getEventById(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT event.*, kategori.nama_kategori 
       FROM event JOIN kategori ON event.kategori_id = kategori.id
       WHERE event.id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Event tidak ditemukan' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// UPDATE - khusus admin
async function updateEvent(req, res) {
  try {
    const { id } = req.params;
    const { kategori_id, nama_event, deskripsi, lokasi, tanggal_event, jam, tanggal_tutup, info_rekening } = req.body;

    const cek = await pool.query('SELECT * FROM event WHERE id = $1', [id]);
    if (cek.rows.length === 0) {
      return res.status(404).json({ message: 'Event tidak ditemukan' });
    }

    if (nama_event && !/^[A-Za-z0-9\s]+$/.test(nama_event)) {
      return res.status(400).json({ message: 'Nama event hanya boleh berisi huruf dan angka, tidak boleh simbol' });
    }

    if (tanggal_event && tanggal_tutup) {
      const tglEvent = new Date(tanggal_event);
      const tglTutup = new Date(tanggal_tutup);
      if (tglTutup >= tglEvent) {
        return res.status(400).json({ message: 'Tanggal tutup pemesanan harus sebelum tanggal event' });
      }
    }

    const poster = req.file ? `/uploads/${req.file.filename}` : cek.rows[0].poster;

    const result = await pool.query(
      `UPDATE event SET kategori_id=$1, nama_event=$2, deskripsi=$3, lokasi=$4, poster=$5,
       tanggal_event=$6, jam=$7, tanggal_tutup=$8, info_rekening=$9
       WHERE id=$10 RETURNING *`,
      [kategori_id, nama_event, deskripsi, lokasi, poster, tanggal_event, jam, tanggal_tutup, info_rekening, id]
    );

    res.json({ message: 'Event berhasil diperbarui', event: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// DELETE - khusus admin
async function deleteEvent(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM event WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Event tidak ditemukan' });
    }
    res.json({ message: 'Event berhasil dihapus' });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// SEARCH - admin & pengguna
async function searchEvent(req, res) {
  try {
    const { q } = req.query;
    const result = await pool.query(
      `SELECT event.*, kategori.nama_kategori 
       FROM event JOIN kategori ON event.kategori_id = kategori.id
       WHERE nama_event ILIKE $1 ORDER BY event.id ASC`,
      [`%${q || ''}%`]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

module.exports = { createEvent, getAllEvent, getEventById, updateEvent, deleteEvent, searchEvent };