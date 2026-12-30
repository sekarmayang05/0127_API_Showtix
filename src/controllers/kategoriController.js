const pool = require('../config/db');

// CREATE - khusus admin
async function createKategori(req, res) {
  try {
    const { nama_kategori } = req.body;
    if (!nama_kategori) {
      return res.status(400).json({ message: 'Nama kategori wajib diisi' });
    }

    if (!/^[A-Za-z\s]+$/.test(nama_kategori)) {
      return res.status(400).json({ message: 'Nama kategori hanya boleh berisi huruf, tidak boleh angka atau simbol' });
    }

    const cek = await pool.query('SELECT id FROM kategori WHERE nama_kategori = $1', [nama_kategori]);
    if (cek.rows.length > 0) {
      return res.status(409).json({ message: 'Kategori sudah ada' });
    }

    const result = await pool.query(
      'INSERT INTO kategori (nama_kategori) VALUES ($1) RETURNING *',
      [nama_kategori]
    );
    res.status(201).json({ message: 'Kategori berhasil ditambahkan', kategori: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// READ ALL - admin & pengguna
async function getAllKategori(req, res) {
  try {
    const result = await pool.query('SELECT * FROM kategori ORDER BY id ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// READ BY ID - admin & pengguna
async function getKategoriById(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM kategori WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// UPDATE - khusus admin
async function updateKategori(req, res) {
  try {
    const { id } = req.params;
    const { nama_kategori } = req.body;

    if (!nama_kategori) {
      return res.status(400).json({ message: 'Nama kategori wajib diisi' });
    }

    if (!/^[A-Za-z\s]+$/.test(nama_kategori)) {
      return res.status(400).json({ message: 'Nama kategori hanya boleh berisi huruf, tidak boleh angka atau simbol' });
    }

    const result = await pool.query(
      'UPDATE kategori SET nama_kategori = $1 WHERE id = $2 RETURNING *',
      [nama_kategori, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }
    res.json({ message: 'Kategori berhasil diperbarui', kategori: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// DELETE - khusus admin
async function deleteKategori(req, res) {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM kategori WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Kategori tidak ditemukan' });
    }
    res.json({ message: 'Kategori berhasil dihapus' });
  } catch (err) {
    // Error ini muncul kalau kategori masih dipakai oleh event (ON DELETE RESTRICT)
    res.status(400).json({ message: 'Kategori tidak bisa dihapus karena masih digunakan oleh event', error: err.message });
  }
}

// SEARCH - admin & pengguna
async function searchKategori(req, res) {
  try {
    const { q } = req.query;
    const result = await pool.query(
      'SELECT * FROM kategori WHERE nama_kategori ILIKE $1 ORDER BY id ASC',
      [`%${q || ''}%`]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

module.exports = {
  createKategori,
  getAllKategori,
  getKategoriById,
  updateKategori,
  deleteKategori,
  searchKategori
};