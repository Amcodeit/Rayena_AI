// ---------------------------------------------------------------------------
// Proposal Model – AI-generated B2B proposals
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const productMixItemSchema = new mongoose.Schema(
  {
    productName: { type: String, required: true },
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    lineTotal: { type: Number, required: true, min: 0 },
    sustainabilityHighlight: { type: String, default: '' },
  },
  { _id: false }
);

const budgetAllocationSchema = new mongoose.Schema(
  {
    productsCost: { type: Number, required: true },
    shipping: { type: Number, default: 0 },
    margin: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    total: { type: Number, required: true },
  },
  { _id: false }
);

const impactSummarySchema = new mongoose.Schema(
  {
    co2Saved: { type: String, default: '' },
    wasteReduced: { type: String, default: '' },
    sustainabilityScore: { type: Number, min: 0, max: 100 },
    narrative: { type: String, default: '' },
  },
  { _id: false }
);

const proposalSchema = new mongoose.Schema(
  {
    clientName: { type: String, required: true, trim: true },
    clientRequirements: { type: String, required: true },
    budget: {
      amount: { type: Number, required: true, min: 0 },
      currency: { type: String, default: 'USD' },
    },

    // AI-generated content
    productMix: [productMixItemSchema],
    budgetAllocation: budgetAllocationSchema,
    costBreakdown: { type: mongoose.Schema.Types.Mixed }, // flexible AI JSON
    impactSummary: impactSummarySchema,

    status: {
      type: String,
      enum: ['draft', 'sent', 'accepted', 'rejected'],
      default: 'draft',
    },

    // Set to true when AI-generated total exceeds the requested budget
    needsReview: { type: Boolean, default: false },

    // AI metadata
    generatedBy: { type: String, default: 'groq' },
    modelVersion: { type: String, default: '' },
    promptLogRef: { type: mongoose.Schema.Types.ObjectId, ref: 'PromptLog' },
  },
  { timestamps: true }
);

proposalSchema.index({ clientName: 1, createdAt: -1 });
proposalSchema.index({ status: 1 });

module.exports = mongoose.model('Proposal', proposalSchema);
