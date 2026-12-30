const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('Gagal konek ke database:', err.message);
  } else {
    console.log('Berhasil konek ke database, waktu server:', res.rows[0].now);
  }
});

module.exports = pool;