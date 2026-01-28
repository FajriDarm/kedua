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
  
  // Update profile user
  static async updateProfile(userId, userData) {
    try {
      const { name, email, phone, bank_name, bank_account, bank_account_name } = userData;
      
      const [result] = await pool.query(
        'UPDATE users SET name = ?, email = ?, phone = ?, bank_name = ?, bank_account = ?, bank_account_name = ?, updated_at = NOW() WHERE id = ?',
        [name, email, phone, bank_name, bank_account, bank_account_name, userId]
      );
      
      return {
        success: true,
        message: 'Profile updated successfully'
      };
    } catch (error) {
      throw error;
    }
  }
  
  // Change password
  static async changePassword(userId, currentPassword, newPassword) {
    try {
      // Get current user
      const [users] = await pool.query(
        'SELECT password FROM users WHERE id = ?',
        [userId]
      );
      
      if (users.length === 0) {
        throw new Error('User not found');
      }
      
      // Verify current password
      const isMatch = await bcryptjs.compare(currentPassword, users[0].password);
      if (!isMatch) {
        return {
          success: false,
          message: 'Current password is incorrect'
        };
      }
      
      // Hash new password
      const salt = await bcryptjs.genSalt(10);
      const hashedPassword = await bcryptjs.hash(newPassword, salt);
      
      // Update password
      await pool.query(
        'UPDATE users SET password = ?, updated_at = NOW() WHERE id = ?',
        [hashedPassword, userId]
      );
      
      return {
        success: true,
        message: 'Password changed successfully'
      };
    } catch (error) {
      throw error;
    }
  }
  
  // Get complete user profile by ID
  static async getProfileById(id) {
    try {
      const [users] = await pool.query(
        'SELECT u.id, u.name, u.email, u.phone, u.bank_name, u.bank_account, u.bank_account_name, u.role_id, r.name as role, u.status, u.commission_rate, u.total_commission, u.total_withdrawn, u.created_at FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?',
        [id]
      );
      
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      throw error;
    }
  }
  
  // Check if email exists for other users (exclude current user)
  static async emailExistsForOther(email, currentUserId) {
    try {
      const [users] = await pool.query(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [email, currentUserId]
      );
      
      return users.length > 0;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = User;
