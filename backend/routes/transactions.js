const express = require('express');
const { Pool } = require('pg');
const { verifyJWT } = require('../middleware/auth');
const { transactionLimiter } = require('../middleware/rateLimiting');
const { logTransaction } = require('../middleware/auditLogging');

const router = express.Router();
const pool = new Pool();

/**
 * GET /api/transactions
 * Get transaction history for user
 */
router.get('/', verifyJWT, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { startDate, endDate, limit = 20, offset = 0 } = req.query;

    let query = `
      SELECT t.id, t.from_account_id, t.to_account_id, t.amount, t.transaction_type, t.status, t.description, t.created_at
      FROM transactions t
      JOIN accounts a ON (a.id = t.from_account_id OR a.id = t.to_account_id)
      WHERE a.user_id = $1
    `;
    
    const params = [userId];

    if (startDate) {
      query += ` AND t.created_at >= $${params.length + 1}`;
      params.push(startDate);
    }

    if (endDate) {
      query += ` AND t.created_at <= $${params.length + 1}`;
      params.push(endDate);
    }

    query += ` ORDER BY t.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      transactions: result.rows,
      total: result.rows.length
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

/**
 * POST /api/transactions/transfer
 * Transfer money between accounts
 */
router.post('/transfer', verifyJWT, transactionLimiter, async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { fromAccountId, toAccountId, amount, description } = req.body;
    const userId = req.user.userId;

    // Validate input
    if (!fromAccountId || !toAccountId || !amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid transaction details' });
    }

    await client.query('BEGIN');

    // Verify from account ownership
    const fromAccount = await client.query(
      'SELECT balance, user_id FROM accounts WHERE id = $1',
      [fromAccountId]
    );

    if (fromAccount.rows.length === 0 || fromAccount.rows[0].user_id !== userId) {
      await client.query('ROLLBACK');
      return res.status(403).json({ error: 'Unauthorized access to account' });
    }

    // Check sufficient balance
    if (fromAccount.rows[0].balance < amount) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Verify to account exists
    const toAccount = await client.query(
      'SELECT id FROM accounts WHERE id = $1',
      [toAccountId]
    );

    if (toAccount.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Recipient account not found' });
    }

    // Create transaction record
    const transactionResult = await client.query(
      'INSERT INTO transactions (from_account_id, to_account_id, amount, transaction_type, status, description) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
      [fromAccountId, toAccountId, amount, 'transfer', 'completed', description]
    );

    const transactionId = transactionResult.rows[0].id;

    // Update account balances
    await client.query(
      'UPDATE accounts SET balance = balance - $1, updated_at = NOW() WHERE id = $2',
      [amount, fromAccountId]
    );

    await client.query(
      'UPDATE accounts SET balance = balance + $1, updated_at = NOW() WHERE id = $2',
      [amount, toAccountId]
    );

    await client.query('COMMIT');

    // Log transaction
    logTransaction(userId, transactionId, fromAccountId, toAccountId, amount, 'success');

    res.status(201).json({
      message: 'Transfer successful',
      transaction: {
        id: transactionId,
        amount,
        status: 'completed'
      }
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Transfer error:', error);
    logTransaction(req.user.userId, null, req.body.fromAccountId, req.body.toAccountId, req.body.amount, 'failed');
    res.status(500).json({ error: 'Transfer failed' });
  } finally {
    client.release();
  }
});

module.exports = router;
