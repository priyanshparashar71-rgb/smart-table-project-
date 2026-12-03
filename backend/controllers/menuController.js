const fs = require('fs');
const path = require('path');
const MenuItem = require('../models/MenuItem');
const { MENU_CATEGORIES } = require('../models/MenuItem');
const { escapeRegex } = require('../middleware/validateMiddleware');
const { uploadsDir } = require('../middleware/uploadMiddleware');

const removeLocalUploadIfOwned = (imagePath) => {
  if (!imagePath || typeof imagePath !== 'string') return;
  if (!imagePath.startsWith('/uploads/')) return;
  const filename = path.basename(imagePath);
  const fullPath = path.join(uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
};

const parseBool = (val, fallback) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  if (String(val).toLowerCase() === 'true') return true;
  if (String(val).toLowerCase() === 'false') return false;
  return fallback;
};

/**
 * GET /api/menu
 * Public menu listing with category, availability, veg, and search filters.
 */
const getMenuItems = async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.category && req.query.category !== 'All') {
      if (MENU_CATEGORIES.includes(req.query.category)) {
        filter.category = req.query.category;
      }
    }

    if (req.query.available === 'true') {
      filter.available = true;
    } else if (req.query.available === 'false') {
      filter.available = false;
    }

    if (req.query.veg === 'true') {
      filter.isVegetarian = true;
    }

    if (req.query.search && String(req.query.search).trim()) {
      const safe = escapeRegex(String(req.query.search).trim());
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { description: { $regex: safe, $options: 'i' } },
      ];
    }

    const items = await MenuItem.find(filter).sort({ category: 1, createdAt: -1 });

    res.json({
      success: true,
      totalItems: items.length,
      categories: MENU_CATEGORIES,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/menu/:id
 */
const getMenuItemById = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found.',
      });
    }

    res.json({
      success: true,
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/menu
 * Admin creates a menu item with optional uploaded image.
 */
const createMenuItem = async (req, res, next) => {
  try {
    const { name, description, price, category } = req.body;

    if (!name || !description || price === undefined || !category) {
      return res.status(400).json({
        success: false,
        message: 'Name, description, price, and category are required.',
      });
    }

    const parsedPrice = Number(price);
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Price must be a valid non-negative number.',
      });
    }

    if (!MENU_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Category must be one of: ${MENU_CATEGORIES.join(', ')}`,
      });
    }

    let imageUrl = req.body.image ? String(req.body.image).trim() : '';
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
    }

    const prepTime =
      req.body.prepTimeMinutes !== undefined && req.body.prepTimeMinutes !== ''
        ? Number(req.body.prepTimeMinutes)
        : 15;

    const item = await MenuItem.create({
      name: String(name).trim(),
      description: String(description).trim(),
      price: Math.round(parsedPrice * 100) / 100,
      category,
      image: imageUrl,
      isVegetarian: parseBool(req.body.isVegetarian, true),
      prepTimeMinutes: Number.isNaN(prepTime) ? 15 : prepTime,
      available: parseBool(req.body.available, true),
    });

    res.status(201).json({
      success: true,
      message: 'Menu item created successfully.',
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/menu/:id
 * Admin updates a menu item.
 */
const updateMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findById(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found.',
      });
    }

    if (req.body.name !== undefined) item.name = String(req.body.name).trim();
    if (req.body.description !== undefined) item.description = String(req.body.description).trim();

    if (req.body.price !== undefined) {
      const parsedPrice = Number(req.body.price);
      if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Price must be a valid non-negative number.',
        });
      }
      item.price = Math.round(parsedPrice * 100) / 100;
    }

    if (req.body.category !== undefined) {
      if (!MENU_CATEGORIES.includes(req.body.category)) {
        return res.status(400).json({
          success: false,
          message: `Category must be one of: ${MENU_CATEGORIES.join(', ')}`,
        });
      }
      item.category = req.body.category;
    }

    if (req.body.isVegetarian !== undefined) {
      item.isVegetarian = parseBool(req.body.isVegetarian, item.isVegetarian);
    }

    if (req.body.available !== undefined) {
      item.available = parseBool(req.body.available, item.available);
    }

    if (req.body.prepTimeMinutes !== undefined && req.body.prepTimeMinutes !== '') {
      const pt = Number(req.body.prepTimeMinutes);
      if (!Number.isNaN(pt) && pt >= 1) {
        item.prepTimeMinutes = pt;
      }
    }

    if (req.file) {
      removeLocalUploadIfOwned(item.image);
      item.image = `/uploads/${req.file.filename}`;
    } else if (req.body.image !== undefined) {
      const nextImg = String(req.body.image).trim();
      if (nextImg !== item.image) {
        removeLocalUploadIfOwned(item.image);
        item.image = nextImg;
      }
    }

    await item.save();

    res.json({
      success: true,
      message: 'Menu item updated successfully.',
      data: item,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/menu/:id
 */
const deleteMenuItem = async (req, res, next) => {
  try {
    const item = await MenuItem.findByIdAndDelete(req.params.id);
    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Menu item not found.',
      });
    }

    removeLocalUploadIfOwned(item.image);

    res.json({
      success: true,
      message: `${item.name} deleted from menu.`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMenuItems,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
};
