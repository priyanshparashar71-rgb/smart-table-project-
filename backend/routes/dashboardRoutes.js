const express = require('express');
const {
  getDashboardStats,
  getRevenueOverview,
  getPopularItems,
} = require('../controllers/dashboardController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/stats', getDashboardStats);
router.get('/revenue', getRevenueOverview);
router.get('/popular-items', getPopularItems);

module.exports = router;
