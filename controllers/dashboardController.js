const pool = require('../config/database');

class DashboardController {
  static async affiliateDashboard(req, res) {
    try {
      const affiliateId = req.user.id;

      // Pending sums per stage (1,2,3)
      const [pendingRows] = await pool.query(
        `SELECT cs.stage_number, COALESCE(SUM(c.amount),0) as total
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         WHERE c.affiliate_id = ? AND c.stage_status IN ('waiting','in_review')
         GROUP BY cs.stage_number`,
        [affiliateId]
      );

      const pending = { 1: 0, 2: 0, 3: 0 };
      pendingRows.forEach(r => { pending[r.stage_number] = r.total; });

      // Approved / ready sums
      const [approvedRows] = await pool.query(
        `SELECT COALESCE(SUM(amount),0) as total_ready
         FROM commissions
         WHERE affiliate_id = ? AND commission_status IN ('ready_for_withdraw','approved')`,
        [affiliateId]
      );

      const totalReady = approvedRows.length ? approvedRows[0].total_ready : 0;

      // Detail per transaction (latest 10)
      const [details] = await pool.query(
        `SELECT t.id as transaction_id, t.transaction_code, t.total_amount,
                cs.stage_number, c.amount, c.stage_status, c.commission_status, c.created_at as commission_created
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         WHERE c.affiliate_id = ?
         ORDER BY c.created_at DESC
         LIMIT 20`,
        [affiliateId]
      );

      // Withdraw history
      const [withdraws] = await pool.query(
        `SELECT id, code, amount, status, created_at FROM withdraw_requests WHERE affiliate_id = ? ORDER BY created_at DESC LIMIT 10`,
        [affiliateId]
      );

      // Compose totals
      const totalPending = Number(pending[1] || 0) + Number(pending[2] || 0) + Number(pending[3] || 0);

      return res.render('dashboard/dashboard_affiliate', {
        pending,
        totalPending,
        totalReady,
        details,
        withdraws
      });
    } catch (error) {
      console.error('Dashboard affiliate error:', error);
      return res.status(500).render('dashboard/dashboard_affiliate', { error: 'Gagal memuat data dashboard' });
    }
  }

  static async superAdminDashboard(req, res) {
    try {
      // Total users by role
      const [usersByRole] = await pool.query(
        `SELECT r.name as role, r.display_name, COUNT(u.id) as total
         FROM roles r
         LEFT JOIN users u ON r.id = u.role_id
         GROUP BY r.id, r.name, r.display_name
         ORDER BY r.id`
      );

      const totalUsers = usersByRole.reduce((sum, role) => sum + (role.total || 0), 0);
      const activeAffiliates = usersByRole.find(r => r.role === 'affiliate')?.total || 0;
      const activeSales = usersByRole.find(r => r.role === 'sales')?.total || 0;

      // Total transactions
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

      // Commission stats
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

      // Pending payout amount
      const [payoutStats] = await pool.query(
        `SELECT 
           COALESCE(SUM(amount), 0) as pending_payout
         FROM withdraw_requests
         WHERE status = 'pending'`
      );

      // Recent transactions (last 10)
      const [recentTransactions] = await pool.query(
        `SELECT t.id, t.transaction_code, t.total_amount, t.status,
           c.name as customer_name,
           a.name as affiliate_name,
           t.created_at
         FROM transactions t
         JOIN customers c ON t.customer_id = c.id
         LEFT JOIN users a ON t.affiliate_id = a.id
         ORDER BY t.created_at DESC
         LIMIT 10`
      );

      // Commissions pending review (by Sales)
      const [pendingReviews] = await pool.query(
        `SELECT 
           c.id,
           t.transaction_code,
           u.name as affiliate_name,
           cs.stage_number,
           cs.name as stage_name,
           c.amount,
           c.created_at
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         WHERE c.stage_status = 'in_review'
         ORDER BY c.created_at ASC
         LIMIT 10`
      );

      // System alerts
      const alerts = [];
      
      // Check expired review deadlines (stage 1 older than 7 days)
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
          message: `${expiredReviews[0].count} komisi tahap 1 belum direview (lebih dari 7 hari)`
        });
      }

      // Check ready for payout
      if (commissionStats[0].ready_for_withdraw > 0) {
        alerts.push({
          type: 'info',
          message: `${commissionStats[0].ready_for_withdraw} komisi siap untuk payout (Rp ${Number(commissionStats[0].total_ready_for_payout).toLocaleString('id-ID')})`
        });
      }

      // Dashboard data
      const dashboardData = {
        users: {
          total: totalUsers,
          byRole: usersByRole,
          activeAffiliates,
          activeSales
        },
        transactions: {
          total: transactionStats[0].total_transactions,
          completed: transactionStats[0].completed,
          pending: transactionStats[0].pending,
          dpPaid: transactionStats[0].dp_paid,
          shipped: transactionStats[0].shipped,
          totalRevenue: Number(transactionStats[0].total_revenue)
        },
        commissions: {
          total: commissionStats[0].total_commissions,
          readyForWithdraw: commissionStats[0].ready_for_withdraw,
          paid: commissionStats[0].paid,
          inReview: commissionStats[0].in_review,
          totalReadyForPayout: Number(commissionStats[0].total_ready_for_payout),
          totalAmount: Number(commissionStats[0].total_commission_amount)
        },
        payouts: {
          pendingAmount: Number(payoutStats[0].pending_payout)
        },
        recentTransactions,
        pendingReviews,
        alerts,
        stats: {
          totalRevenue: Number(transactionStats[0].total_revenue),
          totalCommission: Number(commissionStats[0].total_commission_amount),
          pendingPayout: Number(payoutStats[0].pending_payout),
          conversionRate: transactionStats[0].total_transactions > 0 
            ? ((transactionStats[0].completed / transactionStats[0].total_transactions) * 100).toFixed(1)
            : 0
        }
      };

      return res.render('dashboard/dashboard_superadmin', dashboardData);
    } catch (error) {
      console.error('Dashboard superadmin error:', error);
      return res.status(500).render('dashboard/dashboard_superadmin', { 
        error: 'Gagal memuat data dashboard',
        users: { total: 0, byRole: [] },
        transactions: { total: 0 },
        commissions: { total: 0 },
        alerts: []
      });
    }
  }
}

module.exports = DashboardController;
