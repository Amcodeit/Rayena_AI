// ---------------------------------------------------------------------------
// Category AI Service – builds prompt, defines schema, calls Groq (Llama 3)
// ---------------------------------------------------------------------------
const { generateStructuredJSON } = require('./groqClient');
const { buildCategoryPrompt } = require('./promptTemplates');

/**
 * Groq/Llama response schema for auto-categorisation.
 */
const CATEGORY_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    primaryCategory: { type: 'string' },
    subCategory: { type: 'string' },
    seoTags: {
      type: 'array',
      items: { type: 'string' },
    },
    sustainabilityFilters: {
      type: 'object',
      properties: {
        certifications: {
          type: 'array',
          items: { type: 'string' },
        },
        materialSource: { type: 'string' },
        carbonFootprint: { type: 'string' },
        endOfLife: { type: 'string' },
        plasticFree: { type: 'boolean' },
        vegan: { type: 'boolean' },
        compostable: { type: 'boolean' },
        recyclable: { type: 'boolean' },
        biodegradable: { type: 'boolean' },
        locallySourced: { type: 'boolean' },
      },
      required: [
        'certifications',
        'materialSource',
        'carbonFootprint',
        'endOfLife',
        'plasticFree',
        'vegan',
        'compostable',
        'recyclable',
        'biodegradable',
        'locallySourced',
      ],
    },
    confidence: { type: 'number' },
  },
  required: ['primaryCategory', 'subCategory', 'seoTags', 'sustainabilityFilters', 'confidence'],
};

/**
 * Generate category tags for a product via Groq (Llama 3).
 *
 * @param {object} params
 * @param {string} params.productName
 * @param {string} params.productDescription
 * @param {string} [params.ip]
 * @returns {Promise<{ data: object, promptLogId: string }>}
 */
async function generateCategoryTags({ productName, productDescription, ip }) {
  const promptText = buildCategoryPrompt({ productName, productDescription });

  return generateStructuredJSON({
    promptText,
    responseSchema: CATEGORY_RESPONSE_SCHEMA,
    module: 'category',
    ip,
  });
}

module.exports = { generateCategoryTags, CATEGORY_RESPONSE_SCHEMA };
