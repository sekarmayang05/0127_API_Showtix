const express = require('express');
const cors = require('cors');
require('dotenv').config();

const multer = require('multer');

const app = express();

app.use(cors());
app.use(express.json());

const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);

const kategoriRoutes = require('./routes/kategoriRoutes');
app.use('/api/kategori', kategoriRoutes);

// Route tes sederhana
app.get('/', (req, res) => {
  res.json({ message: 'Showtix API berjalan dengan baik' });
});

const eventRoutes = require('./routes/eventRoutes');
app.use('/api/event', eventRoutes);

app.use('/uploads', express.static('uploads'));

const tipeTiketRoutes = require('./routes/tipeTiketRoutes');
app.use('/api/tipe-tiket', tipeTiketRoutes);

const pemesananRoutes = require('./routes/pemesananRoutes');
app.use('/api/pemesanan', pemesananRoutes);

const favoritRoutes = require('./routes/favoritRoutes');
app.use('/api/favorit', favoritRoutes);

// Penangan error, termasuk error upload dari multer
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Ukuran file maksimal 2 MB' });
    }
    return res.status(400).json({ message: err.message });
  }
  if (err) {
    return res.status(400).json({ message: err.message });
  }
  next();
});


const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
});