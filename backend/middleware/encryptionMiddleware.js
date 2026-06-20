const { encryptData, decryptData } = require('../utils/encryption');

// Get encryption key from environment
const ENCRYPTION_MASTER_KEY = process.env.ENCRYPTION_MASTER_KEY || 'your-secure-master-key-change-in-production';

/**
 * Middleware to decrypt incoming request bodies for sensitive endpoints
 */
function decryptRequestBody(req, res, next) {
  // Skip decryption for non-POST/PUT/PATCH requests
  if (!['POST', 'PUT', 'PATCH'].includes(req.method)) {
    return next();
  }

  // Skip if no encrypted data
  if (!req.body.encrypted) {
    return next();
  }

  try {
    const decryptedData = decryptData(
      req.body.encrypted,
      ENCRYPTION_MASTER_KEY
    );
    req.body = JSON.parse(decryptedData);
    next();
  } catch (error) {
    res.status(400).json({
      error: 'Failed to decrypt request body',
      message: error.message
    });
  }
}

/**
 * Encrypt sensitive data before storing
 */
function encryptSensitiveData(data) {
  const sensitiveFields = ['accountNumber', 'ssn', 'phoneNumber', 'address'];
  const encrypted = { ...data };

  for (const field of sensitiveFields) {
    if (encrypted[field]) {
      encrypted[field] = encryptData(
        encrypted[field],
        ENCRYPTION_MASTER_KEY
      );
    }
  }

  return encrypted;
}

/**
 * Decrypt sensitive data after retrieval from database
 */
function decryptSensitiveData(data) {
  const sensitiveFields = ['accountNumber', 'ssn', 'phoneNumber', 'address'];
  const decrypted = { ...data };

  for (const field of sensitiveFields) {
    if (decrypted[field]) {
      try {
        decrypted[field] = decryptData(
          decrypted[field],
          ENCRYPTION_MASTER_KEY
        );
      } catch (error) {
        console.error(`Failed to decrypt ${field}:`, error);
      }
    }
  }

  return decrypted;
}

module.exports = {
  decryptRequestBody,
  encryptSensitiveData,
  decryptSensitiveData
};
