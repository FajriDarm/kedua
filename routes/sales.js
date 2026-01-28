const express = require('express');
const router = express.Router();
const { SalesController } = require('../controllers/salesController');

// Get commission details for review
router.get('/commissions/:id', SalesController.getCommissionDetails);

// Approve commission stage
router.post('/commissions/:id/approve', SalesController.approveCommission);

// Reject commission stage
router.post('/commissions/:id/reject', SalesController.rejectCommission);

// Get all pending commissions for review
router.get('/commissions/pending', SalesController.getPendingCommissions);

// Get commissions by stage
router.get('/commissions/stage/:stageNumber', SalesController.getCommissionsByStage);

// Get affiliate performance
router.get('/affiliates/performance', SalesController.getAffiliatePerformance);

// Get sales statistics
router.get('/statistics', SalesController.getSalesStatistics);

// Batch approve multiple commissions
router.post('/commissions/batch-approve', SalesController.batchApproveCommissions);

module.exports = router;
