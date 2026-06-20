const crypto = require('crypto');

// Encryption configuration
const ALGORITHM = 'aes-256-gcm';
const SALT_LENGTH = 64;
const TAG_LENGTH = 16;
const IV_LENGTH = 12; // GCM recommended IV length
const KEY_LENGTH = 32; // 256 bits for AES-256

/**
 * Derive a key from password using PBKDF2
 * @param {string} password - Master password/secret
 * @param {Buffer} salt - Salt for key derivation
 * @returns {Buffer} Derived key
 */
function deriveKey(password, salt) {
  return crypto.pbkdf2Sync(
    password,
    salt,
    100000, // iterations - high for security
    KEY_LENGTH,
    'sha256'
  );
}

/**
 * Encrypt sensitive data (account numbers, balances, transaction details)
 * @param {string} plaintext - Data to encrypt
 * @param {string} masterSecret - Encryption master key
 * @returns {string} Encrypted data (base64 encoded)
 */
function encryptData(plaintext, masterSecret) {
  try {
    // Generate random salt and IV
    const salt = crypto.randomBytes(SALT_LENGTH);
    const iv = crypto.randomBytes(IV_LENGTH);
    
    // Derive key from master secret
    const key = deriveKey(masterSecret, salt);
    
    // Create cipher
    const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
    
    // Encrypt the data
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    // Get authentication tag
    const authTag = cipher.getAuthTag();
    
    // Combine: salt + iv + authTag + encrypted data
    const combined = Buffer.concat([
      salt,
      iv,
      authTag,
      Buffer.from(encrypted, 'hex')
    ]);
    
    return combined.toString('base64');
  } catch (error) {
    throw new Error(`Encryption failed: ${error.message}`);
  }
}

/**
 * Decrypt sensitive data
 * @param {string} encryptedData - Base64 encoded encrypted data
 * @param {string} masterSecret - Encryption master key
 * @returns {string} Decrypted plaintext
 */
function decryptData(encryptedData, masterSecret) {
  try {
    // Decode from base64
    const combined = Buffer.from(encryptedData, 'base64');
    
    // Extract components
    let offset = 0;
    
    const salt = combined.slice(offset, offset + SALT_LENGTH);
    offset += SALT_LENGTH;
    
    const iv = combined.slice(offset, offset + IV_LENGTH);
    offset += IV_LENGTH;
    
    const authTag = combined.slice(offset, offset + TAG_LENGTH);
    offset += TAG_LENGTH;
    
    const encrypted = combined.slice(offset);
    
    // Derive key using same salt
    const key = deriveKey(masterSecret, salt);
    
    // Create decipher
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    
    // Decrypt
    let decrypted = decipher.update(encrypted, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    
    return decrypted;
  } catch (error) {
    throw new Error(`Decryption failed: ${error.message}`);
  }
}

/**
 * Hash sensitive data one-way (for verification, not retrieval)
 * @param {string} data - Data to hash
 * @returns {string} SHA-256 hash in hex
 */
function hashData(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

/**
 * Generate a secure random token (for API keys, session tokens)
 * @param {number} length - Length in bytes (default 32)
 * @returns {string} Random token in hex
 */
function generateSecureToken(length = 32) {
  return crypto.randomBytes(length).toString('hex');
}

module.exports = {
  encryptData,
  decryptData,
  hashData,
  generateSecureToken,
  ALGORITHM,
  KEY_LENGTH,
  IV_LENGTH
};
