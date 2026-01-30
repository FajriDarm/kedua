const jwt = require('jsonwebtoken');

/**
 * JWT Authentication Middleware
 * Verifikasi token dari Authorization header
 */
const authMiddleware = (req, res, next) => {
  try {
    // Ambil token dari Authorization header
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: 'Token tidak ditemukan'
      });
    }

    // Check format Bearer Token
    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({
        success: false,
        message: 'Format token invalid. Gunakan: Bearer <token>'
      });
    }

    const token = parts[1];

    // Verifikasi token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');

    // Simpan data user ke req.user
    req.user = decoded;

    next();

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token sudah expired'
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Token invalid'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Autentikasi gagal',
      error: error.message
    });
  }
};

/**
 * Protect Middleware
 * Verifikasi token dari Authorization header atau cookie
 */
const protect = (req, res, next) => {
  try {
    let token;

    // Cek dari Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    // Cek dari cookie (untuk web views)
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token tidak ditemukan'
      });
    }

    // Verifikasi token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');

    // Simpan data user ke req.user
    req.user = decoded;

    next();

  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token sudah expired'
      });
    }

    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Token invalid'
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Autentikasi gagal',
      error: error.message
    });
  }
};

/**
 * Check Role Middleware
 * Contoh: authorizeRole('super_admin', 'sales')
 */
const authorizeRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Token tidak ditemukan'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Anda tidak memiliki akses untuk resource ini'
      });
    }

    next();
  };
};

/**
 * Alias untuk authorize
 */
const authorize = authorizeRole;

module.exports = {
  authMiddleware,
  protect,
  authorizeRole,
  authorize
};
