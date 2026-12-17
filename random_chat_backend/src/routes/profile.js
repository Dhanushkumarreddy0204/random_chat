const express = require('express');
const router = express.Router();
const { getProfile } = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

// @route   GET /api/profile
// @desc    Get authenticated user profile
// @access  Private
router.get('/', authMiddleware, getProfile);

module.exports = router;
