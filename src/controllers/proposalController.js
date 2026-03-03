// ---------------------------------------------------------------------------
// Proposal Controller – thin HTTP layer
// ---------------------------------------------------------------------------
const proposalService = require('../services/business/proposalService');

/**
 * POST /api/proposals/generate
 */
async function generateProposal(req, res, next) {
  try {
    const { clientName, clientRequirements, budget } = req.body;
    const ip = req.ip || req.connection?.remoteAddress || '';

    const proposal = await proposalService.createProposal({
      clientName,
      clientRequirements,
      budget,
      ip,
    });

    res.status(201).json({ success: true, data: proposal });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/proposals/:id
 */
async function getProposal(req, res, next) {
  try {
    const proposal = await proposalService.getProposalById(req.params.id);
    res.json({ success: true, data: proposal });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/proposals
 */
async function listProposals(req, res, next) {
  try {
    const result = await proposalService.listProposals(req.query);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

module.exports = { generateProposal, getProposal, listProposals };
