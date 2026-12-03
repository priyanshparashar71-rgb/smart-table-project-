const express = require('express');
const {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} = require('../controllers/menuController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { uploadMenuImage } = require('../middleware/uploadMiddleware');
const { validateObjectId } = require('../middleware/validateMiddleware');

const router = express.Router();

// Public menu endpoints
router.get('/', getMenuItems);
router.get('/:id', validateObjectId('id'), getMenuItemById);

// Protected admin endpoints
router.post(
  '/',
  protect,
  authorize('admin'),
  uploadMenuImage.single('imageFile'),
  createMenuItem
);
router.put(
  '/:id',
  protect,
  authorize('admin'),
  validateObjectId('id'),
  uploadMenuImage.single('imageFile'),
  updateMenuItem
);
router.delete('/:id', protect, authorize('admin'), validateObjectId('id'), deleteMenuItem);

module.exports = router;
