const Table = require('../models/Table');
const { TABLE_STATUSES } = require('../models/Table');
const { generateTableQR } = require('../utils/qrHelper');

/**
 * GET /api/tables
 * Admin list of all tables.
 */
const getTables = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status && TABLE_STATUSES.includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const tables = await Table.find(filter).sort({ tableNumber: 1 });
    res.json({
      success: true,
      totalTables: tables.length,
      data: tables,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/tables/verify/:tableNumber
 * Public verification endpoint used when a customer scans a table QR code.
 */
const verifyTablePublic = async (req, res, next) => {
  try {
    const tableNum = Number(req.params.tableNumber);
    if (!Number.isInteger(tableNum) || tableNum < 1) {
      return res.status(400).json({
        success: false,
        message: 'Invalid table number.',
      });
    }

    const table = await Table.findOne({ tableNumber: tableNum, isActive: true }).select(
      '_id tableNumber name capacity location status'
    );

    if (!table) {
      return res.status(404).json({
        success: false,
        message: `Table ${tableNum} does not exist or is currently unavailable.`,
      });
    }

    res.json({
      success: true,
      data: table,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/tables
 * Create a new table and generate its unique QR code.
 */
const createTable = async (req, res, next) => {
  try {
    const tableNumber = Number(req.body.tableNumber);
    if (!Number.isInteger(tableNumber) || tableNumber < 1) {
      return res.status(400).json({
        success: false,
        message: 'Table number must be a positive whole number.',
      });
    }

    const existing = await Table.findOne({ tableNumber });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Table ${tableNumber} already exists.`,
      });
    }

    const capacity = req.body.capacity !== undefined ? Number(req.body.capacity) : 4;
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 30) {
      return res.status(400).json({
        success: false,
        message: 'Capacity must be a whole number between 1 and 30.',
      });
    }

    const status = req.body.status || 'Available';
    if (!TABLE_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${TABLE_STATUSES.join(', ')}`,
      });
    }

    const { qrCodeUrl, qrCodeDataUrl } = await generateTableQR(tableNumber, req.body.frontendUrl);

    const table = await Table.create({
      tableNumber,
      name: req.body.name ? String(req.body.name).trim() : `Table ${tableNumber}`,
      capacity,
      location: req.body.location ? String(req.body.location).trim() : 'Main Hall',
      status,
      qrCodeUrl,
      qrCodeDataUrl,
    });

    res.status(201).json({
      success: true,
      message: `Table ${tableNumber} created with QR code.`,
      data: table,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/tables/:id
 * Update table details or status, regenerating QR if tableNumber changed.
 */
const updateTable = async (req, res, next) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Table not found.',
      });
    }

    let shouldRegenerateQr = Boolean(req.body.regenerateQr);

    if (req.body.tableNumber !== undefined) {
      const nextNum = Number(req.body.tableNumber);
      if (!Number.isInteger(nextNum) || nextNum < 1) {
        return res.status(400).json({
          success: false,
          message: 'Table number must be a positive whole number.',
        });
      }
      if (nextNum !== table.tableNumber) {
        const conflict = await Table.findOne({ tableNumber: nextNum, _id: { $ne: table._id } });
        if (conflict) {
          return res.status(409).json({
            success: false,
            message: `Table ${nextNum} already exists.`,
          });
        }
        table.tableNumber = nextNum;
        shouldRegenerateQr = true;
      }
    }

    if (req.body.name !== undefined) {
      table.name = String(req.body.name).trim() || `Table ${table.tableNumber}`;
    }

    if (req.body.capacity !== undefined) {
      const cap = Number(req.body.capacity);
      if (!Number.isInteger(cap) || cap < 1 || cap > 30) {
        return res.status(400).json({
          success: false,
          message: 'Capacity must be a whole number between 1 and 30.',
        });
      }
      table.capacity = cap;
    }

    if (req.body.location !== undefined) {
      table.location = String(req.body.location).trim() || 'Main Hall';
    }

    if (req.body.status !== undefined) {
      if (!TABLE_STATUSES.includes(req.body.status)) {
        return res.status(400).json({
          success: false,
          message: `Status must be one of: ${TABLE_STATUSES.join(', ')}`,
        });
      }
      table.status = req.body.status;
    }

    if (shouldRegenerateQr) {
      const { qrCodeUrl, qrCodeDataUrl } = await generateTableQR(
        table.tableNumber,
        req.body.frontendUrl
      );
      table.qrCodeUrl = qrCodeUrl;
      table.qrCodeDataUrl = qrCodeDataUrl;
    }

    await table.save();

    res.json({
      success: true,
      message: 'Table updated successfully.',
      data: table,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/tables/:id
 */
const deleteTable = async (req, res, next) => {
  try {
    const table = await Table.findByIdAndDelete(req.params.id);
    if (!table) {
      return res.status(404).json({
        success: false,
        message: 'Table not found.',
      });
    }

    res.json({
      success: true,
      message: `Table ${table.tableNumber} deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTables,
  verifyTablePublic,
  createTable,
  updateTable,
  deleteTable,
};
