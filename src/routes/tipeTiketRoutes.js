const express = require('express');
const router = express.Router();
const {
  createTipeTiket, getAllTipeTiket, getTipeTiketById, updateTipeTiket, deleteTipeTiket, searchTipeTiket
} = require('../controllers/tipeTiketController');
const { verifyToken, isAdmin } = require('../middlewares/auth');

router.get('/search', verifyToken, searchTipeTiket);

router.post('/', verifyToken, isAdmin, createTipeTiket);
router.get('/', verifyToken, getAllTipeTiket);
router.get('/:id', verifyToken, getTipeTiketById);
router.put('/:id', verifyToken, isAdmin, updateTipeTiket);
router.delete('/:id', verifyToken, isAdmin, deleteTipeTiket);

module.exports = router;