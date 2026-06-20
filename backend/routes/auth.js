const express = require('express');
const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
const { generateJWT, generateRefreshToken, verifyJWT } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiting');
const { logLogin } = require('../middleware/auditLogging');

const router = express.Router();
const pool = new Pool();

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', authLimiter, async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, dateOfBirth } = req.body;

    // Validate input
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check if user exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, first_name, last_name, phone, date_of_birth) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, email',
      [email, hashedPassword, firstName, lastName, phone, dateOfBirth]
    );

    const user = result.rows[0];

    // Generate tokens
    const accessToken = generateJWT(user);
    const refreshToken = generateRefreshToken(user);

    res.status(201).json({
      message: 'User registered successfully',
      user: { id: user.id, email: user.email },
      accessToken,
      refreshToken
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Login user
 */
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    // Find user
    const result = await pool.query(
      'SELECT id, email, password_hash FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      logLogin(null, req.ip, req.get('user-agent'), 'failed');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      logLogin(user.id, req.ip, req.get('user-agent'), 'failed');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Log successful login
    logLogin(user.id, req.ip, req.get('user-agent'), 'success');

    // Generate tokens
    const accessToken = generateJWT(user);
    const refreshToken = generateRefreshToken(user);

    res.json({
      message: 'Login successful',
      user: { id: user.id, email: user.email },
      accessToken,
      refreshToken
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

/**
 * POST /api/auth/refresh
 * Refresh access token
 */
router.post('/refresh', (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const decoded = verifyJWT({ headers: { authorization: `Bearer ${refreshToken}` } }, res, () => {});

    // Note: In production, verify refresh token separately with longer expiry
    const newAccessToken = generateJWT(decoded);

    res.json({
      accessToken: newAccessToken
    });
  } catch (error) {
    res.status(401).json({ error: 'Failed to refresh token' });
  }
});

/**
 * POST /api/auth/logout
 * Logout user
 */
router.post('/logout', verifyJWT, (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

module.exports = router;
