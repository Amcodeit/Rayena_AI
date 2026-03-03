// ---------------------------------------------------------------------------
// Category Business Service – orchestrates AI call + validation + DB
// ---------------------------------------------------------------------------
const CategoryAssignment = require('../../models/CategoryAssignment');
const Product = require('../../models/Product');
const { generateCategoryTags } = require('../ai/categoryAIService');
const { PRIMARY_CATEGORIES } = require('../../constants/categories');
const logger = require('../../utils/logger');

/**
 * Categorise a product that already exists in the database.
 *
 * @param {string} productId
 * @param {string} [ip]
 * @returns {Promise<object>} saved CategoryAssignment document
 */
async function categorizeProduct(productId, ip) {
  const product = await Product.findById(productId).lean();
  if (!product) {
    const err = new Error('Product not found');
    err.status = 404;
    throw err;
  }

  const result = await _runCategorization({
    productName: product.name,
    productDescription: product.description,
    ip,
  });

  // Save assignment with product reference
  const assignment = await CategoryAssignment.create({
    product: productId,
    productName: product.name,
    productDescription: product.description,
    ...result.fields,
    promptLogRef: result.promptLogId,
  });

  // Also update the product document with the generated category
  await Product.findByIdAndUpdate(productId, {
    category: result.fields.primaryCategory,
    subCategory: result.fields.subCategory,
    tags: result.fields.seoTags,
    sustainabilityFilters: result.fields.sustainabilityFilters,
  });

  logger.info(
    `[categoryService] Product ${productId} categorised as "${result.fields.primaryCategory}"`
  );

  return assignment.toObject();
}

/**
 * Categorise a product directly from name + description (no DB product required).
 * Stores the assignment but does not link to a Product document.
 *
 * @param {object} params
 * @param {string} params.productName
 * @param {string} params.productDescription
 * @param {string} [params.ip]
 * @returns {Promise<object>} saved CategoryAssignment document
 */
async function categorizeProductDirect({ productName, productDescription, ip }) {
  const result = await _runCategorization({ productName, productDescription, ip });

  const assignment = await CategoryAssignment.create({
    productName,
    productDescription,
    ...result.fields,
    promptLogRef: result.promptLogId,
  });

  logger.info(
    `[categoryService] Direct categorisation: "${productName}" → "${result.fields.primaryCategory}"`
  );

  return assignment.toObject();
}

/**
 * Bulk-categorise multiple products by their IDs.
 *
 * @param {string[]} productIds
 * @param {string}   [ip]
 * @returns {Promise<{ results: object[], errors: object[] }>}
 */
async function bulkCategorize(productIds, ip) {
  const CONCURRENCY = 3; // max simultaneous Groq calls to respect rate limits
  const results = [];
  const errors = [];

  for (let i = 0; i < productIds.length; i += CONCURRENCY) {
    const batch = productIds.slice(i, i + CONCURRENCY);
    const settled = await Promise.allSettled(batch.map((pid) => categorizeProduct(pid, ip)));
    settled.forEach((outcome, idx) => {
      if (outcome.status === 'fulfilled') {
        results.push(outcome.value);
      } else {
        const pid = batch[idx];
        errors.push({ productId: pid, error: outcome.reason?.message || 'Unknown error' });
        logger.error(`[categoryService] Bulk categorization failed for ${pid}: ${outcome.reason?.message}`);
      }
    });
  }

  return { results, errors };
}

/**
 * Get the latest category assignment for a product.
 */
async function getAssignment(productId) {
  const doc = await CategoryAssignment.findOne({ product: productId })
    .sort({ createdAt: -1 })
    .lean();
  if (!doc) {
    const err = new Error('Category assignment not found for this product');
    err.status = 404;
    throw err;
  }
  return doc;
}

// ---- internal helper ----

async function _runCategorization({ productName, productDescription, ip }) {
  const { data: aiResult, promptLogId } = await generateCategoryTags({
    productName,
    productDescription,
    ip,
  });

  // Business rule: validate primaryCategory is in predefined list
  if (!PRIMARY_CATEGORIES.includes(aiResult.primaryCategory)) {
    logger.warn(
      `[categoryService] AI returned unknown category "${aiResult.primaryCategory}". ` +
        `Attempting to match closest or flagging for review.`
    );
    // Try case-insensitive match
    const match = PRIMARY_CATEGORIES.find(
      (c) => c.toLowerCase() === aiResult.primaryCategory.toLowerCase()
    );
    if (match) {
      aiResult.primaryCategory = match;
    }
    // If still no match, keep it but log — human review will catch it via `approved: false`
  }

  return {
    fields: {
      primaryCategory: aiResult.primaryCategory,
      subCategory: aiResult.subCategory || '',
      seoTags: aiResult.seoTags || [],
      sustainabilityFilters: aiResult.sustainabilityFilters || {},
      confidence: aiResult.confidence ?? 0,
      generatedBy: 'groq',
    },
    promptLogId,
  };
}

module.exports = {
  categorizeProduct,
  categorizeProductDirect,
  bulkCategorize,
  getAssignment,
};
