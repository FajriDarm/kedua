const pool = require('../config/database');
const bcryptjs = require('bcryptjs');

class User {
  // Create/Register user baru
  static async create(userData) {
    try {
      const { name, email, password } = userData;
      
      // Hash password
      const salt = await bcryptjs.genSalt(10);
      const hashedPassword = await bcryptjs.hash(password, salt);
      
      // Get default role_id untuk affiliate
      const [roleResult] = await pool.query(
        'SELECT id FROM roles WHERE name = ?',
        ['affiliate']
      );
      
      const roleId = roleResult.length > 0 ? roleResult[0].id : 3;
      
      // Insert user
      const [result] = await pool.query(
        'INSERT INTO users (name, email, password, role_id, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, NOW(), NOW())',
        [name, email, hashedPassword, roleId, 'active']
      );
      
      return {
        success: true,
        userId: result.insertId,
        message: 'User registered successfully'
      };
    } catch (error) {
      throw error;
    }
  }
  
  // Find user by email
  static async findByEmail(email) {
    try {
      const [users] = await pool.query(
        'SELECT u.id, u.name, u.email, u.password, u.role_id, r.name as role, u.status FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = ?',
        [email]
      );
      
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      throw error;
    }
  }
  
  // Find user by ID
  static async findById(id) {
    try {
      const [users] = await pool.query(
        'SELECT u.id, u.name, u.email, u.role_id, r.name as role, u.status FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?',
        [id]
      );
      
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      throw error;
    }
  }
  
  // Verify password
  static async verifyPassword(password, hashedPassword) {
    try {
      return await bcryptjs.compare(password, hashedPassword);
    } catch (error) {
      throw error;
    }
  }
  
  // Check if email already exists
  static async emailExists(email) {
    try {
      const [users] = await pool.query(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );
      
      return users.length > 0;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = User;
