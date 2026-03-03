// ---------------------------------------------------------------------------
// Proposal AI Service – builds prompt, defines schema, calls Groq (Llama 3)
// ---------------------------------------------------------------------------
const { generateStructuredJSON } = require('./groqClient');
const { buildProposalPrompt } = require('./promptTemplates');

/**
 * Groq/Llama response schema for a B2B proposal.
 * Defines the expected JSON shape for structured output.
 */
const PROPOSAL_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    productMix: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          productName: { type: 'string' },
          quantity: { type: 'number' },
          unitPrice: { type: 'number' },
          lineTotal: { type: 'number' },
          sustainabilityHighlight: { type: 'string' },
        },
        required: ['productName', 'quantity', 'unitPrice', 'lineTotal'],
      },
    },
    budgetAllocation: {
      type: 'object',
      properties: {
        productsCost: { type: 'number' },
        shipping: { type: 'number' },
        margin: { type: 'number' },
        tax: { type: 'number' },
        total: { type: 'number' },
      },
      required: ['productsCost', 'shipping', 'margin', 'total'],
    },
    costBreakdown: {
      type: 'object',
      properties: {
        summary: { type: 'string' },
        details: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              item: { type: 'string' },
              cost: { type: 'number' },
              percentage: { type: 'string' },
            },
            required: ['item', 'cost'],
          },
        },
      },
      required: ['summary', 'details'],
    },
    impactSummary: {
      type: 'object',
      properties: {
        co2Saved: { type: 'string' },
        wasteReduced: { type: 'string' },
        sustainabilityScore: { type: 'number' },
        narrative: { type: 'string' },
      },
      required: ['co2Saved', 'wasteReduced', 'sustainabilityScore', 'narrative'],
    },
  },
  required: ['productMix', 'budgetAllocation', 'costBreakdown', 'impactSummary'],
};

/**
 * Generate a B2B proposal via Groq (Llama 3).
 *
 * @param {object}   params
 * @param {string}   params.clientName
 * @param {string}   params.clientRequirements
 * @param {object}   params.budget               – { amount, currency }
 * @param {object[]} params.availableProducts
 * @param {string}   [params.ip]
 * @returns {Promise<{ data: object, promptLogId: string }>}
 */
async function generateProposal({ clientName, clientRequirements, budget, availableProducts, ip }) {
  const promptText = buildProposalPrompt({
    clientName,
    clientRequirements,
    budget,
    availableProducts,
  });

  return generateStructuredJSON({
    promptText,
    responseSchema: PROPOSAL_RESPONSE_SCHEMA,
    module: 'proposal',
    ip,
  });
}

module.exports = { generateProposal, PROPOSAL_RESPONSE_SCHEMA };
