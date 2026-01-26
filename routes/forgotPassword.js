// routes/forgotPassword.js
const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const forgotPasswordController = require('../controllers/forgotPasswordController');

const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: 'Too many requests, please try again later.'
});

router.post('/forgot-password', forgotLimiter, forgotPasswordController.requestReset);
router.post('/reset-password', forgotLimiter, forgotPasswordController.resetPassword);

module.exports = router;
