const express = require('express');
const router = express.Router();
const { addFavorit, getMyFavorit, searchFavorit, deleteFavorit } = require('../controllers/favoritController');
const { verifyToken } = require('../middlewares/auth');

router.get('/search', verifyToken, searchFavorit);
router.post('/', verifyToken, addFavorit);
router.get('/', verifyToken, getMyFavorit);
router.delete('/:id', verifyToken, deleteFavorit);

module.exports = router;