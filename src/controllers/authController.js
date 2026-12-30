const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// REGISTER
async function register(req, res) {
  try {
    const { nama, email, password, no_telp } = req.body;

    if (!nama || !email || !password) {
      return res.status(400).json({ message: 'Nama, email, dan password wajib diisi' });
    }

    if (!/^[A-Za-z\s]+$/.test(nama)) {
      return res.status(400).json({ message: 'Nama hanya boleh berisi huruf, tidak boleh angka atau simbol' });
    }

    if (email.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Format email tidak valid' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password minimal 8 karakter' });
    }

    if (no_telp && !/^[0-9]{10,}$/.test(no_telp)) {
      return res.status(400).json({ message: 'Nomor telepon hanya boleh angka dan minimal 10 digit' });
    }

    const cekEmail = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (cekEmail.rows.length > 0) {
      return res.status(409).json({ message: 'Email sudah terdaftar' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (nama, email, password, no_telp, role)
       VALUES ($1, $2, $3, $4, 'pengguna')
       RETURNING id, nama, email, role`,
      [nama, email, hashedPassword, no_telp]
    );

    res.status(201).json({ message: 'Registrasi berhasil', user: result.rows[0] });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// LOGIN
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email dan password wajib diisi' });
    }

    const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Email atau password salah' });
    }

    const payload = { id: user.id, role: user.role };
    const accessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Login berhasil',
      accessToken,
      refreshToken,
      user: { id: user.id, nama: user.nama, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// REFRESH TOKEN
function refreshToken(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ message: 'Refresh token tidak ditemukan' });
  }

  jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ message: 'Refresh token tidak valid atau kadaluarsa' });
    }

    const payload = { id: decoded.id, role: decoded.role };
    const newAccessToken = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '15m' });

    res.json({ accessToken: newAccessToken });
  });
}

// LOGOUT
function logout(req, res) {
  // Karena refresh token tidak disimpan di database (sesuai SRS final),
  // logout cukup dilakukan di sisi client dengan menghapus token yang tersimpan.
  res.json({ message: 'Logout berhasil' });
}

module.exports = { register, login, refreshToken, logout };