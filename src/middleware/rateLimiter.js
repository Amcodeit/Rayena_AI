// ---------------------------------------------------------------------------
// Rate limiter for AI endpoints
// ---------------------------------------------------------------------------
const rateLimit = require('express-rate-limit');

/**
 * Rate limiter specifically for AI-powered endpoints.
 * 10 requests per minute per IP.
 */
const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      type: 'RATE_LIMIT',
      message: 'Too many AI requests. Please try again in a minute.',
    },
  },
});

module.exports = { aiRateLimiter };
