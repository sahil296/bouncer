const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const { getClientIp } = require('../utils/ip');

// FR4: per-IP login limit -> HTTP 429.
const loginLimiter = rateLimit({
  windowMs: env.loginWindowMin * 60 * 1000,
  limit: env.loginLimit,
  keyGenerator: getClientIp,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).render('error', { status: 429, message: 'Too many login attempts. Try again later.' }),
});

module.exports = { loginLimiter };
