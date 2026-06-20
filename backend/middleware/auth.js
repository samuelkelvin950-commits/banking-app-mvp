const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-jwt-secret-key-change-in-production';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';

/**
 * Generate JWT token with strong claims
 * @param {object} user - User object
 * @returns {string} JWT token
 */
function generateJWT(user) {
  const payload = {
    userId: user.id,
    email: user.email,
    iat: Math.floor(Date.now() / 1000),
    type: 'access_token'
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRE,
    algorithm: 'HS256'
  });
}

/**
 * Generate refresh token
 * @param {object} user - User object
 * @returns {string} Refresh token
 */
function generateRefreshToken(user) {
  const payload = {
    userId: user.id,
    type: 'refresh_token',
    iat: Math.floor(Date.now() / 1000)
  };

  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: '30d',
    algorithm: 'HS256'
  });
}

/**
 * Middleware to verify JWT token
 */
function verifyJWT(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing authorization token' });
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256']
    });

    req.user = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    res.status(401).json({ error: 'Authentication failed' });
  }
}

/**
 * Verify user owns the resource (prevent unauthorized access)
 */
function verifyOwnership(req, res, next) {
  if (req.user.userId !== parseInt(req.params.userId) && !req.user.isAdmin) {
    return res.status(403).json({ error: 'Unauthorized access' });
  }
  next();
}

module.exports = {
  generateJWT,
  generateRefreshToken,
  verifyJWT,
  verifyOwnership,
  JWT_SECRET
};
