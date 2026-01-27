const pool = require('../config/database');

class ApprovalController {
  // GET /admin/approval-batch - Halaman approval batch payout
  static async approvalBatchPage(req, res) {
    try {
      // Get payout batches summary
      const [batches] = await pool.query(
        `SELECT pb.id, pb.batch_code, pb.month, pb.year, pb.total_amount, 
           pb.total_affiliates, pb.status, pb.created_at, pb.completed_at,
           u.name as finance_name
         FROM payout_batches pb
         LEFT JOIN users u ON pb.finance_id = u.id
         ORDER BY pb.created_at DESC
         LIMIT 20`
      );

      // Get ready for withdraw commissions - grouped by affiliate with SUM
      const [readyCommissions] = await pool.query(
        `SELECT u.id as affiliate_id, u.name as affiliate_name, u.email as affiliate_email,
           u.bank_name, u.bank_account, u.bank_account_name,
           COUNT(c.id) as total_stages,
           COALESCE(SUM(c.amount), 0) as total_amount
         FROM users u
         JOIN commissions c ON u.id = c.affiliate_id
         WHERE c.commission_status = 'ready_for_withdraw'
         GROUP BY u.id, u.name, u.email, u.bank_name, u.bank_account, u.bank_account_name
         ORDER BY u.name ASC`
      );

      // Calculate total ready for payout
      const [totalReady] = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) as total_amount, 
           COUNT(DISTINCT affiliate_id) as total_affiliates
         FROM commissions
         WHERE commission_status = 'ready_for_withdraw'`
      );

      // Get pending withdraw requests
      const [pendingRequests] = await pool.query(
        `SELECT wr.id, wr.code, wr.amount, wr.status, wr.created_at,
           u.name as affiliate_name, u.email
         FROM withdraw_requests wr
         JOIN users u ON wr.affiliate_id = u.id
         WHERE wr.status IN ('pending', 'processing')
         ORDER BY wr.created_at DESC`
      );

      // Get statistics
      const [stats] = await pool.query(
        `SELECT 
           COUNT(*) as total_batches,
           COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft,
           COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
           COALESCE(SUM(total_amount), 0) as total_payout_amount
         FROM payout_batches`
      );

      return res.render('admin/admin_approval_batch', {
        batches,
        readyCommissions,
        totalReady: totalReady[0],
        pendingRequests,
        stats: stats[0],
        currentRoute: 'approval-batch'
      });
    } catch (error) {
      console.error('Error loading approval batch page:', error);
      return res.status(500).render('admin/admin_approval_batch', {
        error: 'Gagal memuat data approval batch',
        batches: [],
        readyCommissions: [],
        totalReady: { total_amount: 0, total_affiliates: 0 },
        pendingRequests: [],
        stats: {}
      });
    }
  }

  // API: Create payout batch
  static async createPayoutBatch(req, res) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const { month, year, finance_id } = req.body;
      const adminId = req.user.id;

      // Validate month and year
      if (!month || !year || !finance_id) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          error: 'Month, year, and finance_id are required'
        });
      }

      // Check if batch already exists for this month/year
      const [existing] = await conn.query(
        'SELECT id FROM payout_batches WHERE month = ? AND year = ?',
        [month, year]
      );

      if (existing.length > 0) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          error: 'Batch for this month/year already exists'
        });
      }

      // Get all ready for withdraw commissions
      const [commissions] = await conn.query(
        `SELECT affiliate_id, SUM(amount) as total_amount
         FROM commissions
         WHERE commission_status = 'ready_for_withdraw'
         GROUP BY affiliate_id`
      );

      if (commissions.length === 0) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          error: 'No commissions ready for withdraw'
        });
      }

      const totalAmount = commissions.reduce((sum, c) => sum + Number(c.total_amount), 0);
      const totalAffiliates = commissions.length;

      // Generate batch code
      const batchCode = `PAYOUT-${year}-${month.toString().padStart(2, '0')}-${Date.now().toString().slice(-4)}`;

      // Create payout batch
      const [batchResult] = await conn.query(
        `INSERT INTO payout_batches 
         (batch_code, month, year, total_amount, total_affiliates, status, finance_id)
         VALUES (?, ?, ?, ?, ?, 'draft', ?)`,
        [batchCode, month, year, totalAmount, totalAffiliates, finance_id]
      );

      const batchId = batchResult.insertId;

      // Create withdraw requests for each affiliate
      for (const commission of commissions) {
        const wrCode = `WR-${batchCode}-${commission.affiliate_id}`;
        
        await conn.query(
          `INSERT INTO withdraw_requests 
           (code, affiliate_id, amount, status, payment_method)
           VALUES (?, ?, ?, 'processing', 'bank_transfer')`,
          [wrCode, commission.affiliate_id, commission.total_amount]
        );

        // Update commission status
        await conn.query(
          `UPDATE commissions 
           SET commission_status = 'approved'
           WHERE affiliate_id = ? AND commission_status = 'ready_for_withdraw'`,
          [commission.affiliate_id]
        );
      }

      await conn.commit();

      res.status(201).json({
        success: true,
        message: 'Payout batch created successfully',
        batchId,
        batchCode,
        totalAffiliates,
        totalAmount
      });
    } catch (error) {
      await conn.rollback();
      console.error('Error creating payout batch:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create payout batch'
      });
    } finally {
      conn.release();
    }
  }

  // API: Approve payout batch (Super Admin)
  static async approvePayoutBatch(req, res) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const { id } = req.params;
      const adminId = req.user.id;

      // Get batch details
      const [batches] = await conn.query(
        'SELECT * FROM payout_batches WHERE id = ?',
        [id]
      );

      if (batches.length === 0) {
        await conn.rollback();
        return res.status(404).json({
          success: false,
          error: 'Payout batch not found'
        });
      }

      const batch = batches[0];

      if (batch.status !== 'processing') {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          error: 'Batch must be in processing status to approve'
        });
      }

      // Update batch status to completed
      await conn.query(
        `UPDATE payout_batches 
         SET status = 'completed', completed_at = NOW()
         WHERE id = ?`,
        [id]
      );

      // Update withdraw requests to completed
      await conn.query(
        `UPDATE withdraw_requests
         SET status = 'completed'
         WHERE id IN (
           SELECT withdraw_request_id FROM payout_batch_items WHERE payout_batch_id = ?
         )`,
        [id]
      );

      // Update commission status to paid and set payout date
      await conn.query(
        `UPDATE commissions
         SET commission_status = 'paid', payout_date = CURDATE()
         WHERE id IN (
           SELECT commission_id FROM withdraw_items WHERE withdraw_request_id IN (
             SELECT withdraw_request_id FROM payout_batch_items WHERE payout_batch_id = ?
           )
         )`,
        [id]
      );

      await conn.commit();

      res.json({
        success: true,
        message: 'Payout batch approved successfully',
        batchCode: batch.batch_code
      });
    } catch (error) {
      await conn.rollback();
      console.error('Error approving payout batch:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to approve payout batch'
      });
    } finally {
      conn.release();
    }
  }

  // API: Get batch details
  static async getBatchDetails(req, res) {
    try {
      const { id } = req.params;

      const [batches] = await pool.query(
        `SELECT pb.*, u.name as finance_name
         FROM payout_batches pb
         LEFT JOIN users u ON pb.finance_id = u.id
         WHERE pb.id = ?`,
        [id]
      );

      if (batches.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Payout batch not found'
        });
      }

      // Get batch items
      const [items] = await pool.query(
        `SELECT pbi.*, wr.code as withdraw_code, wr.amount,
           u.name as affiliate_name, u.email as affiliate_email,
           u.bank_name, u.bank_account, u.bank_account_name
         FROM payout_batch_items pbi
         JOIN withdraw_requests wr ON pbi.withdraw_request_id = wr.id
         JOIN users u ON wr.affiliate_id = u.id
         WHERE pbi.payout_batch_id = ?`
      );

      res.json({
        success: true,
        batch: batches[0],
        items
      });
    } catch (error) {
      console.error('Error fetching batch details:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch batch details'
      });
    }
  }

  // API: Process batch (draft -> processing)
  static async processBatch(req, res) {
    try {
      const { id } = req.params;

      const [result] = await pool.query(
        `UPDATE payout_batches
         SET status = 'processing'
         WHERE id = ? AND status = 'draft'`,
        [id]
      );

      if (result.affectedRows === 0) {
        return res.status(400).json({
          success: false,
          error: 'Batch not found or not in draft status'
        });
      }

      res.json({
        success: true,
        message: 'Batch processed successfully'
      });
    } catch (error) {
      console.error('Error processing batch:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to process batch'
      });
    }
  }

  // API: Cancel batch
  static async cancelBatch(req, res) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const { id } = req.params;

      // Get batch status
      const [batches] = await conn.query(
        'SELECT status FROM payout_batches WHERE id = ?',
        [id]
      );

      if (batches.length === 0) {
        await conn.rollback();
        return res.status(404).json({
          success: false,
          error: 'Payout batch not found'
        });
      }

      const batch = batches[0];

      if (batch.status === 'completed') {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          error: 'Cannot cancel completed batch'
        });
      }

      // Update batch status
      await conn.query(
        'UPDATE payout_batches SET status = ? WHERE id = ?',
        ['cancelled', id]
      );

      // Update withdraw requests back to pending
      await conn.query(
        `UPDATE withdraw_requests
         SET status = 'pending'
         WHERE id IN (
           SELECT withdraw_request_id FROM payout_batch_items WHERE payout_batch_id = ?
         )`,
        [id]
      );

      await conn.commit();

      res.json({
        success: true,
        message: 'Batch cancelled successfully'
      });
    } catch (error) {
      await conn.rollback();
      console.error('Error cancelling batch:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to cancel batch'
      });
    } finally {
      conn.release();
    }
  }
}

module.exports = ApprovalController;
