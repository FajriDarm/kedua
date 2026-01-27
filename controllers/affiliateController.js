// Use native Date helpers instead of moment to avoid extra dependency
function pad(n) {
  return n < 10 ? "0" + n : String(n);
}
function formatDate(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function formatDateNoTime(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function endOfMonth() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() + 1, 0);
}

const pool = require("../config/database");

module.exports = {
  dashboard: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;

      // Total lifetime commission
      const [totalRow] = await pool.query(
        "SELECT COALESCE(SUM(amount),0) AS total FROM commissions WHERE affiliate_id = ?",
        [affiliateId],
      );

      // Pending commissions (not yet ready_for_withdraw or paid)
      const [pendingRow] = await pool.query(
        "SELECT COALESCE(SUM(amount),0) AS pending FROM commissions WHERE affiliate_id = ? AND commission_status = 'pending'",
        [affiliateId],
      );

      // Ready for withdraw
      const [readyRow] = await pool.query(
        "SELECT COALESCE(SUM(amount),0) AS ready FROM commissions WHERE affiliate_id = ? AND commission_status = 'ready_for_withdraw'",
        [affiliateId],
      );

      // Locked (payout_date in future)
      const [lockedRow] = await pool.query(
        "SELECT COALESCE(SUM(amount),0) AS locked FROM commissions WHERE affiliate_id = ? AND payout_date IS NOT NULL AND payout_date > CURDATE()",
        [affiliateId],
      );

      // Stage summary
      const [stages] = await pool.query(
        `SELECT cs.name, COUNT(c.id) AS count,
          CONCAT(ROUND(100 * COUNT(c.id) / NULLIF((SELECT COUNT(*) FROM commissions WHERE affiliate_id = ?),0),1),'%') as percentage
         FROM commission_stages cs
         LEFT JOIN commissions c ON c.stage_id = cs.id AND c.affiliate_id = ?
         GROUP BY cs.id, cs.name
         ORDER BY cs.stage_number`,
        [affiliateId, affiliateId],
      );

      res.render("affiliate/dashboard", {
        totalCommission: totalRow[0].total || "0.00",
        pendingCommission: pendingRow[0].pending || "0.00",
        readyForWithdraw: readyRow[0].ready || "0.00",
        lockedCommission: lockedRow[0].locked || "0.00",
        stageSummary: stages || [],
        name: req.user && req.user.name,
      });
    } catch (err) {
      console.error("Affiliate dashboard error:", err);
      // Fallback to mock data to keep UI working
      return res.render("affiliate/dashboard", {
        totalCommission: "0.00",
        pendingCommission: "0.00",
        readyForWithdraw: "0.00",
        lockedCommission: "0.00",
        stageSummary: [],
        name: req.user && req.user.name,
      });
    }
  },

  transactions: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;

      const [txRows] = await pool.query(
        `SELECT t.id, t.transaction_code, c.name AS customer_name, p.name AS product_name, t.status, t.updated_at
          FROM transactions t
          JOIN customers c ON c.id = t.customer_id
          JOIN products p ON p.id = t.product_id
          WHERE t.affiliate_id = ?
          ORDER BY t.created_at DESC
          LIMIT 200`,
        [affiliateId],
      );

      const txIds = txRows.map((r) => r.id);
      let commissionsMap = {};
      if (txIds.length) {
        const [commRows] = await pool.query(
          `SELECT transaction_id, stage_id, amount, stage_status, commission_status, id FROM commissions WHERE affiliate_id = ? AND transaction_id IN (${txIds.map(() => "?").join(",")})`,
          [affiliateId, ...txIds],
        );
        commRows.forEach((c) => {
          commissionsMap[c.transaction_id] =
            commissionsMap[c.transaction_id] || [];
          commissionsMap[c.transaction_id].push(c);
        });
      }

      // Attach commissions to transactions for display
      const transactions = txRows.map((t) => ({
        ...t,
        commissions: commissionsMap[t.id] || [],
        commission_overall_status: (commissionsMap[t.id] || []).length
          ? commissionsMap[t.id][0].commission_status
          : "n/a",
        updated_at: t.updated_at ? formatDate(new Date(t.updated_at)) : null,
      }));

      res.render("affiliate/transactions", {
        transactions,
        name: req.user && req.user.name,
      });
    } catch (err) {
      console.error("Affiliate transactions error:", err);
      return res.render("affiliate/transactions", {
        transactions: [],
        name: req.user && req.user.name,
      });
    }
  },

  commissionsPending: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      // Some installs may not have `review_deadline` column — avoid referencing it
      const [rows] = await pool.query(
        `SELECT cs.name as stage_name, COUNT(c.id) as count, COALESCE(SUM(c.amount),0) as total_amount
         FROM commission_stages cs
         LEFT JOIN commissions c ON c.stage_id = cs.id AND c.affiliate_id = ? AND (c.stage_status IN ('waiting','in_review') OR c.commission_status = 'pending')
         GROUP BY cs.id, cs.name
         ORDER BY cs.stage_number`,
        [affiliateId],
      );

      const pendingByStage = rows.map((r) => ({
        stage_name: r.stage_name,
        count: r.count || 0,
        total_amount: r.total_amount || "0.00",
        deadlines: [], // review_deadline not present in some schemas
      }));

      res.render("affiliate/commissions_pending", {
        pendingByStage,
        name: req.user && req.user.name,
      });
    } catch (err) {
      console.error("Affiliate commissionsPending error:", err);
      return res.render("affiliate/commissions_pending", {
        pendingByStage: [],
        name: req.user && req.user.name,
      });
    }
  },

  commissionsApproved: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const [rows] = await pool.query(
        `SELECT c.id, t.transaction_code, cs.name as stage_name, c.amount, c.commission_status
         FROM commissions c
         JOIN transactions t ON t.id = c.transaction_id
         JOIN commission_stages cs ON cs.id = c.stage_id
         WHERE c.affiliate_id = ? AND c.commission_status IN ('approved','ready_for_withdraw')
         ORDER BY c.created_at DESC
         LIMIT 500`,
        [affiliateId],
      );

      res.render("affiliate/commissions_approved", {
        approvedCommissions: rows,
        name: req.user && req.user.name,
      });
    } catch (err) {
      console.error("Affiliate commissionsApproved error:", err);
      return res.render("affiliate/commissions_approved", {
        approvedCommissions: [],
        name: req.user && req.user.name,
      });
    }
  },

  links: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const [products] = await pool.query(
        "SELECT id, name, price FROM products WHERE status = 'active' ORDER BY name LIMIT 200",
      );
      const [links] = await pool.query(
        "SELECT * FROM affiliate_links WHERE affiliate_id = ? ORDER BY created_at DESC",
        [affiliateId],
      );
      res.render("affiliate/links", {
        products,
        links,
        name: req.user && req.user.name,
      });
    } catch (err) {
      console.error("Affiliate links error:", err);
      return res.render("affiliate/links", {
        products: [],
        links: [],
        name: req.user && req.user.name,
      });
    }
  },

  // generateLink placeholder: create an affiliate_links row if not exists
  generateLink: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const { product_id } = req.body || {};
      if (!product_id) return res.redirect("/affiliate/links");

      // create a unique code
      const uniqueCode =
        "AFF" + Date.now().toString(36).toUpperCase().slice(-6);
      const shortUrl = `/r/${uniqueCode}`;

      await pool.query(
        "INSERT INTO affiliate_links (affiliate_id, product_id, unique_code, short_url, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())",
        [affiliateId, product_id, uniqueCode, shortUrl],
      );
      return res.redirect("/affiliate/links");
    } catch (err) {
      console.error("generateLink error", err);
      return res.redirect("/affiliate/links");
    }
  },

  updateLink: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const linkId = req.params.id;
      const { product_id } = req.body || {};
      if (!linkId) return res.redirect("/affiliate/links");

      // Ensure ownership
      const [existing] = await pool.query(
        "SELECT * FROM affiliate_links WHERE id = ? AND affiliate_id = ?",
        [linkId, affiliateId],
      );
      if (!existing || existing.length === 0)
        return res.status(403).send("Not allowed");

      // Minimal update: allow changing product or regenerate short url
      const updates = [];
      const params = [];
      if (product_id) {
        updates.push("product_id = ?");
        params.push(product_id);
      }
      if (req.body.regenerate && req.body.regenerate === "1") {
        const newCode = "AFF" + Date.now().toString(36).toUpperCase().slice(-6);
        updates.push("unique_code = ?", "short_url = ?");
        params.push(newCode, `/r/${newCode}`);
      }
      if (updates.length) {
        params.push(linkId);
        await pool.query(
          `UPDATE affiliate_links SET ${updates.join(", ")}, updated_at = NOW() WHERE id = ?`,
          params,
        );
      }
      return res.redirect("/affiliate/links");
    } catch (err) {
      console.error("updateLink error", err);
      return res.redirect("/affiliate/links");
    }
  },

  deleteLink: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const linkId = req.params.id;
      if (!linkId) return res.redirect("/affiliate/links");

      // Ensure ownership
      const [existing] = await pool.query(
        "SELECT id FROM affiliate_links WHERE id = ? AND affiliate_id = ?",
        [linkId, affiliateId],
      );
      if (!existing || existing.length === 0)
        return res.status(403).send("Not allowed");

      await pool.query("DELETE FROM affiliate_links WHERE id = ?", [linkId]);
      return res.redirect("/affiliate/links");
    } catch (err) {
      console.error("deleteLink error", err);
      return res.redirect("/affiliate/links");
    }
  },

  withdraw: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const [row] = await pool.query(
        "SELECT COALESCE(SUM(amount),0) AS available FROM commissions WHERE affiliate_id = ? AND commission_status = 'ready_for_withdraw'",
        [affiliateId],
      );

      const availableBalance = row[0] ? row[0].available : 0;
      const minimumWithdraw = 100.0;
      const nextPayoutDate = formatDateNoTime(endOfMonth());

      res.render("affiliate/withdraw", {
        availableBalance,
        minimumWithdraw,
        nextPayoutDate,
        name: req.user && req.user.name,
      });
    } catch (err) {
      console.error("withdraw page error", err);
      return res.render("affiliate/withdraw", {
        availableBalance: 0,
        minimumWithdraw: 100,
        nextPayoutDate: formatDateNoTime(endOfMonth()),
        name: req.user && req.user.name,
      });
    }
  },

  requestWithdraw: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const { amount } = req.body || {};
      if (!amount || Number(amount) <= 0)
        return res.redirect("/affiliate/withdraw");

      // create withdraw request (minimal implementation)
      const code = "WD" + Date.now().toString(36).toUpperCase().slice(-6);
      await pool.query(
        "INSERT INTO withdraw_requests (code, affiliate_id, amount, status, created_at, updated_at) VALUES (?, ?, ?, ?, NOW(), NOW())",
        [code, affiliateId, amount, "pending"],
      );

      return res.redirect("/affiliate/withdraw/history");
    } catch (err) {
      console.error("requestWithdraw error", err);
      return res.redirect("/affiliate/withdraw");
    }
  },

  withdrawHistory: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const [rows] = await pool.query(
        `SELECT id, code, amount, status, processed_at, rejection_reason, created_at FROM withdraw_requests WHERE affiliate_id = ? ORDER BY created_at DESC LIMIT 200`,
        [affiliateId],
      );

      const withdraws = rows.map((r) => ({
        code: r.code,
        amount: r.amount,
        status: r.status,
        processed_at: r.processed_at
          ? formatDateNoTime(new Date(r.processed_at))
          : null,
        rejection_reason: r.rejection_reason,
        created_at: r.created_at ? formatDate(new Date(r.created_at)) : null,
      }));

      res.render("affiliate/withdraw_history", {
        withdraws,
        name: req.user && req.user.name,
      });
    } catch (err) {
      console.error("withdrawHistory error", err);
      return res.render("affiliate/withdraw_history", {
        withdraws: [],
        name: req.user && req.user.name,
      });
    }
  },

  cancelWithdraw: async (req, res) => {
    try {
      const affiliateId = req.user && req.user.id;
      const withdrawId = req.params.id;
      if (!withdrawId) return res.redirect("/affiliate/withdraw/history");

      // ensure ownership and pending status
      const [rows] = await pool.query(
        "SELECT id, status FROM withdraw_requests WHERE id = ? AND affiliate_id = ?",
        [withdrawId, affiliateId],
      );
      if (!rows || rows.length === 0)
        return res.status(403).send("Not allowed");
      if (rows[0].status !== "pending")
        return res.status(400).send("Cannot cancel non-pending request");

      await pool.query(
        "UPDATE withdraw_requests SET status = ?, updated_at = NOW() WHERE id = ?",
        ["cancelled", withdrawId],
      );
      return res.redirect("/affiliate/withdraw/history");
    } catch (err) {
      console.error("cancelWithdraw error", err);
      return res.redirect("/affiliate/withdraw/history");
    }
  },

  notifications: async (req, res) => {
    try {
      const userId = req.user && req.user.id;
      const [rows] = await pool.query(
        "SELECT id, type, title, message, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 200",
        [userId],
      );
      const notifications = rows.map((n) => ({
        ...n,
        created_at: n.created_at ? formatDate(new Date(n.created_at)) : null,
      }));
      return res.render("affiliate/notifications", {
        notifications,
        name: req.user && req.user.name,
      });
    } catch (err) {
      console.error("notifications error", err);
      return res.render("affiliate/notifications", {
        notifications: [],
        name: req.user && req.user.name,
      });
    }
  },
};
