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

  static async salesDashboard(req, res) {
    try {
      // Get pending approvals count for each stage
      const [pendingApprovals] = await pool.query(
        `SELECT 
           cs.stage_number,
           cs.name as stage_name,
           COUNT(*) as pending_count,
           COALESCE(SUM(c.amount), 0) as total_amount
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         WHERE c.stage_status = 'in_review'
         GROUP BY cs.stage_number, cs.name
         ORDER BY cs.stage_number`
      );

      // Get total pending reviews
      const totalPendingReviews = pendingApprovals.reduce((sum, stage) => sum + (stage.pending_count || 0), 0);

      // Get recent transactions needing review (last 20)
      const [pendingReviews] = await pool.query(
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
           DATEDIFF(NOW(), c.created_at) as days_pending
         FROM commissions c
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN transactions t ON c.transaction_id = t.id
         JOIN users u ON c.affiliate_id = u.id
         JOIN customers cust ON t.customer_id = cust.id
         WHERE c.stage_status = 'in_review'
         ORDER BY c.created_at ASC
         LIMIT 20`
      );

      // Get affiliate performance (top 10)
      const [topAffiliates] = await pool.query(
        `SELECT 
           u.id,
           u.name,
           u.email,
           COUNT(DISTINCT t.id) as total_transactions,
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as approved_stages,
           COALESCE(SUM(CASE WHEN c.stage_status = 'approved' THEN c.amount ELSE 0 END), 0) as total_commission,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as pending_reviews
         FROM users u
         LEFT JOIN transactions t ON u.id = t.affiliate_id
         LEFT JOIN commissions c ON t.id = c.transaction_id
         WHERE u.role_id = (SELECT id FROM roles WHERE name = 'affiliate' LIMIT 1)
         GROUP BY u.id, u.name, u.email
         HAVING total_transactions > 0
         ORDER BY total_commission DESC
         LIMIT 10`
      );

      // Get expired reviews (stage 1 more than 7 days waiting)
      const [expiredReviews] = await pool.query(
        `SELECT 
           COUNT(*) as total_expired
         FROM commissions c
         WHERE c.stage_status = 'waiting'
         AND c.stage_id = (SELECT id FROM commission_stages WHERE stage_number = 1 LIMIT 1)
         AND c.created_at < DATE_SUB(NOW(), INTERVAL 7 DAY)`
      );

      // Get monthly statistics
      const [monthlyStats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as total_approved,
           COUNT(CASE WHEN c.stage_status = 'rejected' THEN 1 END) as total_rejected,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as total_reviewing,
           COALESCE(SUM(CASE WHEN c.stage_status = 'approved' THEN c.amount ELSE 0 END), 0) as approved_amount,
           COALESCE(SUM(CASE WHEN c.stage_status = 'rejected' THEN c.amount ELSE 0 END), 0) as rejected_amount
         FROM commissions c
         WHERE c.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)`
      );

      // Get sales activity stats
      const [activityStats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as today_approved,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as today_reviewing
         FROM commissions c
         WHERE DATE(c.created_at) = CURDATE()`
      );

      // Alerts
      const alerts = [];
      if (expiredReviews[0].total_expired > 0) {
        alerts.push({
          type: 'warning',
          message: `${expiredReviews[0].total_expired} komisi tahap 1 expired (lebih dari 7 hari)`
        });
      }
      if (pendingApprovals.length > 0) {
        alerts.push({
          type: 'info',
          message: `${totalPendingReviews} approval pending menunggu review`
        });
      }

      // Dashboard data
      const dashboardData = {
        stats: {
          totalPendingReviews,
          todayApproved: activityStats[0].today_approved || 0,
          todayReviewing: activityStats[0].today_reviewing || 0,
          monthlyApproved: monthlyStats[0].total_approved || 0,
          monthlyRejected: monthlyStats[0].total_rejected || 0,
          approvedAmount: Number(monthlyStats[0].approved_amount || 0),
          rejectedAmount: Number(monthlyStats[0].rejected_amount || 0)
        },
        pendingApprovals,
        pendingReviews,
        topAffiliates,
        alerts
      };

      return res.render('dashboard/dashboard_sales', dashboardData);
    } catch (error) {
      console.error('Dashboard sales error:', error);
      return res.status(500).render('dashboard/dashboard_sales', { 
        error: 'Gagal memuat data dashboard',
        stats: { totalPendingReviews: 0 },
        pendingApprovals: [],
        pendingReviews: [],
        topAffiliates: [],
        alerts: []
      });
    }
  }

  static async financeDashboard(req, res) {
    try {
      // DP Verification statistics
      const [dpStats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_verification,
           COUNT(CASE WHEN status = 'verified' THEN 1 END) as verified,
           COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
           COALESCE(SUM(CASE WHEN status = 'pending' THEN dp_amount ELSE 0 END), 0) as pending_dp_amount,
           COALESCE(SUM(CASE WHEN status = 'verified' THEN dp_amount ELSE 0 END), 0) as verified_dp_amount
         FROM dp_verifications`
      );

      // Commission payout statistics
      const [payoutStats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN commission_status = 'ready_for_withdraw' THEN 1 END) as ready_for_withdraw,
           COUNT(CASE WHEN commission_status = 'paid' THEN 1 END) as paid,
           COUNT(CASE WHEN commission_status = 'approved' THEN 1 END) as approved,
           COALESCE(SUM(CASE WHEN commission_status = 'ready_for_withdraw' THEN amount ELSE 0 END), 0) as total_ready_for_payout,
           COALESCE(SUM(CASE WHEN commission_status = 'paid' THEN amount ELSE 0 END), 0) as total_paid
         FROM commissions`
      );

      // Withdraw requests statistics
      const [withdrawStats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_withdrawals,
           COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
           COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_withdrawals,
           COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pending_withdraw_amount,
           COALESCE(SUM(CASE WHEN status = 'processing' THEN amount ELSE 0 END), 0) as processing_withdraw_amount,
           COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) as total_withdrawn
         FROM withdraw_requests`
      );

      // Pending DP verifications (last 20)
      const [pendingDpVerifications] = await pool.query(
        `SELECT 
           dv.id,
           dv.dp_amount,
           dv.dp_proof_url,
           dv.status,
           dv.created_at,
           t.transaction_code,
           t.total_amount as transaction_amount,
           c.name as customer_name,
           u.name as affiliate_name,
           DATEDIFF(NOW(), dv.created_at) as days_pending
         FROM dp_verifications dv
         JOIN transactions t ON dv.transaction_id = t.id
         JOIN customers c ON t.customer_id = c.id
         LEFT JOIN users u ON t.affiliate_id = u.id
         WHERE dv.status = 'pending'
         ORDER BY dv.created_at ASC
         LIMIT 20`
      );

      // Payout batch statistics
      const [batchStats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft_batches,
           COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_batches,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_batches,
           COALESCE(SUM(CASE WHEN status = 'processing' THEN total_amount ELSE 0 END), 0) as processing_batch_amount,
           COALESCE(SUM(CASE WHEN status = 'completed' THEN total_amount ELSE 0 END), 0) as completed_batch_amount
         FROM payout_batches`
      );

      // Recent payout batches (last 10)
      const [recentBatches] = await pool.query(
        `SELECT 
           id,
           batch_code,
           month,
           year,
           total_amount,
           total_affiliates,
           status,
           created_at,
           completed_at
         FROM payout_batches
         ORDER BY created_at DESC
         LIMIT 10`
      );

      // Recent withdrawals (last 10)
      const [recentWithdrawals] = await pool.query(
        `SELECT 
           wr.id,
           wr.code,
           wr.amount,
           wr.status,
           wr.payment_method,
           wr.created_at,
           wr.completed_at,
           u.name as affiliate_name,
           u.email as affiliate_email,
           u.bank_name,
           u.bank_account
         FROM withdraw_requests wr
         JOIN users u ON wr.affiliate_id = u.id
         ORDER BY wr.created_at DESC
         LIMIT 10`
      );

      // Monthly commission summary
      const [monthlyCommission] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN commission_status = 'paid' THEN 1 END) as paid_this_month,
           COALESCE(SUM(CASE WHEN commission_status = 'paid' THEN amount ELSE 0 END), 0) as paid_amount_this_month,
           COUNT(CASE WHEN commission_status = 'ready_for_withdraw' THEN 1 END) as ready_this_month,
           COALESCE(SUM(CASE WHEN commission_status = 'ready_for_withdraw' THEN amount ELSE 0 END), 0) as ready_amount_this_month
         FROM commissions
         WHERE MONTH(updated_at) = MONTH(CURRENT_DATE)
         AND YEAR(updated_at) = YEAR(CURRENT_DATE)`
      );

      // Alerts
      const alerts = [];
      if (dpStats[0].pending_verification > 0) {
        alerts.push({
          type: 'warning',
          message: `${dpStats[0].pending_verification} verifikasi DP pending menunggu review (Total: Rp ${Number(dpStats[0].pending_dp_amount).toLocaleString('id-ID')})`
        });
      }
      if (withdrawStats[0].pending_withdrawals > 0) {
        alerts.push({
          type: 'info',
          message: `${withdrawStats[0].pending_withdrawals} permintaan withdraw pending (Total: Rp ${Number(withdrawStats[0].pending_withdraw_amount).toLocaleString('id-ID')})`
        });
      }
      if (payoutStats[0].ready_for_withdraw > 0) {
        alerts.push({
          type: 'success',
          message: `${payoutStats[0].ready_for_withdraw} komisi siap untuk payout (Total: Rp ${Number(payoutStats[0].total_ready_for_payout).toLocaleString('id-ID')})`
        });
      }

      // Dashboard data
      const dashboardData = {
        stats: {
          pendingDpVerification: dpStats[0].pending_verification || 0,
          pendingDpAmount: Number(dpStats[0].pending_dp_amount || 0),
          verifiedDpAmount: Number(dpStats[0].verified_dp_amount || 0),
          readyForWithdraw: payoutStats[0].ready_for_withdraw || 0,
          totalReadyForPayout: Number(payoutStats[0].total_ready_for_payout || 0),
          totalPaid: Number(payoutStats[0].total_paid || 0),
          pendingWithdrawals: withdrawStats[0].pending_withdrawals || 0,
          pendingWithdrawAmount: Number(withdrawStats[0].pending_withdraw_amount || 0),
          totalWithdrawn: Number(withdrawStats[0].total_withdrawn || 0),
          paidThisMonth: Number(monthlyCommission[0].paid_amount_this_month || 0),
          readyThisMonth: Number(monthlyCommission[0].ready_amount_this_month || 0)
        },
        pendingDpVerifications,
        recentBatches,
        recentWithdrawals,
        alerts
      };

      return res.render('dashboard/dashboard_finance', { ...dashboardData, activeMenu: 'dashboard' });
    } catch (error) {
      console.error('Dashboard finance error:', error);
      return res.status(500).render('dashboard/dashboard_finance', { 
        error: 'Gagal memuat data dashboard',
        stats: {
          pendingDpVerification: 0,
          readyForWithdraw: 0,
          pendingWithdrawals: 0
        },
        pendingDpVerifications: [],
        recentBatches: [],
        recentWithdrawals: [],
        alerts,
        activeMenu: 'dashboard'
      });
    }
  }
}

module.exports = DashboardController;
