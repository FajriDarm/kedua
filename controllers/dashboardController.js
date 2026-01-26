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
}

module.exports = DashboardController;
