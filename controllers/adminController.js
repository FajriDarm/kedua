const pool = require('../config/database');
const bcrypt = require('bcryptjs');

class AdminController {
  // GET /admin/users - Menampilkan halaman manajemen users
  static async usersPage(req, res) {
    try {
      // Get all roles
      const [roles] = await pool.query(
        'SELECT id, name, display_name FROM roles ORDER BY id'
      );

      // Get initial users data (limit 50)
      const [users] = await pool.query(
        `SELECT u.id, u.name, u.email, u.phone, u.status, u.created_at,
                r.name as role, r.display_name as role_name,
                u.commission_rate, u.total_commission, u.total_withdrawn,
                s.name as sales_name
         FROM users u
         JOIN roles r ON u.role_id = r.id
         LEFT JOIN users s ON u.sales_id = s.id
         ORDER BY u.created_at DESC
         LIMIT 50`
      );

      // Get statistics
      const [stats] = await pool.query(
        `SELECT 
           r.name as role,
           r.display_name,
           COUNT(u.id) as total
         FROM roles r
         LEFT JOIN users u ON r.id = u.role_id
         GROUP BY r.id, r.name, r.display_name
         ORDER BY r.id`
      );

      return res.render('admin/admin_users', {
        roles,
        users,
        stats,
        currentRoute: 'users'
      });
    } catch (error) {
      console.error('Error loading users page:', error);
      return res.status(500).render('admin/admin_users', {
        error: 'Gagal memuat data users',
        roles: [],
        users: [],
        stats: []
      });
    }
  }

  // API: Get users with filtering
  static async getUsers(req, res) {
    try {
      const { role, status, search, limit = 50, offset = 0 } = req.query;

      let query = `
        SELECT u.id, u.name, u.email, u.phone, u.status, u.created_at,
               r.id as role_id, r.name as role, r.display_name as role_name,
               u.commission_rate, u.total_commission, u.total_withdrawn,
               s.name as sales_name
        FROM users u
        JOIN roles r ON u.role_id = r.id
        LEFT JOIN users s ON u.sales_id = s.id
        WHERE 1=1
      `;
      const params = [];

      if (role) {
        query += ' AND r.name = ?';
        params.push(role);
      }

      if (status) {
        query += ' AND u.status = ?';
        params.push(status);
      }

      if (search) {
        query += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm, searchTerm);
      }

      // Get total count
      const countQuery = query.replace(
        /SELECT.*?FROM/,
        'SELECT COUNT(*) as total FROM'
      );
      const [countResult] = await pool.query(countQuery, params);

      // Add ORDER BY and LIMIT
      query += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [users] = await pool.query(query, params);

      res.json({
        success: true,
        users,
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch users'
      });
    }
  }

  // API: Get single user by ID
  static async getUser(req, res) {
    try {
      const { id } = req.params;

      const [users] = await pool.query(
        `SELECT u.id, u.name, u.email, u.phone, u.status, u.created_at,
                u.role_id, u.sales_id,
                r.name as role, r.display_name as role_name,
                u.commission_rate, u.total_commission, u.total_withdrawn,
                u.bank_name, u.bank_account, u.bank_account_name,
                s.name as sales_name
         FROM users u
         JOIN roles r ON u.role_id = r.id
         LEFT JOIN users s ON u.sales_id = s.id
         WHERE u.id = ?`,
        [id]
      );

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      res.json({
        success: true,
        user: users[0]
      });
    } catch (error) {
      console.error('Error fetching user:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user'
      });
    }
  }

  // API: Create new user
  static async createUser(req, res) {
    try {
      const { name, email, password, phone, role_id, sales_id, commission_rate, bank_name, bank_account, bank_account_name } = req.body;

      // Validate required fields
      if (!name || !email || !password || !role_id) {
        return res.status(400).json({
          success: false,
          error: 'Name, email, password, and role are required'
        });
      }

      // Check if email already exists
      const [existing] = await pool.query(
        'SELECT id FROM users WHERE email = ?',
        [email]
      );

      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          error: 'Email already exists'
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert user
      const [result] = await pool.query(
        `INSERT INTO users (name, email, password, phone, role_id, sales_id, commission_rate, bank_name, bank_account, bank_account_name, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [name, email, hashedPassword, phone || null, role_id, sales_id || null, commission_rate || 0, bank_name || null, bank_account || null, bank_account_name || null]
      );

      res.status(201).json({
        success: true,
        message: 'User created successfully',
        userId: result.insertId
      });
    } catch (error) {
      console.error('Error creating user:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create user'
      });
    }
  }

  // API: Update user
  static async updateUser(req, res) {
    try {
      const { id } = req.params;
      const { name, email, phone, role_id, sales_id, commission_rate, bank_name, bank_account, bank_account_name, status } = req.body;

      // Check if user exists
      const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Check if email already exists (excluding current user)
      if (email) {
        const [emailCheck] = await pool.query(
          'SELECT id FROM users WHERE email = ? AND id != ?',
          [email, id]
        );

        if (emailCheck.length > 0) {
          return res.status(400).json({
            success: false,
            error: 'Email already exists'
          });
        }
      }

      // Update user
      const [result] = await pool.query(
        `UPDATE users
         SET name = COALESCE(?, name),
             email = COALESCE(?, email),
             phone = COALESCE(?, phone),
             role_id = COALESCE(?, role_id),
             sales_id = COALESCE(?, sales_id),
             commission_rate = COALESCE(?, commission_rate),
             bank_name = COALESCE(?, bank_name),
             bank_account = COALESCE(?, bank_account),
             bank_account_name = COALESCE(?, bank_account_name),
             status = COALESCE(?, status)
         WHERE id = ?`,
        [name, email, phone, role_id, sales_id, commission_rate, bank_name, bank_account, bank_account_name, status, id]
      );

      res.json({
        success: true,
        message: 'User updated successfully'
      });
    } catch (error) {
      console.error('Error updating user:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update user'
      });
    }
  }

  // API: Delete user (soft delete - set status to inactive)
  static async deleteUser(req, res) {
    try {
      const { id } = req.params;

      // Check if user exists
      const [existing] = await pool.query('SELECT id, role_id FROM users WHERE id = ?', [id]);
      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      // Prevent deleting super admin
      if (existing[0].role_id === 1) {
        return res.status(403).json({
          success: false,
          error: 'Cannot delete super admin'
        });
      }

      // Soft delete (set status to inactive)
      await pool.query(
        'UPDATE users SET status = ? WHERE id = ?',
        ['inactive', id]
      );

      res.json({
        success: true,
        message: 'User deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting user:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete user'
      });
    }
  }

  // API: Update user status
  static async updateUserStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!['active', 'inactive', 'suspended'].includes(status)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid status'
        });
      }

      const [result] = await pool.query(
        'UPDATE users SET status = ? WHERE id = ?',
        [status, id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          error: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'User status updated successfully'
      });
    } catch (error) {
      console.error('Error updating user status:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update user status'
      });
    }
  }

  // API: Reset user password
  static async resetPassword(req, res) {
    try {
      const { id } = req.params;
      const { new_password } = req.body;

      if (!new_password || new_password.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'Password must be at least 6 characters'
        });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(new_password, 10);

      await pool.query(
        'UPDATE users SET password = ? WHERE id = ?',
        [hashedPassword, id]
      );

      res.json({
        success: true,
        message: 'Password reset successfully'
      });
    } catch (error) {
      console.error('Error resetting password:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reset password'
      });
    }
  }

  // API: Get users by role
  static async getUsersByRole(req, res) {
    try {
      const { role } = req.params;

      const [users] = await pool.query(
        `SELECT u.id, u.name, u.email, u.phone, u.status
         FROM users u
         JOIN roles r ON u.role_id = r.id
         WHERE r.name = ?
         ORDER BY u.name ASC`,
        [role]
      );

      res.json({
        success: true,
        users
      });
    } catch (error) {
      console.error('Error fetching users by role:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch users'
      });
    }
  }
}

module.exports = AdminController;
