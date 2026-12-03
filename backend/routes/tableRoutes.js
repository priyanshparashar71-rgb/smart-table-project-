const express = require('express');
const {
  getTables,
  verifyTablePublic,
  createTable,
  updateTable,
  deleteTable,
} = require('../controllers/tableController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

// Public QR verification route for customer ordering
router.get('/verify/:tableNumber', verifyTablePublic);

// Protected admin routes
router.get('/', protect, authorize('admin', 'kitchen'), getTables);
router.post('/', protect, authorize('admin'), createTable);
router.put('/:id', protect, authorize('admin'), validateObjectId('id'), updateTable);
router.delete('/:id', protect, authorize('admin'), validateObjectId('id'), deleteTable);

module.exports = router;
