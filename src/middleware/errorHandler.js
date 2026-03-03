// ---------------------------------------------------------------------------
// Global error handler middleware
// ---------------------------------------------------------------------------
const logger = require('../utils/logger');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  // Determine status code
  const status = err.status || err.statusCode || 500;

  // Build error response
  const response = {
    success: false,
    error: {
      message: err.message || 'Internal Server Error',
    },
  };

  // Add validation details if present
  if (err.isValidation) {
    response.error.type = 'VALIDATION_ERROR';
  }

  // Mongoose validation error
  if (err.name === 'ValidationError' && err.errors) {
    response.error.type = 'VALIDATION_ERROR';
    response.error.details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    response.error.type = 'DUPLICATE_KEY';
    response.error.message = `Duplicate value for: ${Object.keys(err.keyPattern).join(', ')}`;
  }

  // Mongoose bad ObjectId
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    response.error.type = 'INVALID_ID';
    response.error.message = `Invalid ID: ${err.value}`;
  }

  // Add promptLogId if the AI service attached one
  if (err.promptLogId) {
    response.error.promptLogId = err.promptLogId;
  }

  // Log
  if (status >= 500) {
    logger.error(`[errorHandler] ${status} – ${err.message}`, { stack: err.stack });
  } else {
    logger.warn(`[errorHandler] ${status} – ${err.message}`);
  }

  res.status(status).json(response);
}

module.exports = errorHandler;
