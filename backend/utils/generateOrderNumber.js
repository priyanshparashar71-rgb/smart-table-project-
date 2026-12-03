const crypto = require('crypto');

/**
 * Generates a readable, unique order number such as ORD-20261201-A3F9.
 */
const generateOrderNumber = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  const ms = String(now.getMilliseconds()).padStart(3, '0');
  return `ORD-${y}${m}${d}-${suffix}${ms.slice(-1)}`;
};

module.exports = generateOrderNumber;
