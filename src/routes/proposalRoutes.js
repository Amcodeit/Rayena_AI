// ---------------------------------------------------------------------------
// Proposal Routes
// ---------------------------------------------------------------------------
const { Router } = require('express');
const proposalController = require('../controllers/proposalController');
const { validate, schemas } = require('../middleware/validateRequest');
const { aiRateLimiter } = require('../middleware/rateLimiter');

const router = Router();

// AI-powered – generate a new proposal
router.post(
  '/generate',
  aiRateLimiter,
  validate(schemas.generateProposal),
  proposalController.generateProposal
);

// Read endpoints
router.get('/', validate(schemas.pagination, 'query'), proposalController.listProposals);
router.get('/:id', proposalController.getProposal);

module.exports = router;
