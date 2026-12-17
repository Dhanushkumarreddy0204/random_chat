const express = require('express');
const router = express.Router();
const { getSavedChats } = require('../controllers/chatController');
const authMiddleware = require('../middleware/authMiddleware');

//All routes protected
router.use(authMiddleware);

router.get('/', getSavedChats);
router.post('/delete', require('../controllers/chatController').deleteChats);
router.get('/reports', require('../controllers/chatController').getReports);
router.post('/reports/:id/resolve', require('../controllers/chatController').resolveReport);

module.exports = router;
