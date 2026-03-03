// ---------------------------------------------------------------------------
// Generic retry with exponential back-off and jitter
// ---------------------------------------------------------------------------
const logger = require('./logger');

/**
 * Retry an async function with exponential back-off.
 *
 * @param {Function} fn           – async function to execute
 * @param {object}   [opts]
 * @param {number}   [opts.maxRetries=3]
 * @param {number}   [opts.baseDelayMs=1000]
 * @param {number}   [opts.maxDelayMs=15000]
 * @param {string}   [opts.label='operation']  – label for log messages
 * @returns {Promise<*>} – resolved value from fn
 */
async function retryWithBackoff(fn, opts = {}) {
  const {
    maxRetries = 3,
    baseDelayMs = 1000,
    maxDelayMs = 15000,
    label = 'operation',
  } = opts;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      // Non-retryable errors → bail immediately
      const status = err.status || err.httpStatus || err?.response?.status;
      if ([400, 401, 403, 404].includes(status)) {
        logger.error(`[retry] ${label} – non-retryable error (${status}): ${err.message}`);
        throw err;
      }

      if (attempt === maxRetries) {
        logger.error(`[retry] ${label} – exhausted ${maxRetries} retries: ${err.message}`);
        throw err;
      }

      // Exponential delay with jitter
      const jitter = Math.random() * 500;
      const delay = Math.min(baseDelayMs * 2 ** attempt + jitter, maxDelayMs);

      logger.warn(
        `[retry] ${label} – attempt ${attempt + 1}/${maxRetries} failed (${err.message}). ` +
          `Retrying in ${Math.round(delay)}ms…`
      );

      await new Promise((r) => setTimeout(r, delay));
    }
  }

  throw lastError; // should never reach here
}

module.exports = { retryWithBackoff };
