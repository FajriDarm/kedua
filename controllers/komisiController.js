const pool = require('../config/database');

class KomisiController {
  // GET /admin/komisi - Menampilkan halaman konfigurasi komisi
  static async komisiPage(req, res) {
    try {
      // Get all commission stages
      const [stages] = await pool.query(
        `SELECT cs.*, u.name as created_by_name
         FROM commission_stages cs
         LEFT JOIN users u ON cs.created_by = u.id
         ORDER BY cs.stage_number ASC`
      );

      // Get commission statistics
      const [stats] = await pool.query(
        `SELECT 
           cs.stage_number,
           cs.name,
           COUNT(c.id) as total_commissions,
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as approved,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as in_review,
           COUNT(CASE WHEN c.stage_status = 'waiting' THEN 1 END) as waiting,
           COALESCE(SUM(c.amount), 0) as total_amount
         FROM commission_stages cs
         LEFT JOIN commissions c ON cs.id = c.stage_id
         GROUP BY cs.id, cs.stage_number, cs.name
         ORDER BY cs.stage_number ASC`
      );

      // Get recent commission changes
      const [recentChanges] = await pool.query(
        `SELECT cl.*, c.stage_id, cs.name as stage_name, u.name as changed_by_name
         FROM commission_logs cl
         JOIN commissions c ON cl.commission_id = c.id
         JOIN commission_stages cs ON c.stage_id = cs.id
         JOIN users u ON cl.changed_by = u.id
         ORDER BY cl.created_at DESC
         LIMIT 20`
      );

      // Get total commissions by status
      const [overview] = await pool.query(
        `SELECT 
           COUNT(*) as total_commissions,
           COUNT(CASE WHEN commission_status = 'ready_for_withdraw' THEN 1 END) as ready_for_withdraw,
           COUNT(CASE WHEN commission_status = 'paid' THEN 1 END) as paid,
           COUNT(CASE WHEN commission_status = 'pending' THEN 1 END) as pending,
           COALESCE(SUM(amount), 0) as total_amount,
           COALESCE(SUM(CASE WHEN commission_status = 'ready_for_withdraw' THEN amount ELSE 0 END), 0) as ready_payout_amount
         FROM commissions`
      );

      return res.render('admin/admin_komisi', {
        stages,
        stats,
        recentChanges,
        overview: overview[0],
        currentRoute: 'komisi'
      });
    } catch (error) {
      console.error('Error loading komisi page:', error);
      return res.status(500).render('admin/admin_komisi', {
        error: 'Gagal memuat data konfigurasi komisi',
        stages: [],
        stats: [],
        recentChanges: [],
        overview: {}
      });
    }
  }

  // API: Get all commission stages
  static async getCommissionStages(req, res) {
    try {
      const [stages] = await pool.query(
        `SELECT cs.*, u.name as created_by_name
         FROM commission_stages cs
         LEFT JOIN users u ON cs.created_by = u.id
         ORDER BY cs.stage_number ASC`
      );

      res.json({
        success: true,
        stages
      });
    } catch (error) {
      console.error('Error fetching commission stages:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch commission stages'
      });
    }
  }

  // API: Get single commission stage
  static async getCommissionStage(req, res) {
    try {
      const { id } = req.params;

      const [stages] = await pool.query(
        `SELECT cs.*, u.name as created_by_name
         FROM commission_stages cs
         LEFT JOIN users u ON cs.created_by = u.id
         WHERE cs.id = ?`,
        [id]
      );

      if (stages.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Commission stage not found'
        });
      }

      res.json({
        success: true,
        stage: stages[0]
      });
    } catch (error) {
      console.error('Error fetching commission stage:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch commission stage'
      });
    }
  }

  // API: Create new commission stage
  static async createCommissionStage(req, res) {
    try {
      const { stage_number, name, description, commission_percentage, min_amount, max_amount } = req.body;
      const userId = req.user.id;

      // Validate required fields
      if (!stage_number || !name || !commission_percentage) {
        return res.status(400).json({
          success: false,
          error: 'Stage number, name, and commission percentage are required'
        });
      }

      // Validate stage number (1-3)
      if (!['1', '2', '3'].includes(stage_number.toString())) {
        return res.status(400).json({
          success: false,
          error: 'Stage number must be 1, 2, or 3'
        });
      }

      // Check if stage number already exists
      const [existing] = await pool.query(
        'SELECT id FROM commission_stages WHERE stage_number = ?',
        [stage_number]
      );

      if (existing.length > 0) {
        return res.status(400).json({
          success: false,
          error: 'Stage number already exists'
        });
      }

      // Insert commission stage
      const [result] = await pool.query(
        `INSERT INTO commission_stages 
         (stage_number, name, description, commission_percentage, min_amount, max_amount, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [stage_number, name, description || null, commission_percentage, min_amount || null, max_amount || null, userId]
      );

      res.status(201).json({
        success: true,
        message: 'Commission stage created successfully',
        stageId: result.insertId
      });
    } catch (error) {
      console.error('Error creating commission stage:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create commission stage'
      });
    }
  }

  // API: Update commission stage
  static async updateCommissionStage(req, res) {
    try {
      const { id } = req.params;
      const { name, description, commission_percentage, min_amount, max_amount, is_active } = req.body;

      // Check if stage exists
      const [existing] = await pool.query('SELECT id FROM commission_stages WHERE id = ?', [id]);
      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Commission stage not found'
        });
      }

      // Update commission stage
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

      res.json({
        success: true,
        message: 'Commission stage updated successfully'
      });
    } catch (error) {
      console.error('Error updating commission stage:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update commission stage'
      });
    }
  }

  // API: Delete commission stage
  static async deleteCommissionStage(req, res) {
    try {
      const { id } = req.params;

      // Check if stage exists
      const [existing] = await pool.query(
        'SELECT id, stage_number FROM commission_stages WHERE id = ?',
        [id]
      );

      if (existing.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Commission stage not found'
        });
      }

      // Check if there are commissions using this stage
      const [commissions] = await pool.query(
        'SELECT COUNT(*) as count FROM commissions WHERE stage_id = ?',
        [id]
      );

      if (commissions[0].count > 0) {
        return res.status(400).json({
          success: false,
          error: 'Cannot delete stage with existing commissions. Deactivate it instead.'
        });
      }

      // Delete commission stage
      await pool.query('DELETE FROM commission_stages WHERE id = ?', [id]);

      res.json({
        success: true,
        message: 'Commission stage deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting commission stage:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete commission stage'
      });
    }
  }

  // API: Toggle stage active status
  static async toggleStageStatus(req, res) {
    try {
      const { id } = req.params;

      const [result] = await pool.query(
        'UPDATE commission_stages SET is_active = NOT is_active WHERE id = ?',
        [id]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({
          success: false,
          error: 'Commission stage not found'
        });
      }

      res.json({
        success: true,
        message: 'Stage status toggled successfully'
      });
    } catch (error) {
      console.error('Error toggling stage status:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to toggle stage status'
      });
    }
  }

  // API: Get commission statistics
  static async getCommissionStats(req, res) {
    try {
      const [stats] = await pool.query(
        `SELECT 
           cs.stage_number,
           cs.name,
           COUNT(c.id) as total_commissions,
           COUNT(CASE WHEN c.stage_status = 'approved' THEN 1 END) as approved,
           COUNT(CASE WHEN c.stage_status = 'in_review' THEN 1 END) as in_review,
           COUNT(CASE WHEN c.stage_status = 'waiting' THEN 1 END) as waiting,
           COUNT(CASE WHEN c.stage_status = 'rejected' THEN 1 END) as rejected,
           COUNT(CASE WHEN c.stage_status = 'expired' THEN 1 END) as expired,
           COALESCE(SUM(c.amount), 0) as total_amount
         FROM commission_stages cs
         LEFT JOIN commissions c ON cs.id = c.stage_id
         GROUP BY cs.id, cs.stage_number, cs.name
         ORDER BY cs.stage_number ASC`
      );

      res.json({
        success: true,
        stats
      });
    } catch (error) {
      console.error('Error fetching commission stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch commission statistics'
      });
    }
  }

  // API: Get commission rules/settings
  static async getCommissionRules(req, res) {
    try {
      // Get global settings (you can create a settings table later)
      const rules = {
        review_deadline_days: 7,
        auto_expire: true,
        min_withdraw_amount: 100000,
        payout_day: 28,
        stages_allowed: 3
      };

      res.json({
        success: true,
        rules
      });
    } catch (error) {
      console.error('Error fetching commission rules:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch commission rules'
      });
    }
  }

  // API: Update commission rules
  static async updateCommissionRules(req, res) {
    try {
      const { review_deadline_days, auto_expire, min_withdraw_amount, payout_day } = req.body;

      // For now, we'll just return success
      // In production, you'd save these to a settings table
      const rules = {
        review_deadline_days: review_deadline_days || 7,
        auto_expire: auto_expire !== undefined ? auto_expire : true,
        min_withdraw_amount: min_withdraw_amount || 100000,
        payout_day: payout_day || 28
      };

      res.json({
        success: true,
        message: 'Commission rules updated successfully',
        rules
      });
    } catch (error) {
      console.error('Error updating commission rules:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update commission rules'
      });
    }
  }

  // API: Recalculate commissions (when stage percentage changes)
  static async recalculateCommissions(req, res) {
    try {
      const { stage_id } = req.params;

      // Get the stage
      const [stages] = await pool.query(
        'SELECT commission_percentage FROM commission_stages WHERE id = ?',
        [stage_id]
      );

      if (stages.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Commission stage not found'
        });
      }

      const percentage = stages[0].commission_percentage;

      // Get all transactions for this stage
      const [commissions] = await pool.query(
        `SELECT c.id, t.total_amount
         FROM commissions c
         JOIN transactions t ON c.transaction_id = t.id
         WHERE c.stage_id = ? AND c.stage_status IN ('waiting', 'in_review')`,
        [stage_id]
      );

      let updated = 0;
      for (const commission of commissions) {
        const newAmount = (commission.total_amount * percentage) / 100;
        
        await pool.query(
          'UPDATE commissions SET amount = ? WHERE id = ?',
          [newAmount, commission.id]
        );
        updated++;
      }

      res.json({
        success: true,
        message: `Recalculated ${updated} commissions`,
        updated
      });
    } catch (error) {
      console.error('Error recalculating commissions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to recalculate commissions'
      });
    }
  }
}

module.exports = KomisiController;
