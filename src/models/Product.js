// ---------------------------------------------------------------------------
// Product Model – sustainable product catalog
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true, trim: true },
    sku: { type: String, unique: true, sparse: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'USD', enum: ['USD', 'EUR', 'GBP', 'INR'] },
    unit: { type: String, default: 'piece', enum: ['piece', 'kg', 'liter', 'pack', 'set'] },
    moq: { type: Number, default: 1, min: 1 }, // minimum order quantity

    // Category (can be populated by Module 2 AI)
    category: { type: String, default: '' },
    subCategory: { type: String, default: '' },
    tags: [{ type: String }],

    // Sustainability metadata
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

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Full-text search index on name + description
productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ category: 1, subCategory: 1 });
productSchema.index({ tags: 1 });

module.exports = mongoose.model('Product', productSchema);
