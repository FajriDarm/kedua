const express = require('express');
const router = express.Router();
const FinanceController = require('../controllers/financeController');
const DashboardController = require('../controllers/dashboardController');

// DP Verification
router.get('/dp-verification', FinanceController.dpVerificationPage);
router.post('/dp-verification/verify', FinanceController.verifyDP);

// Payout Batches
router.get('/payout-batches', FinanceController.payoutBatchesPage);
router.post('/payout-batches/create', FinanceController.createPayoutBatch);
router.post('/payout-batches/process', FinanceController.processPayoutBatch);
router.post('/payout-batches/complete', FinanceController.completePayoutBatch);

// Withdrawals
router.get('/withdrawals', FinanceController.withdrawalsPage);
router.post('/withdrawals/process', FinanceController.processWithdrawal);

module.exports = router;
