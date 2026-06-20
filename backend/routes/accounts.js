const express = require('express');
const { Pool } = require('pg');
const { verifyJWT } = require('../middleware/auth');
const { encryptSensitiveData, decryptSensitiveData } = require('../middleware/encryptionMiddleware');

const router = express.Router();
const pool = new Pool();

/**
 * GET /api/accounts
 * Get all accounts for authenticated user
 */
router.get('/', verifyJWT, async (req, res) => {
  try {
    const userId = req.user.userId;

    const result = await pool.query(
      'SELECT id, account_type, account_number, balance, currency, is_active, created_at FROM accounts WHERE user_id = $1 ORDER BY created_at DESC',
      [userId]
    );

    const accounts = result.rows.map(account => ({
      ...account,
      accountNumber: account.account_number ? account.account_number.slice(-4).padStart(account.account_number.length, '*') : 'XXXX' // Mask account number
    }));

    res.json({
      accounts,
      total: accounts.length
    });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    res.status(500).json({ error: 'Failed to fetch accounts' });
  }
});

/**
 * GET /api/accounts/:accountId
 * Get single account details
 */
router.get('/:accountId', verifyJWT, async (req, res) => {
  try {
    const { accountId } = req.params;
    const userId = req.user.userId;

    const result = await pool.query(
      'SELECT id, user_id, account_type, account_number, balance, currency, is_active, created_at FROM accounts WHERE id = $1 AND user_id = $2',
      [accountId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Account not found' });
    }

    const account = result.rows[0];

    res.json({
      ...account,
      accountNumber: account.account_number ? account.account_number.slice(-4).padStart(account.account_number.length, '*') : 'XXXX'
    });
  } catch (error) {
    console.error('Error fetching account:', error);
    res.status(500).json({ error: 'Failed to fetch account' });
  }
});

/**
 * POST /api/accounts
 * Create new account
 */
router.post('/', verifyJWT, async (req, res) => {
  try {
    const { accountType, initialDeposit } = req.body;
    const userId = req.user.userId;

    if (!accountType) {
      return res.status(400).json({ error: 'Account type required' });
    }

    // Generate unique account number
    const accountNumber = 'AC' + Date.now() + Math.random().toString().substr(2, 8);

    const result = await pool.query(
      'INSERT INTO accounts (user_id, account_type, account_number, balance, currency) VALUES ($1, $2, $3, $4, $5) RETURNING id, account_type, balance',
      [userId, accountType, accountNumber, initialDeposit || 0, 'USD']
    );

    const account = result.rows[0];

    res.status(201).json({
      message: 'Account created successfully',
      account: {
        id: account.id,
        type: account.account_type,
        balance: account.balance,
        currency: 'USD'
      }
    });
  } catch (error) {
    console.error('Error creating account:', error);
    res.status(500).json({ error: 'Failed to create account' });
  }
});

/**
 * PUT /api/accounts/:accountId
 * Update account (e.g., close account)
 */
router.put('/:accountId', verifyJWT, async (req, res) => {
  try {
    const { accountId } = req.params;
    const { isActive } = req.body;
    const userId = req.user.userId;

    // Verify ownership
    const ownership = await pool.query(
      'SELECT user_id FROM accounts WHERE id = $1',
      [accountId]
    );

    if (ownership.rows.length === 0 || ownership.rows[0].user_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await pool.query(
      'UPDATE accounts SET is_active = $1, updated_at = NOW() WHERE id = $2',
      [isActive, accountId]
    );

    res.json({ message: 'Account updated successfully' });
  } catch (error) {
    console.error('Error updating account:', error);
    res.status(500).json({ error: 'Failed to update account' });
  }
});

module.exports = router;
