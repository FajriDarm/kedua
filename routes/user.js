const express = require('express');
const router = express.Router();
const UserController = require('../controllers/userController');

// Note: Authentication middleware will be applied in server.js
// for page routes (requireAuth) and API routes (authMiddleware)

// Profile Routes - For browser views (uses cookie-based auth)
router.get('/profile', UserController.getProfilePage);
router.put('/profile', UserController.updateProfile);

// Settings Routes - For browser views (uses cookie-based auth)
router.get('/settings', UserController.getSettingsPage);
router.post('/settings/change-password', UserController.changePassword);

// API Route - For AJAX calls (uses Bearer token auth)
router.get('/api/profile', UserController.getProfileData);

module.exports = router;
