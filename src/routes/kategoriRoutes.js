const express = require('express');
const router = express.Router();
const {
  createKategori,
  getAllKategori,
  getKategoriById,
  updateKategori,
  deleteKategori,
  searchKategori
} = require('../controllers/kategoriController');
const { verifyToken, isAdmin } = require('../middlewares/auth');

// Search harus di atas /:id supaya tidak ketabrak routing
router.get('/search', verifyToken, searchKategori);

router.post('/', verifyToken, isAdmin, createKategori);
router.get('/', verifyToken, getAllKategori);
router.get('/:id', verifyToken, getKategoriById);
router.put('/:id', verifyToken, isAdmin, updateKategori);
router.delete('/:id', verifyToken, isAdmin, deleteKategori);

module.exports = router;