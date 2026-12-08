const crypto = require('crypto');
const { ADMIN_TOKEN } = require('../config');

function sha256(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function isValidAdminToken(providedToken) {
  if (!ADMIN_TOKEN || typeof providedToken !== 'string' || !providedToken) {
    return false;
  }
  const expectedHash = sha256(ADMIN_TOKEN);
  const providedHash = sha256(providedToken);
  return crypto.timingSafeEqual(expectedHash, providedHash);
}

function adminAuth(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (isValidAdminToken(token)) {
    return next();
  }
  return res.status(401).json({ error: 'Unauthorized' });
}

module.exports = {
  isValidAdminToken,
  adminAuth,
};
