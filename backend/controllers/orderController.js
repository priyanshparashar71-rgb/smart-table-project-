const mongoose = require('mongoose');
const Order = require('../models/Order');
const { ORDER_STATUSES } = require('../models/Order');
const Table = require('../models/Table');
const MenuItem = require('../models/MenuItem');
const generateOrderNumber = require('../utils/generateOrderNumber');
const { escapeRegex } = require('../middleware/validateMiddleware');

const ACTIVE_ORDER_STATUSES = ['Pending', 'Accepted', 'Preparing', 'Ready'];

/**
 * POST /api/orders
 * Public customer order placement.
 * Validates tableId/tableNumber and calculates all prices strictly from MenuItem records in MongoDB.
 */
const createOrder = async (req, res, next) => {
  try {
    const rawTable = req.body.tableId ?? req.body.tableNumber;
    const rawItems = req.body.items;

    if (rawTable === undefined || rawTable === null || rawTable === '') {
      return res.status(400).json({
        success: false,
        message: 'Table ID is required to place an order.',
      });
    }

    // Resolve table either by ObjectId or numeric tableNumber
    let tableDoc = null;
    if (mongoose.Types.ObjectId.isValid(String(rawTable)) && String(rawTable).length === 24) {
      tableDoc = await Table.findOne({ _id: rawTable, isActive: true });
    } else {
      const tableNum = Number(rawTable);
      if (Number.isInteger(tableNum) && tableNum >= 1) {
        tableDoc = await Table.findOne({ tableNumber: tableNum, isActive: true });
      }
    }

    if (!tableDoc) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or unavailable table. Please scan a valid table QR code.',
      });
    }

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty. Please add at least one menu item.',
      });
    }

    // Consolidate duplicate menuItemIds and validate quantities
    const quantityMap = new Map();
    for (const entry of rawItems) {
      const itemId = String(entry.menuItemId || entry.menuItem || entry._id || '').trim();
      const qty = Number(entry.quantity);

      if (!mongoose.Types.ObjectId.isValid(itemId)) {
        return res.status(400).json({
          success: false,
          message: 'One or more menu item identifiers are invalid.',
        });
      }

      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        return res.status(400).json({
          success: false,
          message: 'Item quantity must be a whole number between 1 and 50.',
        });
      }

      quantityMap.set(itemId, (quantityMap.get(itemId) || 0) + qty);
    }

    const menuIds = Array.from(quantityMap.keys());
    const dbItems = await MenuItem.find({ _id: { $in: menuIds } });
    const dbItemMap = new Map(dbItems.map((item) => [String(item._id), item]));

    const verifiedItems = [];
    let totalAmount = 0;

    for (const [itemId, qty] of quantityMap.entries()) {
      const dbItem = dbItemMap.get(itemId);
      if (!dbItem) {
        return res.status(404).json({
          success: false,
          message: 'One of the selected menu items no longer exists.',
        });
      }
      if (!dbItem.available) {
        return res.status(400).json({
          success: false,
          message: `"${dbItem.name}" is currently unavailable.`,
        });
      }

      const unitPrice = Number(dbItem.price);
      const subtotal = Math.round(unitPrice * qty * 100) / 100;
      totalAmount += subtotal;

      verifiedItems.push({
        menuItem: dbItem._id,
        name: dbItem.name,
        price: unitPrice,
        quantity: qty,
        subtotal,
      });
    }

    totalAmount = Math.round(totalAmount * 100) / 100;

    // Generate unique order number with collision retry
    let orderNumber = generateOrderNumber();
    for (let attempt = 0; attempt < 5; attempt++) {
      const exists = await Order.exists({ orderNumber });
      if (!exists) break;
      orderNumber = generateOrderNumber();
    }

    const order = await Order.create({
      orderNumber,
      table: tableDoc._id,
      tableNumber: tableDoc.tableNumber,
      customerName: req.body.customerName ? String(req.body.customerName).trim() : 'Guest',
      customerNote: req.body.customerNote ? String(req.body.customerNote).trim() : '',
      items: verifiedItems,
      totalAmount,
      status: 'Pending',
    });

    if (tableDoc.status === 'Available') {
      tableDoc.status = 'Occupied';
      await tableDoc.save();
    }

    res.status(201).json({
      success: true,
      message: `Order ${order.orderNumber} placed successfully!`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders
 * Admin & Kitchen endpoint to list, search, and filter orders.
 */
const getOrders = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.status && req.query.status !== 'All') {
      if (req.query.status === 'Active') {
        filter.status = { $in: ACTIVE_ORDER_STATUSES };
      } else if (ORDER_STATUSES.includes(req.query.status)) {
        filter.status = req.query.status;
      }
    }

    if (req.query.tableNumber) {
      const tNum = Number(req.query.tableNumber);
      if (Number.isInteger(tNum) && tNum >= 1) {
        filter.tableNumber = tNum;
      }
    }

    if (req.query.date) {
      const start = new Date(`${req.query.date}T00:00:00.000Z`);
      if (!Number.isNaN(start.getTime())) {
        // Use local day range from YYYY-MM-DD
        const [year, month, day] = String(req.query.date).split('-').map(Number);
        const dayStart = new Date(year, month - 1, day, 0, 0, 0, 0);
        const dayEnd = new Date(year, month - 1, day, 23, 59, 59, 999);
        filter.createdAt = { $gte: dayStart, $lte: dayEnd };
      }
    }

    if (req.query.search && String(req.query.search).trim()) {
      const rawSearch = String(req.query.search).trim();
      const safe = escapeRegex(rawSearch);
      const orConditions = [
        { orderNumber: { $regex: safe, $options: 'i' } },
        { customerName: { $regex: safe, $options: 'i' } },
      ];
      if (mongoose.Types.ObjectId.isValid(rawSearch)) {
        orConditions.push({ _id: rawSearch });
      }
      filter.$or = orConditions;
    }

    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);

    const orders = await Order.find(filter)
      .populate('table', 'tableNumber name location status')
      .sort({ createdAt: -1 })
      .limit(limit);

    res.json({
      success: true,
      totalOrders: orders.length,
      statuses: ORDER_STATUSES,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/:id
 */
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate(
      'table',
      'tableNumber name location status'
    );
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/orders/track/:orderNumber
 * Public endpoint for customers to track their placed order status.
 */
const trackOrderPublic = async (req, res, next) => {
  try {
    const orderNum = String(req.params.orderNumber || '').trim();
    if (!orderNum) {
      return res.status(400).json({
        success: false,
        message: 'Order number is required.',
      });
    }

    const order = await Order.findOne({ orderNumber: orderNum }).select(
      'orderNumber tableNumber customerName items totalAmount status createdAt updatedAt'
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    res.json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/orders/:id/status
 * Updates order status (Admin or Kitchen).
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status || !ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${ORDER_STATUSES.join(', ')}`,
      });
    }

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (order.status === 'Cancelled') {
      return res.status(400).json({
        success: false,
        message: 'A cancelled order cannot be modified.',
      });
    }

    if (status === 'Cancelled') {
      if (req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Only admins can cancel orders.',
        });
      }
      if (order.status === 'Served') {
        return res.status(400).json({
          success: false,
          message: 'Cannot cancel an order that has already been served.',
        });
      }
    }

    order.status = status;
    await order.save();

    // Free table back to Available if no active orders remain and it wasn't Reserved
    if (status === 'Served' || status === 'Cancelled') {
      const remainingActive = await Order.countDocuments({
        table: order.table,
        status: { $in: ACTIVE_ORDER_STATUSES },
      });
      if (remainingActive === 0) {
        await Table.findOneAndUpdate(
          { _id: order.table, status: 'Occupied' },
          { status: 'Available' }
        );
      }
    }

    res.json({
      success: true,
      message: `Order ${order.orderNumber} updated to ${status}.`,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  trackOrderPublic,
  updateOrderStatus,
};
