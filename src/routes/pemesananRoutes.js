const express = require('express');
const router = express.Router();
const {
  createPemesanan, getMyPemesanan, searchMyPemesanan, getAllPemesanan, searchPemesanan, updatePemesanan, deletePemesanan
} = require('../controllers/pemesananController');
const { verifyToken, isAdmin } = require('../middlewares/auth');
const upload = require('../middlewares/upload');

// Rute pengguna (harus di atas /:id)
router.get('/saya', verifyToken, getMyPemesanan);
router.get('/saya/search', verifyToken, searchMyPemesanan);
router.post('/', verifyToken, upload.single('bukti_bayar'), createPemesanan);

// Rute admin
router.get('/search', verifyToken, isAdmin, searchPemesanan);
router.get('/', verifyToken, isAdmin, getAllPemesanan);
router.put('/:id', verifyToken, isAdmin, updatePemesanan);
router.delete('/:id', verifyToken, isAdmin, deletePemesanan);

module.exports = router;