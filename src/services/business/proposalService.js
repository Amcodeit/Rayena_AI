// ---------------------------------------------------------------------------
// Proposal Business Service – orchestrates AI call + business rules + DB
// ---------------------------------------------------------------------------
const Proposal = require('../../models/Proposal');
const { getActiveProducts } = require('./productService');
const { generateProposal } = require('../ai/proposalAIService');
const config = require('../../config/environment');
const logger = require('../../utils/logger');

/**
 * Create a new AI-generated B2B proposal.
 *
 * Business rules enforced:
 *  - At least 1 active product must exist in the catalog
 *  - AI-generated total must not exceed the client's budget
 *
 * @param {object} params
 * @param {string} params.clientName
 * @param {string} params.clientRequirements
 * @param {object} params.budget              – { amount, currency }
 * @param {string} [params.ip]
 * @returns {Promise<object>} saved Proposal document
 */
async function createProposal({ clientName, clientRequirements, budget, ip }) {
  // 1. Fetch active products for AI context
  const products = await getActiveProducts();
  if (!products.length) {
    const err = new Error('No active products in catalog. Seed products first.');
    err.status = 400;
    throw err;
  }

  // 2. Call AI service
  const { data: aiResult, promptLogId } = await generateProposal({
    clientName,
    clientRequirements,
    budget,
    availableProducts: products,
    ip,
  });

  // 3. Business rule: total must not exceed budget (2% tolerance for rounding)
  const aiTotal = aiResult.budgetAllocation?.total || 0;
  const needsReview = aiTotal > budget.amount * 1.02;
  if (needsReview) {
    logger.warn(
      `[proposalService] AI total (${aiTotal}) exceeds budget (${budget.amount}). Flagging for review.`
    );
  }

  // 4. Persist the proposal
  const proposal = await Proposal.create({
    clientName,
    clientRequirements,
    budget,
    productMix: aiResult.productMix || [],
    budgetAllocation: aiResult.budgetAllocation || {},
    costBreakdown: aiResult.costBreakdown || {},
    impactSummary: aiResult.impactSummary || {},
    status: 'draft',
    needsReview,
    generatedBy: 'groq',
    modelVersion: config.groq.model,
    promptLogRef: promptLogId,
  });

  logger.info(`[proposalService] Proposal ${proposal._id} created for ${clientName}`);
  return proposal.toObject();
}

/**
 * Get a proposal by ID.
 */
async function getProposalById(id) {
  const doc = await Proposal.findById(id).lean();
  if (!doc) {
    const err = new Error('Proposal not found');
    err.status = 404;
    throw err;
  }
  return doc;
}

/**
 * List proposals with pagination.
 */
async function listProposals({ page = 1, limit = 10, status } = {}) {
  const filter = {};
  if (status) filter.status = status;

  const [docs, total] = await Promise.all([
    Proposal.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Proposal.countDocuments(filter),
  ]);

  return { proposals: docs, total, page, totalPages: Math.ceil(total / limit) };
}

module.exports = { createProposal, getProposalById, listProposals };
