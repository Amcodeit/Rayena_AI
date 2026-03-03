// ---------------------------------------------------------------------------
// Category Routes
// ---------------------------------------------------------------------------
const { Router } = require('express');
const categoryController = require('../controllers/categoryController');
const { validate, schemas } = require('../middleware/validateRequest');
const { aiRateLimiter } = require('../middleware/rateLimiter');

const router = Router();

// AI-powered – categorise by product ID (product must exist in DB)
router.post(
  '/generate',
  aiRateLimiter,
  validate(schemas.categorizeById),
  categoryController.categorizeById
);

// AI-powered – categorise from raw name + description (no DB product needed)
router.post(
  '/generate-direct',
  aiRateLimiter,
  validate(schemas.categorizeDirect),
  categoryController.categorizeDirect
);

// AI-powered – bulk categorise
router.post(
  '/bulk-generate',
  aiRateLimiter,
  validate(schemas.bulkCategorize),
  categoryController.bulkCategorize
);

// Read – get assignment for a product
router.get('/assignments/:productId', categoryController.getAssignment);

module.exports = router;
