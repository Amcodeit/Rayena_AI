// ---------------------------------------------------------------------------
// Centralised prompt templates
// ---------------------------------------------------------------------------
const { PRIMARY_CATEGORIES, CATEGORIES } = require('../../constants/categories');
const {
  CERTIFICATIONS,
  MATERIAL_SOURCES,
  CARBON_FOOTPRINTS,
} = require('../../constants/sustainabilityFilters');

// ============================= MODULE 1 =====================================
/**
 * Build the prompt for the B2B Proposal Generator.
 *
 * @param {object}   p
 * @param {string}   p.clientName
 * @param {string}   p.clientRequirements
 * @param {object}   p.budget               – { amount, currency }
 * @param {object[]} p.availableProducts    – product docs from DB
 * @returns {string}
 */
function buildProposalPrompt({ clientName, clientRequirements, budget, availableProducts }) {
  // Compact product list for context (name, price, unit, sustainability highlights)
  const productList = availableProducts
    .map((p) => {
      const filters = [];
      if (p.sustainabilityFilters) {
        if (p.sustainabilityFilters.plasticFree) filters.push('plastic-free');
        if (p.sustainabilityFilters.vegan) filters.push('vegan');
        if (p.sustainabilityFilters.compostable) filters.push('compostable');
        if (p.sustainabilityFilters.recyclable) filters.push('recyclable');
        if (p.sustainabilityFilters.biodegradable) filters.push('biodegradable');
        if (p.sustainabilityFilters.certifications?.length) {
          filters.push(...p.sustainabilityFilters.certifications);
        }
      }
      return `- ${p.name} | ${p.price} ${p.currency || 'USD'}/${p.unit} | MOQ ${p.moq} | ${filters.join(', ') || 'general sustainable'}`;
    })
    .join('\n');

  return `You are an expert B2B sustainability consultant. Generate a detailed procurement proposal.

CLIENT: ${clientName}
REQUIREMENTS: ${clientRequirements}
BUDGET: ${budget.amount} ${budget.currency}

AVAILABLE PRODUCTS:
${productList}

INSTRUCTIONS:
1. Select a sustainable product mix from the available products that best matches the client's requirements.
2. Stay WITHIN the budget limit of ${budget.amount} ${budget.currency}. The total must NOT exceed the budget.
3. Allocate the budget across product costs, estimated shipping (5-8% of product cost), and a reasonable margin (10-15%).
4. Provide a detailed cost breakdown for each selected product.
5. Write an impactful sustainability positioning summary highlighting environmental benefits.
6. Assign a sustainability score (0-100) based on the product mix selected.
7. Estimate CO2 savings and waste reduction in realistic measurable units.

Return a JSON object matching exactly the required schema. Be realistic with quantities and pricing.`;
}

// ============================= MODULE 2 =====================================
/**
 * Build the prompt for the Auto-Category & Tag Generator.
 *
 * @param {object} p
 * @param {string} p.productName
 * @param {string} p.productDescription
 * @returns {string}
 */
function buildCategoryPrompt({ productName, productDescription }) {
  // Build the category reference for the prompt
  const categoryRef = PRIMARY_CATEGORIES.map((cat) => {
    const subs = CATEGORIES[cat].join(', ');
    return `  "${cat}": [${subs}]`;
  }).join('\n');

  return `You are an expert sustainable product cataloger. Analyze the product below and classify it.

PRODUCT NAME: ${productName}
PRODUCT DESCRIPTION: ${productDescription}

PREDEFINED CATEGORIES (you MUST choose primaryCategory from this list):
${categoryRef}

SUSTAINABILITY CERTIFICATIONS reference: ${CERTIFICATIONS.join(', ')}
MATERIAL SOURCE options: ${MATERIAL_SOURCES.join(', ')}
CARBON FOOTPRINT options: ${CARBON_FOOTPRINTS.join(', ')}

INSTRUCTIONS:
1. Assign a primaryCategory from the predefined list above. Choose the single best match.
2. Suggest a subCategory – either one from the sub-categories listed, or a new relevant one.
3. Generate 5-10 SEO-friendly tags relevant to the product for search and discovery.
4. Determine applicable sustainability filters:
   - certifications: list any applicable from the reference list
   - materialSource: choose one from the options
   - carbonFootprint: choose "low", "medium", or "high"
   - endOfLife: describe end-of-life handling (e.g., "recyclable", "compostable", "biodegradable")
   - Boolean flags: plasticFree, vegan, compostable, recyclable, biodegradable, locallySourced
5. Provide a confidence score (0.0 to 1.0) for your categorization.

Return a JSON object matching exactly the required schema. Be accurate and conservative with sustainability claims.`;
}

module.exports = { buildProposalPrompt, buildCategoryPrompt };
