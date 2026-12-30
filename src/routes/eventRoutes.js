const express = require('express');
const router = express.Router();
const {
  createEvent, getAllEvent, getEventById, updateEvent, deleteEvent, searchEvent
} = require('../controllers/eventController');
const { verifyToken, isAdmin } = require('../middlewares/auth');
const upload = require('../middlewares/upload');

router.get('/search', verifyToken, searchEvent);

router.post('/', verifyToken, isAdmin, upload.single('poster'), createEvent);
router.get('/', verifyToken, getAllEvent);
router.get('/:id', verifyToken, getEventById);
router.put('/:id', verifyToken, isAdmin, upload.single('poster'), updateEvent);
router.delete('/:id', verifyToken, isAdmin, deleteEvent);

module.exports = router;