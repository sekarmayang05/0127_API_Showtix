const pool = require('../config/db');

// REQ-44: kode pesanan berpola SHW-YYYYMMDD-NNNN dengan nomor urut harian
async function buatKodePesanan(client) {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, '0');
  const tanggal = String(sekarang.getDate()).padStart(2, '0');
  const awalan = `SHW-${tahun}${bulan}${tanggal}`;

  const hasil = await client.query(
    'SELECT COUNT(*) AS jumlah FROM pemesanan WHERE kode_pesanan LIKE $1',
    [`${awalan}-%`]
  );

  const urutan = String(Number(hasil.rows[0].jumlah) + 1).padStart(4, '0');
  return `${awalan}-${urutan}`;
}

// Query dasar pemesanan beserta nama event dan nama tipe tiket (REQ-45)
const QUERY_PEMESANAN = `
  SELECT pemesanan.*, tipe_tiket.nama_tipe, event.nama_event
  FROM pemesanan
  JOIN tipe_tiket ON pemesanan.tipe_tiket_id = tipe_tiket.id
  JOIN event ON tipe_tiket.event_id = event.id
`;

// CREATE - pengguna (siapa saja yang login)
async function createPemesanan(req, res) {
  const client = await pool.connect();
  try {
    const { tipe_tiket_id, nama_pemesan, email, no_telp, jumlah, metode_bayar } = req.body;
    const user_id = req.user.id;

    if (!tipe_tiket_id || !nama_pemesan || !email || !jumlah || !metode_bayar) {
      return res.status(400).json({ message: 'Tipe tiket, nama pemesan, email, jumlah, dan metode bayar wajib diisi' });
    }

    if (!/^[A-Za-z\s]+$/.test(nama_pemesan)) {
      return res.status(400).json({ message: 'Nama pemesan hanya boleh berisi huruf, tidak boleh angka atau simbol' });
    }

    if (email.length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Format email tidak valid' });
    }

    if (no_telp && !/^[0-9]{10,}$/.test(no_telp)) {
      return res.status(400).json({ message: 'Nomor telepon hanya boleh angka dan minimal 10 digit' });
    }

    if (Number(jumlah) <= 0) {
      return res.status(400).json({ message: 'Jumlah tiket tidak boleh 0 atau negatif' });
    }

    if (!['transfer', 'loket'].includes(metode_bayar)) {
      return res.status(400).json({ message: 'Metode bayar harus transfer atau loket' });
    }

    if (metode_bayar === 'transfer' && !req.file) {
      return res.status(400).json({ message: 'Bukti pembayaran wajib diupload untuk metode transfer' });
    }

    await client.query('BEGIN');

    const tiketResult = await client.query(
      `SELECT tipe_tiket.*, event.tanggal_tutup 
       FROM tipe_tiket JOIN event ON tipe_tiket.event_id = event.id
       WHERE tipe_tiket.id = $1 FOR UPDATE`,
      [tipe_tiket_id]
    );

    if (tiketResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Tipe tiket tidak ditemukan' });
    }

    const tiket = tiketResult.rows[0];

    if (new Date() > new Date(tiket.tanggal_tutup)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Pemesanan untuk event ini sudah ditutup' });
    }

    const sisaKuota = tiket.kuota_total - tiket.tiket_terjual;
    if (jumlah > sisaKuota) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: `Kuota tidak mencukupi, sisa kuota: ${sisaKuota}` });
    }

    const total_harga = tiket.harga * jumlah;
    const kode_pesanan = await buatKodePesanan(client);
    const bukti_bayar = req.file ? `/uploads/${req.file.filename}` : null;

    const pesanan = await client.query(
      `INSERT INTO pemesanan (user_id, tipe_tiket_id, kode_pesanan, nama_pemesan, email, no_telp, jumlah, total_harga, metode_bayar, bukti_bayar, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'menunggu') RETURNING *`,
      [user_id, tipe_tiket_id, kode_pesanan, nama_pemesan, email, no_telp, jumlah, total_harga, metode_bayar, bukti_bayar]
    );

    await client.query(
      'UPDATE tipe_tiket SET tiket_terjual = tiket_terjual + $1 WHERE id = $2',
      [jumlah, tipe_tiket_id]
    );

    await client.query('COMMIT');

    // Lengkapi balasan dengan nama event dan tipe tiket untuk invoice
    const lengkap = await pool.query(`${QUERY_PEMESANAN} WHERE pemesanan.id = $1`, [pesanan.rows[0].id]);

    res.status(201).json({ message: 'Pemesanan berhasil dibuat, menunggu verifikasi admin', pemesanan: lengkap.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  } finally {
    client.release();
  }
}

// READ - pengguna (hanya pesanan miliknya sendiri)
async function getMyPemesanan(req, res) {
  try {
    const result = await pool.query(
      `${QUERY_PEMESANAN}
       WHERE pemesanan.user_id = $1
       ORDER BY pemesanan.tanggal_pesan DESC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// SEARCH - pengguna (REQ-48: berdasarkan nama event atau status)
async function searchMyPemesanan(req, res) {
  try {
    const { q } = req.query;
    const result = await pool.query(
      `${QUERY_PEMESANAN}
       WHERE pemesanan.user_id = $1
         AND (event.nama_event ILIKE $2 OR pemesanan.status ILIKE $2)
       ORDER BY pemesanan.tanggal_pesan DESC`,
      [req.user.id, `%${q || ''}%`]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// READ ALL - admin
async function getAllPemesanan(req, res) {
  try {
    const result = await pool.query(
      `${QUERY_PEMESANAN} ORDER BY pemesanan.tanggal_pesan DESC`
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// SEARCH - admin (REQ-48: kode pesanan, nama pemesan, atau status)
async function searchPemesanan(req, res) {
  try {
    const { q } = req.query;
    const result = await pool.query(
      `${QUERY_PEMESANAN}
       WHERE pemesanan.kode_pesanan ILIKE $1
          OR pemesanan.nama_pemesan ILIKE $1
          OR pemesanan.status ILIKE $1
       ORDER BY pemesanan.tanggal_pesan DESC`,
      [`%${q || ''}%`]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  }
}

// UPDATE (verifikasi/tolak) - admin
async function updatePemesanan(req, res) {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { status, catatan_admin } = req.body;

    if (!['dikonfirmasi', 'ditolak'].includes(status)) {
      return res.status(400).json({ message: 'Status harus dikonfirmasi atau ditolak' });
    }

    await client.query('BEGIN');

    const cek = await client.query('SELECT * FROM pemesanan WHERE id = $1 FOR UPDATE', [id]);
    if (cek.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Pemesanan tidak ditemukan' });
    }

    const pesananLama = cek.rows[0];

    if (pesananLama.status !== 'menunggu') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Pemesanan ini sudah diproses sebelumnya' });
    }

    // REQ-50: kalau ditolak, kembalikan kuota tiket
    if (status === 'ditolak') {
      await client.query(
        'UPDATE tipe_tiket SET tiket_terjual = tiket_terjual - $1 WHERE id = $2',
        [pesananLama.jumlah, pesananLama.tipe_tiket_id]
      );
    }

    await client.query(
      'UPDATE pemesanan SET status = $1, catatan_admin = $2 WHERE id = $3',
      [status, catatan_admin || null, id]
    );

    await client.query('COMMIT');

    const lengkap = await pool.query(`${QUERY_PEMESANAN} WHERE pemesanan.id = $1`, [id]);

    res.json({ message: `Pemesanan berhasil ${status}`, pemesanan: lengkap.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  } finally {
    client.release();
  }
}

// DELETE - admin (REQ-51: kalau status masih menunggu, kembalikan kuota dulu)
async function deletePemesanan(req, res) {
  const client = await pool.connect();
  try {
    const { id } = req.params;

    await client.query('BEGIN');

    const cek = await client.query('SELECT * FROM pemesanan WHERE id = $1 FOR UPDATE', [id]);
    if (cek.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Pemesanan tidak ditemukan' });
    }

    const pesanan = cek.rows[0];

    if (pesanan.status === 'menunggu') {
      await client.query(
        'UPDATE tipe_tiket SET tiket_terjual = tiket_terjual - $1 WHERE id = $2',
        [pesanan.jumlah, pesanan.tipe_tiket_id]
      );
    }

    await client.query('DELETE FROM pemesanan WHERE id = $1', [id]);

    await client.query('COMMIT');
    res.json({ message: 'Pemesanan berhasil dihapus' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ message: 'Terjadi kesalahan server', error: err.message });
  } finally {
    client.release();
  }
}

module.exports = {
  createPemesanan, getMyPemesanan, searchMyPemesanan, getAllPemesanan, searchPemesanan, updatePemesanan, deletePemesanan
};