// ---------------------------------------------------------------------------
// Category Controller – thin HTTP layer
// ---------------------------------------------------------------------------
const categoryService = require('../services/business/categoryService');

/**
 * POST /api/categories/generate
 * Body: { productId }
 */
async function categorizeById(req, res, next) {
  try {
    const ip = req.ip || '';
    const assignment = await categoryService.categorizeProduct(req.body.productId, ip);
    res.status(201).json({ success: true, data: assignment });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/categories/generate-direct
 * Body: { productName, productDescription }
 */
async function categorizeDirect(req, res, next) {
  try {
    const { productName, productDescription } = req.body;
    const ip = req.ip || '';
    const assignment = await categoryService.categorizeProductDirect({
      productName,
      productDescription,
      ip,
    });
    res.status(201).json({ success: true, data: assignment });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/categories/bulk-generate
 * Body: { productIds: [...] }
 */
async function bulkCategorize(req, res, next) {
  try {
    const ip = req.ip || '';
    const { results, errors } = await categoryService.bulkCategorize(
      req.body.productIds,
      ip
    );
    res.status(201).json({
      success: true,
      data: { results, errors, totalProcessed: results.length, totalFailed: errors.length },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/categories/assignments/:productId
 */
async function getAssignment(req, res, next) {
  try {
    const assignment = await categoryService.getAssignment(req.params.productId);
    res.json({ success: true, data: assignment });
  } catch (err) {
    next(err);
  }
}

module.exports = { categorizeById, categorizeDirect, bulkCategorize, getAssignment };
