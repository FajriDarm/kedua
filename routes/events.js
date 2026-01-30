const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const { protect, authorize } = require('../middleware/authMiddleware');

// ==================== PUBLIC ROUTES ====================

// Get active events for landing page
router.get('/active', eventController.getActiveEvents);

// Get single active event by slug
router.get('/active/:slug', eventController.getActiveEventBySlug);

// ==================== PROTECTED ROUTES (Super Admin Only) ====================

// Custom middleware untuk support cookie dari form HTML
const authenticateEventRoutes = (req, res, next) => {
    try {
        let token;

        // Cek dari cookie dulu (untuk form HTML)
        if (req.cookies && req.cookies.token) {
            token = req.cookies.token;
        }
        // Cek dari Authorization header (untuk API calls)
        else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Token tidak ditemukan. Silakan login kembali.'
            });
        }

        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_secret_key_change_this');
        req.user = decoded;

        // Cek role
        if (decoded.role !== 'super_admin' && decoded.role !== 'super-admin' && decoded.role !== 'admin') {
            return res.status(403).json({
                success: false,
                message: 'Anda tidak memiliki akses untuk resource ini'
            });
        }

        next();
    } catch (error) {
        console.error('Auth error:', error);
        return res.status(401).json({
            success: false,
            message: 'Token invalid atau expired. Silakan login kembali.'
        });
    }
};

// Apply custom middleware
router.use(authenticateEventRoutes);

// Event Management
router.post('/', eventController.createEvent);
router.get('/', eventController.getAllEvents);
router.get('/:id', eventController.getEventById);
router.put('/:id', eventController.updateEvent);
router.delete('/:id', eventController.deleteEvent);

module.exports = router;
