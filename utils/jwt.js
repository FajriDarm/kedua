const jwt = require('jsonwebtoken');

/**
 * Generate JWT Token
 */
const generateToken = (payload, expiresIn = '24h') => {
  try {
    const token = jwt.sign(
      payload,
      process.env.JWT_SECRET || 'your-secret-key-change-in-production',
      { expiresIn }
    );
    return token;
  } catch (error) {
    throw error;
  }
};

/**
 * Verify JWT Token
 */
const verifyToken = (token) => {
  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your-secret-key-change-in-production'
    );
    return decoded;
  } catch (error) {
    throw error;
  }
};

/**
 * Decode JWT Token (tanpa verify)
 */
const decodeToken = (token) => {
  try {
    const decoded = jwt.decode(token);
    return decoded;
  } catch (error) {
    throw error;
  }
};

module.exports = {
  generateToken,
  verifyToken,
  decodeToken
};
