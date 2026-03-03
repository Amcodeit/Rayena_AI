// ---------------------------------------------------------------------------
// CategoryAssignment Model – AI-generated category / tag assignments
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const categoryAssignmentSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },

    // When product is not yet in DB, store raw input
    productName: { type: String, trim: true },
    productDescription: { type: String, trim: true },

    // AI-generated fields
    primaryCategory: { type: String, required: true },
    subCategory: { type: String, default: '' },
    seoTags: [{ type: String }],

    sustainabilityFilters: {
      certifications: [{ type: String }],
      materialSource: { type: String, default: '' },
      carbonFootprint: { type: String, enum: ['low', 'medium', 'high', ''], default: '' },
      endOfLife: { type: String, default: '' },
      plasticFree: { type: Boolean, default: false },
      vegan: { type: Boolean, default: false },
      compostable: { type: Boolean, default: false },
      recyclable: { type: Boolean, default: false },
      biodegradable: { type: Boolean, default: false },
      locallySourced: { type: Boolean, default: false },
    },

    confidence: { type: Number, min: 0, max: 1 },
    approved: { type: Boolean, default: false },

    // AI metadata
    generatedBy: { type: String, default: 'groq' },
    promptLogRef: { type: mongoose.Schema.Types.ObjectId, ref: 'PromptLog' },
  },
  { timestamps: true }
);

categoryAssignmentSchema.index({ product: 1 });
categoryAssignmentSchema.index({ primaryCategory: 1 });

module.exports = mongoose.model('CategoryAssignment', categoryAssignmentSchema);
