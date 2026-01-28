const pool = require('../config/database');

class SalesController {
  static async getCommissionDetails(req, res) {
    try {
      const { id } = req.params;

      const [commissions] = await pool.query(
        `SELECT 
           c.id as commission_id,
           c.amount,
           c.stage_status,
           c.commission_status,
           c.created_at as commission_date,
           c.notes,
           t.transaction_code,
           t.total_amount as transaction_amount,
           t.status as transaction_status,
           cs.stage_number,
           cs.name as stage_name,
           cs.description as stage_description,
           u.id as affiliate_id,
           u.name as affiliate_name,
           u.email as affiliate_email,
           cust.name as customer_name,
           cust.email as customer_email,
           cust.phone as customer_phone,
           ch.message as chat_content,
           ch.chat_date,
           dp.payment_proof as dp_proof,
           dp.verified_at as dp_verified_at,
           dp.verified_by as dp_verified_by,
           s.name as dp_verified_by_name,
           DATEDIFF(NOW(), c.created_at) as days_pending
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         JOIN customers cust ON t.customer_id = cust.id
         LEFT JOIN chat_histories ch ON t.id = ch.transaction_id
         LEFT JOIN dp_verifications dp ON t.id = dp.transaction_id
         LEFT JOIN users s ON dp.verified_by = s.id
         WHERE c.id = ?`,
        [id]
      );

      if (commissions.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Commission not found'
        });
      }

      return res.json({
        success: true,
        data: commissions[0]
      });
    } catch (error) {
      console.error('Get commission details error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to get commission details',
        error: error.message
      });
    }
  }

  static async approveCommission(req, res) {
    const connection = await pool.getConnection();
    
    try {
      const { id } = req.params;
      const { notes } = req.body;
      const salesId = req.user.id;

      await connection.beginTransaction();

      // Check if commission exists and is in review
      const [commissions] = await connection.query(
        `SELECT c.id, c.stage_id, c.stage_status, c.transaction_id, cs.stage_number
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         WHERE c.id = ?`,
        [id]
      );

      if (commissions.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Commission not found'
        });
      }

      const commission = commissions[0];

      if (commission.stage_status !== 'in_review' && commission.stage_status !== 'waiting') {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          message: 'Commission is not in review status'
        });
      }

      // For stage 2, check if DP is verified
      if (commission.stage_number === 2) {
        const [dpCheck] = await connection.query(
          `SELECT id FROM dp_verifications 
           WHERE transaction_id = ? AND status = 'verified'`,
          [commission.transaction_id]
        );

        if (dpCheck.length === 0) {
          await connection.rollback();
          return res.status(400).json({
            success: false,
            message: 'DP must be verified by Finance before approval'
          });
        }
      }

      // Update commission status
      await connection.query(
        `UPDATE commissions 
         SET stage_status = 'approved', 
             commission_status = 'approved',
             notes = ?,
             updated_at = NOW()
         WHERE id = ?`,
        [notes || '', id]
      );

      // Check if all stages for this transaction are approved
      const [allStages] = await connection.query(
        `SELECT COUNT(*) as total, 
           SUM(CASE WHEN stage_status = 'approved' THEN 1 ELSE 0 END) as approved
         FROM commissions
         WHERE transaction_id = ?`,
        [commission.transaction_id]
      );

      // If all stages are approved, update commission status to ready_for_withdraw
      if (allStages[0].total === allStages[0].approved) {
        await connection.query(
          `UPDATE commissions 
           SET commission_status = 'ready_for_withdraw'
           WHERE transaction_id = ?`,
          [commission.transaction_id]
        );
      }

      // Log the approval
      await connection.query(
        `INSERT INTO commission_logs (commission_id, old_stage_status, new_stage_status, changed_by, notes, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [id, 'in_review', 'approved', salesId, notes || 'Commission approved by Sales']
      );

      await connection.commit();

      return res.json({
        success: true,
        message: 'Commission approved successfully',
        data: {
          commission_id: id,
          stage_status: 'approved',
          commission_status: allStages[0].total === allStages[0].approved ? 'ready_for_withdraw' : 'approved'
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Approve commission error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to approve commission',
        error: error.message
      });
    } finally {
      connection.release();
    }
  }

  static async rejectCommission(req, res) {
    const connection = await pool.getConnection();
    
    try {
      const { id } = req.params;
      const { notes, reason } = req.body;
      const salesId = req.user.id;

      await connection.beginTransaction();

      // Check if commission exists
      const [commissions] = await pool.query(
        `SELECT id, stage_status FROM commissions WHERE id = ?`,
        [id]
      );

      if (commissions.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          message: 'Commission not found'
        });
      }

      // Update commission status to rejected
      await connection.query(
        `UPDATE commissions 
         SET stage_status = 'rejected', 
             commission_status = 'rejected',
             notes = ?,
             updated_at = NOW()
         WHERE id = ?`,
        [notes || reason || 'Rejected by Sales', id]
      );

      // Log the rejection
      await connection.query(
        `INSERT INTO commission_logs (commission_id, old_stage_status, new_stage_status, changed_by, notes, created_at)
         VALUES (?, ?, ?, ?, ?, NOW())`,
        [id, 'in_review', 'rejected', salesId, notes || reason || 'Commission rejected by Sales']
      );

      await connection.commit();

      return res.json({
        success: true,
        message: 'Commission rejected successfully',
        data: {
          commission_id: id,
          stage_status: 'rejected',
          commission_status: 'rejected'
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Reject commission error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to reject commission',
        error: error.message
      });
    } finally {
      connection.release();
    }
  }

  static async getPendingCommissions(req, res) {
    try {
      const { stage, limit = 50 } = req.query;

      let query = `
        SELECT 
          c.id as commission_id,
          c.amount,
          c.stage_status,
          c.created_at as commission_date,
          t.transaction_code,
          t.total_amount as transaction_amount,
          t.status as transaction_status,
          cs.stage_number,
          cs.name as stage_name,
          u.name as affiliate_name,
          u.email as affiliate_email,
          cust.name as customer_name,
          cust.phone as customer_phone,
          DATEDIFF(NOW(), c.created_at) as days_pending
        FROM commissions c
        JOIN commission_stages cs ON c.stage_id = cs.id
        JOIN transactions t ON c.transaction_id = t.id
        JOIN users u ON c.affiliate_id = u.id
        JOIN customers cust ON t.customer_id = cust.id
        WHERE c.stage_status = 'in_review'
      `;

      const params = [];

      if (stage) {
        query += ` AND cs.stage_number = ?`;
        params.push(stage);
      }

      query += ` ORDER BY c.created_at ASC LIMIT ?`;
      params.push(parseInt(limit));

      const [pendingCommissions] = await pool.query(query, params);

      return res.json({
        success: true,
        data: pendingCommissions,
        count: pendingCommissions.length
      });
    } catch (error) {
      console.error('Get pending commissions error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to get pending commissions',
        error: error.message
      });
    }
  }

  static async getCommissionsByStage(req, res) {
    try {
      const { stageNumber } = req.params;
      const { status = 'in_review' } = req.query;

      const [commissions] = await pool.query(
        `SELECT 
           c.id as commission_id,
           c.amount,
           c.stage_status,
           c.commission_status,
           c.created_at as commission_date,
           t.transaction_code,
           cs.stage_number,
           cs.name as stage_name,
           u.name as affiliate_name,
           cust.name as customer_name,
           DATEDIFF(NOW(), c.created_at) as days_pending
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         JOIN customers cust ON t.customer_id = cust.id
         WHERE cs.stage_number = ? AND c.stage_status = ?
         ORDER BY c.created_at DESC
         LIMIT 100`,
        [stageNumber, status]
      );

      return res.json({
        success: true,
        data: commissions,
        count: commissions.length
      });
    } catch (error) {
      console.error('Get commissions by stage error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to get commissions',
        error: error.message
      });
    }
  }

  static async getAffiliatePerformance(req, res) {
    try {
      const { limit = 20, sortBy = 'total_commission', sortOrder = 'DESC' } = req.query;

      const [affiliates] = await pool.query(
        `SELECT 
           u.id,
           u.name,
           u.email,
           COUNT(DISTINCT t.id) as total_transactions,
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as approved_stages,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as pending_reviews,
           COUNT(CASE WHEN c.stage_status = 'rejected' THEN 1 END) as rejected_stages,
           COALESCE(SUM(CASE WHEN c.stage_status = 'approved' THEN c.amount ELSE 0 END), 0) as total_commission,
           COALESCE(SUM(CASE WHEN c.stage_status = 'in_review' THEN c.amount ELSE 0 END), 0) as pending_commission,
           MAX(c.created_at) as last_activity
         FROM users u
         LEFT JOIN transactions t ON u.id = t.affiliate_id
         LEFT JOIN commissions c ON t.id = c.transaction_id
         WHERE u.role_id = (SELECT id FROM roles WHERE name = 'affiliate' LIMIT 1)
         GROUP BY u.id, u.name, u.email
         HAVING total_transactions > 0
         ORDER BY ${sortBy} ${sortOrder}
         LIMIT ?`,
        [parseInt(limit)]
      );

      return res.json({
        success: true,
        data: affiliates,
        count: affiliates.length
      });
    } catch (error) {
      console.error('Get affiliate performance error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to get affiliate performance',
        error: error.message
      });
    }
  }

  static async getSalesStatistics(req, res) {
    try {
      const { period = '30' } = req.query;
      const days = parseInt(period);

      // Overall statistics
      const [overallStats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as total_approved,
           COUNT(CASE WHEN c.stage_status = 'rejected' THEN 1 END) as total_rejected,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as total_in_review,
           COUNT(CASE WHEN c.stage_status = 'waiting' THEN 1 END) as total_waiting,
           COALESCE(SUM(CASE WHEN c.stage_status = 'approved' THEN c.amount ELSE 0 END), 0) as approved_amount,
           COALESCE(SUM(CASE WHEN c.stage_status = 'rejected' THEN c.amount ELSE 0 END), 0) as rejected_amount,
           COALESCE(SUM(CASE WHEN c.stage_status = 'in_review' THEN c.amount ELSE 0 END), 0) as in_review_amount
         FROM commissions c
         WHERE c.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
        [days]
      );

      // Statistics by stage
      const [stageStats] = await pool.query(
        `SELECT 
           cs.stage_number,
           cs.name as stage_name,
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as approved,
           COUNT(CASE WHEN c.stage_status = 'rejected' THEN 1 END) as rejected,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as in_review,
           COUNT(CASE WHEN c.stage_status = 'waiting' THEN 1 END) as waiting,
           COALESCE(SUM(CASE WHEN c.stage_status = 'approved' THEN c.amount ELSE 0 END), 0) as approved_amount
         FROM commission_stages cs
         LEFT JOIN commissions c ON cs.id = c.stage_id AND c.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
         GROUP BY cs.stage_number, cs.stage_name
         ORDER BY cs.stage_number`,
        [days]
      );

      // Daily trend
      const [dailyTrend] = await pool.query(
        `SELECT 
           DATE(c.created_at) as date,
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as approved,
           COUNT(CASE WHEN c.stage_status = 'rejected' THEN 1 END) as rejected,
           COALESCE(SUM(CASE WHEN c.stage_status = 'approved' THEN c.amount ELSE 0 END), 0) as approved_amount
         FROM commissions c
         WHERE c.created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
         GROUP BY DATE(c.created_at)
         ORDER BY date DESC`,
        [days]
      );

      return res.json({
        success: true,
        data: {
          overall: overallStats[0],
          byStage: stageStats,
          dailyTrend
        }
      });
    } catch (error) {
      console.error('Get sales statistics error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to get sales statistics',
        error: error.message
      });
    }
  }

  static async batchApproveCommissions(req, res) {
    const connection = await pool.getConnection();
    
    try {
      const { commission_ids, notes } = req.body;
      const salesId = req.user.id;

      if (!Array.isArray(commission_ids) || commission_ids.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'commission_ids must be a non-empty array'
        });
      }

      await connection.beginTransaction();

      const results = [];
      const errors = [];

      for (const commissionId of commission_ids) {
        try {
          // Check if commission exists and is in review
          const [commissions] = await connection.query(
            `SELECT c.id, c.stage_id, c.stage_status, c.transaction_id, cs.stage_number
             FROM commissions c
             JOIN commission_stages cs ON c.stage_id = cs.id
             WHERE c.id = ?`,
            [commissionId]
          );

          if (commissions.length === 0) {
            errors.push({ commission_id: commissionId, error: 'Commission not found' });
            continue;
          }

          const commission = commissions[0];

          if (commission.stage_status !== 'in_review' && commission.stage_status !== 'waiting') {
            errors.push({ commission_id: commissionId, error: 'Commission not in review status' });
            continue;
          }

          // For stage 2, check if DP is verified
          if (commission.stage_number === 2) {
            const [dpCheck] = await connection.query(
              `SELECT id FROM dp_verifications 
               WHERE transaction_id = ? AND status = 'verified'`,
              [commission.transaction_id]
            );

            if (dpCheck.length === 0) {
              errors.push({ commission_id: commissionId, error: 'DP not verified by Finance' });
              continue;
            }
          }

          // Update commission status
          await connection.query(
            `UPDATE commissions 
             SET stage_status = 'approved', 
                 commission_status = 'approved',
                 updated_at = NOW()
             WHERE id = ?`,
            [commissionId]
          );

          // Log the approval
              await connection.query(
                `INSERT INTO commission_logs (commission_id, old_stage_status, new_stage_status, changed_by, notes, created_at)
                 VALUES (?, ?, ?, ?, ?, NOW())`,
                [commissionId, 'in_review', 'approved', salesId, notes || 'Batch approved by Sales']
              );

          results.push({ commission_id: commissionId, status: 'approved' });
        } catch (err) {
          errors.push({ commission_id: commissionId, error: err.message });
        }
      }

      await connection.commit();

      return res.json({
        success: true,
        message: `Batch approval completed: ${results.length} approved, ${errors.length} failed`,
        data: {
          approved: results,
          failed: errors
        }
      });
    } catch (error) {
      await connection.rollback();
      console.error('Batch approve commissions error:', error);
      return res.status(500).json({
        success: false,
        message: 'Failed to batch approve commissions',
        error: error.message
      });
    } finally {
      connection.release();
    }
  }
}

class SalesPageController {
  static async reviewPage(req, res) {
    try {
      const salesId = req.user.id;

      // Get total pending reviews by stage
      const [pendingByStage] = await pool.query(
        `SELECT 
           cs.stage_number,
           COUNT(*) as count
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         WHERE c.stage_status = 'in_review'
         GROUP BY cs.stage_number`
      );

      const stageCounts = { 1: 0, 2: 0, 3: 0 };
      pendingByStage.forEach(s => { stageCounts[s.stage_number] = s.count; });
      const totalPending = Object.values(stageCounts).reduce((a, b) => a + b, 0);

      // Get today's statistics
      const [todayStats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN c.stage_status = 'approved' AND DATE(c.updated_at) = CURDATE() THEN 1 END) as today_approved,
           COUNT(CASE WHEN c.stage_status = 'rejected' AND DATE(c.updated_at) = CURDATE() THEN 1 END) as today_rejected,
           COUNT(CASE WHEN c.stage_status = 'in_review' AND DATE(c.updated_at) = CURDATE() THEN 1 END) as today_reviewed
         FROM commissions c
         WHERE c.updated_at >= CURDATE()`
      );

      // Get all pending commissions with detailed info
      const [commissions] = await pool.query(
        `SELECT 
           c.id as commission_id,
           c.amount,
           c.stage_status,
           c.created_at as commission_date,
           t.transaction_code,
           t.total_amount as transaction_amount,
           t.status as transaction_status,
           cs.stage_number,
           cs.name as stage_name,
           u.name as affiliate_name,
           u.email as affiliate_email,
           cust.name as customer_name,
           cust.phone as customer_phone,
           DATEDIFF(NOW(), c.created_at) as days_pending,
           CASE WHEN cs.stage_number = 2 THEN 
             (SELECT status FROM dp_verifications WHERE transaction_id = t.id LIMIT 1)
           ELSE NULL END as dp_verified
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         JOIN customers cust ON t.customer_id = cust.id
         WHERE c.stage_status = 'in_review'
         ORDER BY c.created_at ASC
         LIMIT 100`
      );

      return res.render('sales/review', {
        totalPending,
        stageCounts,
        todayApproved: todayStats[0].today_approved || 0,
        todayRejected: todayStats[0].today_rejected || 0,
        todayReviewed: todayStats[0].today_reviewed || 0,
        commissions
      });
    } catch (error) {
      console.error('Review page error:', error);
      return res.status(500).render('sales/review', {
        error: 'Gagal memuat data review',
        totalPending: 0,
        stageCounts: { 1: 0, 2: 0, 3: 0 },
        todayApproved: 0,
        todayRejected: 0,
        todayReviewed: 0,
        commissions: []
      });
    }
  }

  static async chatCustomerPage(req, res) {
    try {
      // Get Stage 1 commissions (Chat CS) needing review
      const [chatReviews] = await pool.query(
        `SELECT 
           c.id as commission_id,
           c.amount,
           c.created_at as commission_date,
           t.transaction_code,
           cs.stage_number,
           cs.name as stage_name,
           u.name as affiliate_name,
           u.email as affiliate_email,
           cust.name as customer_name,
           cust.phone as customer_phone,
           ch.message as chat_content,
           ch.created_at as chat_date,
           ch.is_order_intent,
           DATEDIFF(NOW(), c.created_at) as days_pending
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         JOIN customers cust ON t.customer_id = cust.id
         LEFT JOIN chat_histories ch ON t.id = ch.transaction_id
         WHERE c.stage_status = 'in_review' AND cs.stage_number = 1
         ORDER BY c.created_at ASC
         LIMIT 50`
      );

      return res.render('sales/chat_customer', {
        chatReviews,
        totalPending: chatReviews.length
      });
    } catch (error) {
      console.error('Chat customer page error:', error);
      return res.status(500).render('sales/chat_customer', {
        error: 'Gagal memuat data chat customer',
        chatReviews: [],
        totalPending: 0
      });
    }
  }

  static async komisiPage(req, res) {
    try {
      // Get all commission stages for filtering
      const [commissions] = await pool.query(
        `SELECT 
           c.id as commission_id,
           c.amount,
           c.stage_status,
           c.commission_status,
           c.created_at as commission_date,
           c.updated_at as updated_date,
           t.transaction_code,
           t.total_amount as transaction_amount,
           cs.stage_number,
           cs.name as stage_name,
           u.name as affiliate_name,
           cust.name as customer_name,
           DATEDIFF(NOW(), c.created_at) as days_pending,
           reviewer.name as reviewed_by_name
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         JOIN customers cust ON t.customer_id = cust.id
         LEFT JOIN users reviewer ON c.reviewed_by = reviewer.id
         WHERE c.stage_status IN ('in_review', 'approved', 'rejected')
         ORDER BY c.updated_at DESC
         LIMIT 100`
      );

      return res.render('sales/komisi', {
        commissions,
        totalCommissions: commissions.length
      });
    } catch (error) {
      console.error('Komisi page error:', error);
      return res.status(500).render('sales/komisi', {
        error: 'Gagal memuat data komisi',
        commissions: [],
        totalCommissions: 0
      });
    }
  }

  static async affiliatePage(req, res) {
    try {
      // Get affiliate performance data
      const [affiliates] = await pool.query(
        `SELECT 
           u.id,
           u.name,
           u.email,
           u.phone,
           u.status,
           COUNT(DISTINCT t.id) as total_transactions,
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as approved_stages,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as pending_reviews,
           COUNT(CASE WHEN c.stage_status = 'rejected' THEN 1 END) as rejected_stages,
           COALESCE(SUM(CASE WHEN c.stage_status = 'approved' THEN c.amount ELSE 0 END), 0) as total_commission,
           COALESCE(SUM(CASE WHEN c.commission_status = 'paid' THEN c.amount ELSE 0 END), 0) as paid_commission,
           COALESCE(SUM(CASE WHEN c.commission_status = 'ready_for_withdraw' THEN c.amount ELSE 0 END), 0) as ready_for_withdraw,
           MAX(c.created_at) as last_activity
         FROM users u
         LEFT JOIN transactions t ON u.id = t.affiliate_id
         LEFT JOIN commissions c ON t.id = c.transaction_id
         WHERE u.role_id = (SELECT id FROM roles WHERE name = 'affiliate' LIMIT 1)
         GROUP BY u.id, u.name, u.email, u.phone, u.status
         ORDER BY total_commission DESC`
      );

      return res.render('sales/affiliate', {
        affiliates,
        totalAffiliates: affiliates.length
      });
    } catch (error) {
      console.error('Affiliate page error:', error);
      return res.status(500).render('sales/affiliate', {
        error: 'Gagal memuat data affiliate',
        affiliates: [],
        totalAffiliates: 0
      });
    }
  }

  static async riwayatPage(req, res) {
    try {
      const salesId = req.user.id;

      // Get approval/rejection history by this sales
      const [history] = await pool.query(
        `SELECT 
           cl.id as log_id,
           cl.old_stage_status,
           cl.new_stage_status,
           cl.notes,
           cl.created_at as action_date,
           c.id as commission_id,
           c.amount,
           cs.stage_number,
           cs.name as stage_name,
           t.transaction_code,
           u.name as affiliate_name,
           cust.name as customer_name,
           actor.name as action_by_name
         FROM commission_logs cl
         JOIN commissions c ON cl.commission_id = c.id
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         JOIN customers cust ON t.customer_id = cust.id
         JOIN users actor ON cl.changed_by = actor.id
         WHERE cl.changed_by = ?
         ORDER BY cl.created_at DESC
         LIMIT 100`,
        [salesId]
      );

      // Statistics - count based on new_stage_status
      const [stats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN new_stage_status = 'approved' THEN 1 END) as total_approved,
           COUNT(CASE WHEN new_stage_status = 'rejected' THEN 1 END) as total_rejected,
           COUNT(*) as total_actions
         FROM commission_logs
         WHERE changed_by = ?`,
        [salesId]
      );

      return res.render('sales/riwayat', {
        history,
        totalActions: stats[0].total_actions || 0,
        totalApproved: stats[0].total_approved || 0,
        totalRejected: stats[0].total_rejected || 0
      });
    } catch (error) {
      console.error('Riwayat page error:', error);
      return res.status(500).render('sales/riwayat', {
        error: 'Gagal memuat riwayat',
        history: [],
        totalActions: 0,
        totalApproved: 0,
        totalRejected: 0
      });
    }
  }

  static async notifikasiPage(req, res) {
    try {
      const salesId = req.user.id;

      // Get pending approvals that need attention
      const [pendingAlerts] = await pool.query(
        `SELECT 
           c.id as commission_id,
           c.amount,
           c.created_at as commission_date,
           cs.stage_number,
           cs.name as stage_name,
           t.transaction_code,
           u.name as affiliate_name,
           cust.name as customer_name,
           DATEDIFF(NOW(), c.created_at) as days_pending,
           CASE 
             WHEN cs.stage_number = 2 AND (SELECT status FROM dp_verifications WHERE transaction_id = t.id LIMIT 1) != 'verified' THEN 'DP Belum Verified'
             WHEN DATEDIFF(NOW(), c.created_at) > 7 THEN 'Expired (Lebih dari 7 hari)'
             WHEN DATEDIFF(NOW(), c.created_at) > 5 THEN 'Urgent (Lebih dari 5 hari)'
             ELSE 'Normal'
           END as alert_type
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         JOIN customers cust ON t.customer_id = cust.id
         WHERE c.stage_status = 'in_review'
         ORDER BY 
           CASE 
             WHEN cs.stage_number = 2 AND (SELECT status FROM dp_verifications WHERE transaction_id = t.id LIMIT 1) != 'verified' THEN 1
             WHEN DATEDIFF(NOW(), c.created_at) > 7 THEN 2
             WHEN DATEDIFF(NOW(), c.created_at) > 5 THEN 3
             ELSE 4
           END,
           c.created_at ASC
         LIMIT 50`
      );

      return res.render('sales/notifikasi', {
        pendingAlerts,
        totalAlerts: pendingAlerts.length
      });
    } catch (error) {
      console.error('Notifikasi page error:', error);
      return res.status(500).render('sales/notifikasi', {
        error: 'Gagal memuat notifikasi',
        pendingAlerts: [],
        totalAlerts: 0
      });
    }
  }
}

module.exports = { SalesController, SalesPageController };
