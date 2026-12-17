const express = require('express');
const router = express.Router();
const { signup, login } = require('../controllers/authController');
const { validate } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimiter');

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', authLimiter, validate('signup'), signup);

// @route   POST /api/auth/login
// @desc    Authenticate user and get token
// @access  Public
router.post('/login', authLimiter, validate('login'), login);

const recovery = require('../controllers/recovery');
router.post('/recovery-code', authLimiter, require('../middleware/authMiddleware'), recovery.issue);
router.post('/reset-password', authLimiter, recovery.reset);

module.exports = router;
