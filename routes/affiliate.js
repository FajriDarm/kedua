const express = require("express");
const router = express.Router();
const AffiliateController = require("../controllers/affiliateController");

// Primary pages
router.get("/dashboard", AffiliateController.dashboard);
router.get("/transactions", AffiliateController.transactions);
router.get("/commissions/pending", AffiliateController.commissionsPending);
router.get("/commissions/approved", AffiliateController.commissionsApproved);
router.get("/links", AffiliateController.links);
router.post("/links/generate", AffiliateController.generateLink);
router.post("/links/:id/update", AffiliateController.updateLink);
router.post("/links/:id/delete", AffiliateController.deleteLink);
router.get("/withdraw", AffiliateController.withdraw);
router.post("/withdraw/request", AffiliateController.requestWithdraw);
router.post("/withdraw/:id/cancel", AffiliateController.cancelWithdraw);
router.get("/withdraw/history", AffiliateController.withdrawHistory);
router.get("/notifications", AffiliateController.notifications);

// Redirects for sidebar legacy paths
router.get("/transaksi-komisi", (req, res) =>
  res.redirect("/affiliate/transactions"),
);
router.get("/link", (req, res) => res.redirect("/affiliate/links"));
router.get("/riwayat-withdraw", (req, res) =>
  res.redirect("/affiliate/withdraw/history"),
);
router.get("/komisi-pending", (req, res) =>
  res.redirect("/affiliate/commissions/pending"),
);
router.get("/komisi-approved", (req, res) =>
  res.redirect("/affiliate/commissions/approved"),
);
router.get("/notifikasi", (req, res) =>
  res.redirect("/affiliate/notifications"),
);

module.exports = router;
