const QRCode = require('qrcode');

/**
 * Builds the customer menu URL and PNG QR code Data URL for a specific table.
 * @param {number} tableNumber
 * @param {string} [frontendBaseUrl]
 */
const generateTableQR = async (tableNumber, frontendBaseUrl) => {
  const baseUrl = (frontendBaseUrl || process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
  const qrCodeUrl = `${baseUrl}/menu?tableId=${tableNumber}`;
  const qrCodeDataUrl = await QRCode.toDataURL(qrCodeUrl, {
    width: 420,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#0F172A',
      light: '#FFFFFF',
    },
  });

  return { qrCodeUrl, qrCodeDataUrl };
};

module.exports = { generateTableQR };
