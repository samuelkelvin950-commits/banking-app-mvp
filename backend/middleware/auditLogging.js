const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * Log all sensitive operations for audit trail
 */
function auditLog(action, userId, resourceType, resourceId, details, status = 'success') {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    action,
    userId,
    resourceType,
    resourceId,
    details,
    status
  };

  const logFile = path.join(logsDir, `audit-${new Date().toISOString().split('T')[0]}.json`);

  try {
    let logs = [];
    if (fs.existsSync(logFile)) {
      const content = fs.readFileSync(logFile, 'utf8');
      logs = JSON.parse(content);
    }
    
    logs.push(logEntry);
    fs.writeFileSync(logFile, JSON.stringify(logs, null, 2));
  } catch (error) {
    console.error('Audit logging error:', error);
  }
}

/**
 * Middleware to capture request details for logging
 */
function captureAuditInfo(req, res, next) {
  req.auditInfo = {
    ipAddress: req.ip || req.connection.remoteAddress,
    userAgent: req.get('user-agent'),
    timestamp: new Date().toISOString()
  };
  next();
}

/**
 * Log transaction
 */
function logTransaction(userId, transactionId, fromAccount, toAccount, amount, status = 'success') {
  auditLog(
    'TRANSACTION',
    userId,
    'transaction',
    transactionId,
    {
      fromAccount,
      toAccount,
      amount,
      action: 'fund_transfer'
    },
    status
  );
}

/**
 * Log user login
 */
function logLogin(userId, ipAddress, userAgent, status = 'success') {
  auditLog(
    'LOGIN',
    userId,
    'user',
    userId,
    {
      action: 'user_login'
    },
    status
  );
}

module.exports = {
  auditLog,
  captureAuditInfo,
  logTransaction,
  logLogin
};
