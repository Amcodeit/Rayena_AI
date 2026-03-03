// ---------------------------------------------------------------------------
// PromptLog Model – audit trail for every AI API call
// ---------------------------------------------------------------------------
const mongoose = require('mongoose');

const promptLogSchema = new mongoose.Schema(
  {
    module: {
      type: String,
      enum: ['proposal', 'category'],
      required: true,
    },
    promptText: { type: String, required: true },
    responseText: { type: String, default: '' },
    parsedResponse: { type: mongoose.Schema.Types.Mixed },

    model: { type: String, default: '' },
    tokenUsage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
    },
    latencyMs: { type: Number, default: 0 },

    status: {
      type: String,
      enum: ['success', 'error', 'parse_error'],
      default: 'success',
    },
    errorMessage: { type: String, default: '' },

    requestMeta: {
      ip: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

promptLogSchema.index({ module: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('PromptLog', promptLogSchema);
