const express = require('express');
const {
  createOrder,
  getOrders,
  getOrderById,
  trackOrderPublic,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { publicSubmissionLimiter } = require('../middleware/rateLimitMiddleware');
const { validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

// Public customer order placement and tracking
router.post('/', publicSubmissionLimiter, createOrder);
router.get('/track/:orderNumber', trackOrderPublic);

// Protected admin and kitchen endpoints
router.get('/', protect, authorize('admin', 'kitchen'), getOrders);
router.get('/:id', protect, authorize('admin', 'kitchen'), validateObjectId('id'), getOrderById);
router.patch(
  '/:id/status',
  protect,
  authorize('admin', 'kitchen'),
  validateObjectId('id'),
  updateOrderStatus
);

module.exports = router;
