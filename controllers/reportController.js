const pool = require('../config/database');

class ReportController {
  // GET /admin/laporan - Halaman laporan & monitoring
  static async laporanPage(req, res) {
    try {
      // Get date range from query or default to current month
      const { start_date, end_date } = req.query;
      const startDate = start_date || new Date().toISOString().slice(0, 7) + '-01';
      const endDate = end_date || new Date().toISOString().slice(0, 10);

      // Transaction statistics
      const [transactionStats] = await pool.query(
        `SELECT 
           COUNT(*) as total_transactions,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
           COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
           COUNT(CASE WHEN status = 'dp_paid' THEN 1 END) as dp_paid,
           COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped,
           COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
           COALESCE(SUM(total_amount), 0) as total_revenue
         FROM transactions
         WHERE DATE(created_at) BETWEEN ? AND ?`,
        [startDate, endDate]
      );

      // Commission statistics
      const [commissionStats] = await pool.query(
        `SELECT 
           COUNT(*) as total_commissions,
           COUNT(CASE WHEN commission_status = 'ready_for_withdraw' THEN 1 END) as ready_for_withdraw,
           COUNT(CASE WHEN commission_status = 'paid' THEN 1 END) as paid,
           COUNT(CASE WHEN stage_status = 'approved' THEN 1 END) as stage_approved,
           COALESCE(SUM(amount), 0) as total_commission_amount
         FROM commissions
         WHERE DATE(created_at) BETWEEN ? AND ?`,
        [startDate, endDate]
      );

      // Top affiliates
      const [topAffiliates] = await pool.query(
        `SELECT u.id, u.name, u.email,
           COUNT(c.id) as total_commissions,
           COALESCE(SUM(c.amount), 0) as total_earnings,
           COALESCE(SUM(CASE WHEN c.commission_status = 'paid' THEN c.amount ELSE 0 END), 0) as paid_amount
         FROM users u
         JOIN commissions c ON u.id = c.affiliate_id
         WHERE DATE(c.created_at) BETWEEN ? AND ?
         GROUP BY u.id, u.name, u.email
         ORDER BY total_earnings DESC
         LIMIT 10`,
        [startDate, endDate]
      );

      // Top products
      const [topProducts] = await pool.query(
        `SELECT p.id, p.name, p.price,
           COUNT(t.id) as total_sales,
           COALESCE(SUM(t.total_amount), 0) as total_revenue
         FROM products p
         JOIN transactions t ON p.id = t.product_id
         WHERE DATE(t.created_at) BETWEEN ? AND ?
         GROUP BY p.id, p.name, p.price
         ORDER BY total_sales DESC
         LIMIT 10`,
        [startDate, endDate]
      );

      // Daily revenue trend
      const [dailyRevenue] = await pool.query(
        `SELECT DATE(created_at) as date, 
           COUNT(*) as transactions,
           COALESCE(SUM(total_amount), 0) as revenue
         FROM transactions
         WHERE DATE(created_at) BETWEEN ? AND ?
         GROUP BY DATE(created_at)
         ORDER BY date ASC`,
        [startDate, endDate]
      );

      // Payout summary
      const [payoutSummary] = await pool.query(
        `SELECT 
           COUNT(*) as total_batches,
           COALESCE(SUM(total_amount), 0) as total_payout,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_batches
         FROM payout_batches
         WHERE DATE(created_at) BETWEEN ? AND ?`,
        [startDate, endDate]
      );

      return res.render('admin/admin_laporan', {
        transactionStats: transactionStats[0],
        commissionStats: commissionStats[0],
        topAffiliates,
        topProducts,
        dailyRevenue,
        payoutSummary: payoutSummary[0],
        filters: { start_date: startDate, end_date: endDate },
        currentRoute: 'laporan'
      });
    } catch (error) {
      console.error('Error loading laporan page:', error);
      return res.status(500).render('admin/admin_laporan', {
        error: 'Gagal memuat data laporan',
        transactionStats: {},
        commissionStats: {},
        topAffiliates: [],
        topProducts: [],
        dailyRevenue: [],
        payoutSummary: {},
        filters: {}
      });
    }
  }

  // API: Get report data with filters
  static async getReportData(req, res) {
    try {
      const { start_date, end_date, type } = req.query;

      let query = '';
      let params = [];

      switch (type) {
        case 'transactions':
          query = `
            SELECT DATE(created_at) as date, 
                   COUNT(*) as count,
                   COALESCE(SUM(total_amount), 0) as total
            FROM transactions
            WHERE DATE(created_at) BETWEEN ? AND ?
            GROUP BY DATE(created_at)
            ORDER BY date ASC`;
          params = [start_date, end_date];
          break;

        case 'commissions':
          query = `
            SELECT DATE(created_at) as date,
                   COUNT(*) as count,
                   COALESCE(SUM(amount), 0) as total
            FROM commissions
            WHERE DATE(created_at) BETWEEN ? AND ?
            GROUP BY DATE(created_at)
            ORDER BY date ASC`;
          params = [start_date, end_date];
          break;

        case 'affiliates':
          query = `
            SELECT u.name, u.email,
                   COUNT(c.id) as commissions,
                   COALESCE(SUM(c.amount), 0) as earnings
            FROM users u
            JOIN commissions c ON u.id = c.affiliate_id
            WHERE DATE(c.created_at) BETWEEN ? AND ?
            GROUP BY u.id, u.name, u.email
            ORDER BY earnings DESC
            LIMIT 20`;
          params = [start_date, end_date];
          break;

        default:
          return res.status(400).json({
            success: false,
            error: 'Invalid report type'
          });
      }

      const [data] = await pool.query(query, params);

      res.json({
        success: true,
        data
      });
    } catch (error) {
      console.error('Error fetching report data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch report data'
      });
    }
  }
}

class LogController {
  // GET /admin/log - Halaman log aktivitas sistem
  static async logPage(req, res) {
    try {
      // Get filters from query
      const { action, user_id, start_date, end_date, limit = 100 } = req.query;

      // Build query with filters
      let query = `
        SELECT al.*, u.name as user_name
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE 1=1
      `;
      const params = [];

      if (action) {
        query += ' AND al.action = ?';
        params.push(action);
      }

      if (user_id) {
        query += ' AND al.user_id = ?';
        params.push(user_id);
      }

      if (start_date) {
        query += ' AND DATE(al.created_at) >= ?';
        params.push(start_date);
      }

      if (end_date) {
        query += ' AND DATE(al.created_at) <= ?';
        params.push(end_date);
      }

      query += ' ORDER BY al.created_at DESC LIMIT ?';
      params.push(parseInt(limit));

      const [logs] = await pool.query(query, params);

      // Get unique actions for filter dropdown
      const [actions] = await pool.query(
        `SELECT DISTINCT action 
         FROM audit_logs 
         ORDER BY action ASC`
      );

      // Get statistics
      const [stats] = await pool.query(
        `SELECT 
           COUNT(*) as total_logs,
           COUNT(DISTINCT user_id) as total_users,
           COUNT(DISTINCT action) as total_actions,
           COUNT(CASE WHEN DATE(created_at) = CURDATE() THEN 1 END) as today_logs
         FROM audit_logs`
      );

      // Recent activity summary
      const [summary] = await pool.query(
        `SELECT action, COUNT(*) as count
         FROM audit_logs
         WHERE DATE(created_at) = CURDATE()
         GROUP BY action
         ORDER BY count DESC
         LIMIT 10`
      );

      return res.render('admin/admin_log', {
        logs,
        actions: actions.map(a => a.action),
        stats: stats[0],
        summary,
        filters: { action, user_id, start_date, end_date },
        currentRoute: 'log'
      });
    } catch (error) {
      console.error('Error loading log page:', error);
      return res.status(500).render('admin/admin_log', {
        error: 'Gagal memuat data log',
        logs: [],
        actions: [],
        stats: {},
        summary: [],
        filters: {}
      });
    }
  }

  // API: Get logs with filters
  static async getLogs(req, res) {
    try {
      const { action, user_id, start_date, end_date, limit = 100, offset = 0 } = req.query;

      let query = `
        SELECT al.*, u.name as user_name
        FROM audit_logs al
        LEFT JOIN users u ON al.user_id = u.id
        WHERE 1=1
      `;
      const params = [];

      if (action) {
        query += ' AND al.action = ?';
        params.push(action);
      }

      if (user_id) {
        query += ' AND al.user_id = ?';
        params.push(user_id);
      }

      if (start_date) {
        query += ' AND DATE(al.created_at) >= ?';
        params.push(start_date);
      }

      if (end_date) {
        query += ' AND DATE(al.created_at) <= ?';
        params.push(end_date);
      }

      // Get total count
      const countQuery = query.replace(/SELECT.*?FROM/, 'SELECT COUNT(*) as total FROM');
      const [countResult] = await pool.query(countQuery, params);

      query += ' ORDER BY al.created_at DESC LIMIT ? OFFSET ?';
      params.push(parseInt(limit), parseInt(offset));

      const [logs] = await pool.query(query, params);

      res.json({
        success: true,
        logs,
        total: countResult[0].total,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } catch (error) {
      console.error('Error fetching logs:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch logs'
      });
    }
  }

  // API: Create log entry
  static async createLog(req, res) {
    try {
      const { user_id, action, model_type, model_id, old_values, new_values, notes } = req.body;

      if (!user_id || !action) {
        return res.status(400).json({
          success: false,
          error: 'user_id and action are required'
        });
      }

      const [result] = await pool.query(
        `INSERT INTO audit_logs (user_id, action, model_type, model_id, old_values, new_values, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          user_id,
          action,
          model_type || null,
          model_id || null,
          old_values ? JSON.stringify(old_values) : null,
          new_values ? JSON.stringify(new_values) : null,
          notes || null
        ]
      );

      res.status(201).json({
        success: true,
        message: 'Log created successfully',
        logId: result.insertId
      });
    } catch (error) {
      console.error('Error creating log:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create log'
      });
    }
  }
}

module.exports = { ReportController, LogController };
