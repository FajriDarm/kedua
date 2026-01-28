const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { body, validationResult } = require('express-validator');

// Middleware untuk verify admin role
const requireAdmin = (req, res, next) => {
  if (!req.user || (req.user.role !== 'super_admin' && req.user.role !== 'super-admin' && req.user.role !== 'admin')) {
    return res.status(403).json({ error: 'Access denied. Admin only.' });
  }
  next();
};

// GET /api/admin/stats - Get dashboard statistics
router.get('/stats', requireAdmin, async (req, res) => {
  try {
    // Get all statistics in parallel for better performance
    const [usersByRole] = await pool.query(
      `SELECT r.name as role, r.display_name, COUNT(u.id) as total
       FROM roles r
       LEFT JOIN users u ON r.id = u.role_id
       GROUP BY r.id, r.name, r.display_name
       ORDER BY r.id`
    );

    const [transactionStats] = await pool.query(
      `SELECT 
         COUNT(*) as total_transactions,
         COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
         COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
         COUNT(CASE WHEN status = 'dp_paid' THEN 1 END) as dp_paid,
         COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped,
         COALESCE(SUM(total_amount), 0) as total_revenue
       FROM transactions`
    );

    const [commissionStats] = await pool.query(
      `SELECT 
         COUNT(*) as total_commissions,
         COUNT(CASE WHEN commission_status = 'ready_for_withdraw' THEN 1 END) as ready_for_withdraw,
         COUNT(CASE WHEN commission_status = 'paid' THEN 1 END) as paid,
         COUNT(CASE WHEN stage_status = 'in_review' THEN 1 END) as in_review,
         COALESCE(SUM(CASE WHEN commission_status = 'ready_for_withdraw' THEN amount ELSE 0 END), 0) as total_ready_for_payout,
         COALESCE(SUM(amount), 0) as total_commission_amount
       FROM commissions`
    );

    const [payoutStats] = await pool.query(
      `SELECT COALESCE(SUM(amount), 0) as pending_payout
       FROM withdraw_requests
       WHERE status = 'pending'`
    );

    res.json({
      users: {
        byRole: usersByRole,
        total: usersByRole.reduce((sum, role) => sum + (role.total || 0), 0)
      },
      transactions: transactionStats[0],
      commissions: commissionStats[0],
      payouts: payoutStats[0]
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

// GET /api/admin/commission-stages - Get commission stages configuration
router.get('/commission-stages', requireAdmin, async (req, res) => {
  try {
    const [stages] = await pool.query(
      `SELECT id, stage_number, name, description, commission_percentage, 
         min_amount, max_amount, is_active, created_at
       FROM commission_stages
       ORDER BY stage_number`
    );
    res.json(stages);
  } catch (error) {
    console.error('Error fetching commission stages:', error);
    res.status(500).json({ error: 'Failed to fetch commission stages' });
  }
});

// POST /api/admin/commission-stages - Create new commission stage
router.post('/commission-stages', requireAdmin, [
  body('stage_number').isInt({ min: 1, max: 3 }),
  body('name').trim().notEmpty(),
  body('commission_percentage').isFloat({ min: 0, max: 100 }),
  body('created_by').isInt()
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { stage_number, name, description, commission_percentage, min_amount, max_amount, created_by } = req.body;

    const [result] = await pool.query(
      `INSERT INTO commission_stages 
       (stage_number, name, description, commission_percentage, min_amount, max_amount, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [stage_number, name, description || null, commission_percentage, min_amount || null, max_amount || null, created_by]
    );

    res.status(201).json({
      message: 'Commission stage created successfully',
      id: result.insertId
    });
  } catch (error) {
    console.error('Error creating commission stage:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Stage number already exists' });
    }
    res.status(500).json({ error: 'Failed to create commission stage' });
  }
});

// PUT /api/admin/commission-stages/:id - Update commission stage
router.put('/commission-stages/:id', requireAdmin, [
  body('name').optional().trim().notEmpty(),
  body('commission_percentage').optional().isFloat({ min: 0, max: 100 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { name, description, commission_percentage, min_amount, max_amount, is_active } = req.body;
    const { id } = req.params;

    const [result] = await pool.query(
      `UPDATE commission_stages
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           commission_percentage = COALESCE(?, commission_percentage),
           min_amount = COALESCE(?, min_amount),
           max_amount = COALESCE(?, max_amount),
           is_active = COALESCE(?, is_active)
       WHERE id = ?`,
      [name, description, commission_percentage, min_amount, max_amount, is_active, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Commission stage not found' });
    }

    res.json({ message: 'Commission stage updated successfully' });
  } catch (error) {
    console.error('Error updating commission stage:', error);
    res.status(500).json({ error: 'Failed to update commission stage' });
  }
});

// GET /api/admin/pending-reviews - Get commissions pending review
router.get('/pending-reviews', requireAdmin, async (req, res) => {
  try {
    const { limit = 50 } = req.query;

    const [reviews] = await pool.query(
      `SELECT 
         c.id,
         t.transaction_code,
         u.name as affiliate_name,
         cs.stage_number,
         cs.name as stage_name,
         c.amount,
         c.created_at,
         c.review_deadline
       FROM commissions c
       JOIN commission_stages cs ON c.stage_id = cs.id
       JOIN transactions t ON c.transaction_id = t.id
       JOIN users u ON c.affiliate_id = u.id
       WHERE c.stage_status = 'in_review'
       ORDER BY c.created_at ASC
       LIMIT ?`,
      [parseInt(limit)]
    );

    res.json(reviews);
  } catch (error) {
    console.error('Error fetching pending reviews:', error);
    res.status(500).json({ error: 'Failed to fetch pending reviews' });
  }
});

// GET /api/admin/recent-transactions - Get recent transactions
router.get('/recent-transactions', requireAdmin, async (req, res) => {
  try {
    const { limit = 20 } = req.query;

    const [transactions] = await pool.query(
      `SELECT t.id, t.transaction_code, t.total_amount, t.status, t.created_at,
         c.name as customer_name,
         a.name as affiliate_name,
         s.name as sales_name
       FROM transactions t
       JOIN customers c ON t.customer_id = c.id
       LEFT JOIN users a ON t.affiliate_id = a.id
       LEFT JOIN users s ON t.sales_id = s.id
       ORDER BY t.created_at DESC
       LIMIT ?`,
      [parseInt(limit)]
    );

    res.json(transactions);
  } catch (error) {
    console.error('Error fetching recent transactions:', error);
    res.status(500).json({ error: 'Failed to fetch recent transactions' });
  }
});

// GET /api/admin/users - Get all users with filtering
router.get('/users', requireAdmin, async (req, res) => {
  try {
    const { role, status, search, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT u.id, u.name, u.email, u.phone, u.status, u.created_at,
             r.id as role_id, r.name as role, r.display_name as role_name,
             u.commission_rate, u.total_commission, u.total_withdrawn,
             s.name as sales_name, u.bank_name, u.bank_account, u.bank_account_name, u.sales_id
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

    query += ' ORDER BY u.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [users] = await pool.query(query, params);

    // Get total count
    let countQuery = 'SELECT COUNT(*) as total FROM users u JOIN roles r ON u.role_id = r.id WHERE 1=1';
    const countParams = [];
    
    if (role) {
      countQuery += ' AND r.name = ?';
      countParams.push(role);
    }
    if (status) {
      countQuery += ' AND u.status = ?';
      countParams.push(status);
    }
    if (search) {
      countQuery += ' AND (u.name LIKE ? OR u.email LIKE ? OR u.phone LIKE ?)';
      const searchTerm = `%${search}%`;
      countParams.push(searchTerm, searchTerm, searchTerm);
    }

    const [countResult] = await pool.query(countQuery, countParams);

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
});

// GET /api/admin/users/:id - Get single user
router.get('/users/:id', requireAdmin, async (req, res) => {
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
});

// GET /api/admin/users/role/:role - Get users by role
router.get('/users/role/:role', requireAdmin, async (req, res) => {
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
});

// POST /api/admin/users - Create new user
router.post('/users', requireAdmin, async (req, res) => {
  try {
    const { name, email, password, phone, role_id, sales_id, commission_rate, bank_name, bank_account, bank_account_name, status } = req.body;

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
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert user
    const [result] = await pool.query(
      `INSERT INTO users (name, email, password, phone, role_id, sales_id, commission_rate, bank_name, bank_account, bank_account_name, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, email, hashedPassword, phone || null, role_id, sales_id || null, commission_rate || 0, bank_name || null, bank_account || null, bank_account_name || null, status || 'active']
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
});

// PUT /api/admin/users/:id - Update user
router.put('/users/:id', requireAdmin, async (req, res) => {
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
    await pool.query(
      `UPDATE users
       SET name = COALESCE(?, name),
           email = COALESCE(?, email),
           phone = COALESCE(?, phone),
           role_id = COALESCE(?, role_id),
           sales_id = ?,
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
});

// DELETE /api/admin/users/:id - Delete user
router.delete('/users/:id', requireAdmin, async (req, res) => {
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
});

// PUT /api/admin/users/:id/status - Update user status
router.put('/users/:id/status', requireAdmin, [
  body('status').isIn(['active', 'inactive', 'suspended'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      success: false,
      errors: errors.array() 
    });
  }

  try {
    const { id } = req.params;
    const { status } = req.body;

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
});

// POST /api/admin/users/:id/reset-password - Reset user password
router.post('/users/:id/reset-password', requireAdmin, async (req, res) => {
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
    const bcrypt = require('bcryptjs');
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
});

// GET /api/admin/payout-batches - Get payout batches
router.get('/payout-batches', requireAdmin, async (req, res) => {
  try {
    const { status, month, year } = req.query;

    let query = `
      SELECT pb.id, pb.batch_code, pb.month, pb.year, pb.total_amount, 
             pb.total_affiliates, pb.status, pb.created_at, pb.completed_at,
             u.name as finance_name
      FROM payout_batches pb
      LEFT JOIN users u ON pb.finance_id = u.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ' AND pb.status = ?';
      params.push(status);
    }

    if (month && year) {
      query += ' AND pb.month = ? AND pb.year = ?';
      params.push(month, year);
    }

    query += ' ORDER BY pb.created_at DESC';

    const [batches] = await pool.query(query, params);

    res.json(batches);
  } catch (error) {
    console.error('Error fetching payout batches:', error);
    res.status(500).json({ error: 'Failed to fetch payout batches' });
  }
});

// POST /api/admin/payout-batches/:id/approve - Approve payout batch (Super Admin)
router.post('/payout-batches/:id/approve', requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { admin_id } = req.body; // Super admin ID

    // Check if batch exists and is in processing status
    const [batches] = await pool.query(
      'SELECT * FROM payout_batches WHERE id = ?',
      [id]
    );

    if (batches.length === 0) {
      return res.status(404).json({ error: 'Payout batch not found' });
    }

    const batch = batches[0];

    if (batch.status !== 'processing') {
      return res.status(400).json({ error: 'Batch must be in processing status to approve' });
    }

    // Update batch status to completed
    await pool.query(
      `UPDATE payout_batches 
       SET status = 'completed', completed_at = NOW()
       WHERE id = ?`,
      [id]
    );

    // Update commission status to paid
    await pool.query(
      `UPDATE commissions c
       JOIN payout_batch_items pbi ON c.id = pbi.commission_id
       SET c.commission_status = 'paid', c.payout_date = CURDATE()
       WHERE pbi.payout_batch_id = ?`,
      [id]
    );

    res.json({ message: 'Payout batch approved successfully' });
  } catch (error) {
    console.error('Error approving payout batch:', error);
    res.status(500).json({ error: 'Failed to approve payout batch' });
  }
});

// GET /api/admin/system-alerts - Get system alerts
router.get('/system-alerts', requireAdmin, async (req, res) => {
  try {
    const alerts = [];

    // Check expired review deadlines
    const [expiredReviews] = await pool.query(
      `SELECT COUNT(*) as count
       FROM commissions
       WHERE stage_status = 'waiting' 
       AND stage_id = (SELECT id FROM commission_stages WHERE stage_number = 1)
       AND created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)`
    );

    if (expiredReviews[0].count > 0) {
      alerts.push({
        type: 'warning',
        severity: 'high',
        title: 'Expired Review Deadlines',
        message: `${expiredReviews[0].count} komisi tahap 1 belum direview (lebih dari 7 hari)`,
        count: expiredReviews[0].count
      });
    }

    // Check pending payouts
    const [pendingPayouts] = await pool.query(
      `SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total
       FROM withdraw_requests
       WHERE status = 'pending'`
    );

    if (pendingPayouts[0].count > 0) {
      alerts.push({
        type: 'info',
        severity: 'medium',
        title: 'Pending Payouts',
        message: `${pendingPayouts[0].count} payout requests pending (Rp ${Number(pendingPayouts[0].total).toLocaleString('id-ID')})`,
        count: pendingPayouts[0].count,
        amount: pendingPayouts[0].total
      });
    }

    // Check ready for withdraw
    const [readyForWithdraw] = await pool.query(
      `SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total
       FROM commissions
       WHERE commission_status = 'ready_for_withdraw'`
    );

    if (readyForWithdraw[0].count > 0) {
      alerts.push({
        type: 'info',
        severity: 'low',
        title: 'Ready for Withdraw',
        message: `${readyForWithdraw[0].count} komisi siap untuk payout (Rp ${Number(readyForWithdraw[0].total).toLocaleString('id-ID')})`,
        count: readyForWithdraw[0].count,
        amount: readyForWithdraw[0].total
      });
    }

    res.json(alerts);
  } catch (error) {
    console.error('Error fetching system alerts:', error);
    res.status(500).json({ error: 'Failed to fetch system alerts' });
  }
});

module.exports = router;
