const mongoose = require('mongoose');

/**
 * Validates that a route :id param is a valid MongoDB ObjectId.
 */
const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const id = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: `Invalid ${paramName} provided.`,
    });
  }
  next();
};

/**
 * Escapes regex metacharacters to prevent ReDoS / unsafe MongoDB regex queries.
 */
const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { validateObjectId, escapeRegex };
