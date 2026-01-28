const pool = require('../config/database');

class FinanceController {
  static async dpVerificationPage(req, res) {
    try {
      // Get statistics
      const [stats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
           COUNT(CASE WHEN status = 'verified' THEN 1 END) as verified,
           COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
           COALESCE(SUM(CASE WHEN status = 'pending' THEN dp_amount ELSE 0 END), 0) as pendingAmount
         FROM dp_verifications`
      );

      // Get all verifications with details
      const [verifications] = await pool.query(
        `SELECT 
           dv.id,
           dv.dp_amount,
           dv.dp_proof_url,
           dv.status,
           dv.rejection_reason,
           dv.notes,
           dv.created_at,
           dv.verified_at,
           t.transaction_code,
           t.total_amount as transaction_amount,
           c.name as customer_name,
           u.name as affiliate_name,
           DATEDIFF(NOW(), dv.created_at) as days_pending
         FROM dp_verifications dv
         JOIN transactions t ON dv.transaction_id = t.id
         JOIN customers c ON t.customer_id = c.id
         LEFT JOIN users u ON t.affiliate_id = u.id
         ORDER BY 
           CASE dv.status 
             WHEN 'pending' THEN 1 
             WHEN 'verified' THEN 2 
             WHEN 'rejected' THEN 3 
           END,
           dv.created_at DESC
         LIMIT 100`
      );

      res.render('finance/dp-verification', {
        stats: stats[0] || { pending: 0, verified: 0, rejected: 0, pendingAmount: 0 },
        verifications,
        activeMenu: 'dp'
      });
    } catch (error) {
      console.error('DP verification page error:', error);
      res.status(500).render('finance/dp-verification', {
        error: 'Gagal memuat data verifikasi',
        stats: { pending: 0, verified: 0, rejected: 0, pendingAmount: 0 },
        verifications: [],
        activeMenu: 'dp'
      });
    }
  }

  static async verifyDP(req, res) {
    try {
      const { id, status, rejection_reason, notes } = req.body;
      const financeId = req.user.id;

      // Get verification details
      const [verifications] = await pool.query(
        'SELECT * FROM dp_verifications WHERE id = ?',
        [id]
      );

      if (verifications.length === 0) {
        return res.status(404).json({ error: 'Verifikasi DP tidak ditemukan' });
      }

      const verification = verifications[0];

      // Update verification status
      await pool.query(
        `UPDATE dp_verifications 
         SET status = ?,
             rejection_reason = ?,
             notes = ?,
             verified_by = ?,
             verified_at = NOW(),
             updated_at = NOW()
         WHERE id = ?`,
        [
          status,
          status === 'rejected' ? rejection_reason : null,
          notes,
          financeId,
          id
        ]
      );

      // If rejected, update transaction status back to pending
      if (status === 'rejected') {
        await pool.query(
          `UPDATE transactions 
           SET status = 'pending',
               dp_paid_at = NULL,
               dp_proof_url = NULL,
               updated_at = NOW()
           WHERE id = ?`,
          [verification.transaction_id]
        );
      }

      // If verified, transaction can proceed to Sales approval for stage 2
      // Transaction status should be 'dp_paid'

      res.redirect('/finance/dp-verification?success=DP ' + (status === 'verified' ? 'verified' : 'rejected'));
    } catch (error) {
      console.error('Verify DP error:', error);
      res.status(500).redirect('/finance/dp-verification?error=Gagal memverifikasi DP');
    }
  }

  static async payoutBatchesPage(req, res) {
    try {
      // Get batch statistics
      const [stats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN status = 'draft' THEN 1 END) as draft,
           COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
           COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled
         FROM payout_batches`
      );

      // Get all batches
      const [batches] = await pool.query(
        `SELECT 
           pb.*,
           u.name as finance_name
         FROM payout_batches pb
         LEFT JOIN users u ON pb.finance_id = u.id
         ORDER BY pb.created_at DESC
         LIMIT 50`
      );

      // Get ready for withdrawal summary
      const [readySummary] = await pool.query(
        `SELECT 
           COUNT(*) as total_ready,
           COALESCE(SUM(amount), 0) as total_amount
         FROM commissions
         WHERE commission_status = 'ready_for_withdraw'`
      );

      res.render('finance/payout-batches', {
        stats: stats[0] || { draft: 0, processing: 0, completed: 0, cancelled: 0 },
        batches,
        readySummary: readySummary[0] || { total_ready: 0, total_amount: 0 },
        activeMenu: 'payout'
      });
    } catch (error) {
      console.error('Payout batches page error:', error);
      res.status(500).render('finance/payout-batches', {
        error: 'Gagal memuat data payout batches',
        stats: { draft: 0, processing: 0, completed: 0, cancelled: 0 },
        batches: [],
        readySummary: { total_ready: 0, total_amount: 0 },
        activeMenu: 'payout'
      });
    }
  }

  static async withdrawalsPage(req, res) {
    try {
      // Get withdrawal statistics
      const [stats] = await pool.query(
        `SELECT 
           COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
           COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing,
           COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed,
           COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected,
           COALESCE(SUM(CASE WHEN status = 'pending' THEN amount ELSE 0 END), 0) as pendingAmount,
           COALESCE(SUM(CASE WHEN status = 'processing' THEN amount ELSE 0 END), 0) as processingAmount,
           COALESCE(SUM(CASE WHEN status = 'completed' THEN amount ELSE 0 END), 0) as completedAmount
         FROM withdraw_requests`
      );

      // Get all withdrawals
      const [withdrawals] = await pool.query(
        `SELECT 
           wr.*,
           u.name as affiliate_name,
           u.email as affiliate_email,
           u.bank_name,
           u.bank_account,
           u.bank_account_name
         FROM withdraw_requests wr
         JOIN users u ON wr.affiliate_id = u.id
         ORDER BY wr.created_at DESC
         LIMIT 100`
      );

      res.render('finance/withdrawals', {
        stats: stats[0] || { 
          pending: 0, 
          processing: 0, 
          completed: 0, 
          rejected: 0,
          pendingAmount: 0,
          processingAmount: 0,
          completedAmount: 0
        },
        withdrawals,
        activeMenu: 'withdrawals'
      });
    } catch (error) {
      console.error('Withdrawals page error:', error);
      res.status(500).render('finance/withdrawals', {
        error: 'Gagal memuat data withdraw',
        stats: { 
          pending: 0, 
          processing: 0, 
          completed: 0, 
          rejected: 0,
          pendingAmount: 0, 
          processingAmount: 0, 
          completedAmount: 0
        },
        withdrawals: [],
        activeMenu: 'withdrawals'
      });
    }
  }

  static async createPayoutBatch(req, res) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const { batch_code, month, year } = req.body;
      const financeId = req.user.id;

      // Get all commissions ready for withdrawal
      const [commissions] = await connection.query(
        `SELECT 
           c.id as commission_id,
           c.affiliate_id,
           c.amount,
           u.id as user_id
         FROM commissions c
         JOIN users u ON c.affiliate_id = u.id
         WHERE c.commission_status = 'ready_for_withdraw'
         ORDER BY c.affiliate_id`
      );

      if (commissions.length === 0) {
        await connection.rollback();
        return res.status(400).json({
          success: false,
          error: 'Tidak ada komisi yang siap untuk di-withdraw'
        });
      }

      // Calculate total amount and unique affiliates
      const totalAmount = commissions.reduce((sum, c) => sum + Number(c.amount), 0);
      const uniqueAffiliates = new Set(commissions.map(c => c.affiliate_id)).size;

      // Create payout batch
      const [batchResult] = await connection.query(
        `INSERT INTO payout_batches 
         (batch_code, month, year, total_amount, total_affiliates, finance_id, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'draft', NOW())`,
        [batch_code, month, year, totalAmount, uniqueAffiliates, financeId]
      );

      const batchId = batchResult.insertId;

      // Create payout batch items for each commission
      for (const commission of commissions) {
        await connection.query(
          `INSERT INTO payout_batch_items 
           (payout_batch_id, commission_id, amount, created_at)
           VALUES (?, ?, ?, NOW())`,
          [batchId, commission.commission_id, commission.amount]
        );
      }

      await connection.commit();

      res.json({
        success: true,
        message: `Batch ${batch_code} berhasil dibuat dengan ${commissions.length} komisi dari ${uniqueAffiliates} affiliate. Total: Rp ${totalAmount.toLocaleString('id-ID')}`,
        batchId,
        batch_code
      });
    } catch (error) {
      await connection.rollback();
      console.error('Create payout batch error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Gagal membuat payout batch'
      });
    } finally {
      connection.release();
    }
  }

  static async processPayoutBatch(req, res) {
    try {
      const { id } = req.body;
      const financeId = req.user.id;

      // Check if batch exists and is in draft status
      const [batches] = await pool.query(
        'SELECT * FROM payout_batches WHERE id = ? AND status = ?',
        [id, 'draft']
      );

      if (batches.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Batch tidak ditemukan atau status tidak valid'
        });
      }

      // Update batch status to processing
      await pool.query(
        `UPDATE payout_batches 
         SET status = 'processing',
             processed_at = NOW(),
             updated_at = NOW()
         WHERE id = ?`,
        [id]
      );

      res.json({
        success: true,
        message: `Batch berhasil diproses dan siap untuk payout`
      });
    } catch (error) {
      console.error('Process payout batch error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Gagal memproses payout batch'
      });
    }
  }

  static async completePayoutBatch(req, res) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const { id } = req.body;

      // Check if batch exists and is in processing status
      const [batches] = await connection.query(
        'SELECT * FROM payout_batches WHERE id = ? AND status = ?',
        [id, 'processing']
      );

      if (batches.length === 0) {
        await connection.rollback();
        return res.status(404).json({
          success: false,
          error: 'Batch tidak ditemukan atau status tidak valid untuk diselesaikan'
        });
      }

      // Get all commission IDs in this batch
      const [batchItems] = await connection.query(
        'SELECT commission_id FROM payout_batch_items WHERE payout_batch_id = ?',
        [id]
      );

      // Update all commissions in batch to paid status
      for (const item of batchItems) {
        await connection.query(
          `UPDATE commissions 
           SET commission_status = 'paid',
               payout_date = CURDATE(),
               updated_at = NOW()
           WHERE id = ?`,
          [item.commission_id]
        );
      }

      // Update batch status to completed
      await connection.query(
        `UPDATE payout_batches 
         SET status = 'completed',
             completed_at = NOW(),
             updated_at = NOW()
         WHERE id = ?`,
        [id]
      );

      await connection.commit();

      res.json({
        success: true,
        message: `Batch berhasil diselesaikan. ${batchItems.length} komisi telah diupdate menjadi PAID.`
      });
    } catch (error) {
      await connection.rollback();
      console.error('Complete payout batch error:', error);
      res.status(500).json({
        success: false,
        error: error.message || 'Gagal menyelesaikan payout batch'
      });
    } finally {
      connection.release();
    }
  }

  static async processWithdrawal(req, res) {
    try {
      const { id, status, rejection_reason, notes } = req.body;
      const financeId = req.user.id;

      const [withdrawals] = await pool.query(
        'SELECT * FROM withdraw_requests WHERE id = ?',
        [id]
      );

      if (withdrawals.length === 0) {
        return res.status(404).json({ error: 'Withdraw request tidak ditemukan' });
      }

      const withdrawal = withdrawals[0];

      if (status === 'processing') {
        await pool.query(
          `UPDATE withdraw_requests 
           SET status = 'processing',
               finance_id = ?,
               processed_at = NOW(),
               notes = ?,
               updated_at = NOW()
           WHERE id = ?`,
          [financeId, notes, id]
        );
      } else if (status === 'completed') {
        await pool.query(
          `UPDATE withdraw_requests 
           SET status = 'completed',
               completed_at = NOW(),
               notes = ?,
               updated_at = NOW()
           WHERE id = ?`,
          [notes, id]
        );

        // Update commission statuses to paid
        await pool.query(
          `UPDATE commissions 
           SET commission_status = 'paid',
               payout_date = CURDATE(),
               updated_at = NOW()
           WHERE id IN (
             SELECT commission_id FROM withdraw_items WHERE withdraw_request_id = ?
           )`,
          [id]
        );
      } else if (status === 'rejected') {
        await pool.query(
          `UPDATE withdraw_requests 
           SET status = 'rejected',
               rejection_reason = ?,
               notes = ?,
               updated_at = NOW()
           WHERE id = ?`,
          [rejection_reason, notes, id]
        );

        // Return commission statuses to approved
        await pool.query(
          `UPDATE commissions 
           SET commission_status = 'approved',
               updated_at = NOW()
           WHERE id IN (
             SELECT commission_id FROM withdraw_items WHERE withdraw_request_id = ?
           )`,
          [id]
        );
      }

      res.redirect('/finance/withdrawals?success=Withdraw ' + status);
    } catch (error) {
      console.error('Process withdrawal error:', error);
      res.status(500).redirect('/finance/withdrawals?error=Gagal memproses withdraw');
    }
  }
}

module.exports = FinanceController;
