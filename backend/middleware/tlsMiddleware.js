/**
 * Middleware to enforce HTTPS/TLS in production
 */
function enforceTLS(req, res, next) {
  if (process.env.NODE_ENV === 'production') {
    if (req.header('x-forwarded-proto') !== 'https' && req.protocol !== 'https') {
      return res.status(403).json({
        error: 'HTTPS required',
        message: 'This service requires HTTPS in production'
      });
    }
  }
  next();
}

/**
 * Set security headers
 */
function setSecurityHeaders(req, res, next) {
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"
  );
  
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  next();
}

module.exports = {
  enforceTLS,
  setSecurityHeaders
};
