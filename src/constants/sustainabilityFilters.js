// ---------------------------------------------------------------------------
// Sustainability filter enum values
// ---------------------------------------------------------------------------

const CERTIFICATIONS = [
  'FSC',
  'Fair Trade Certified',
  'EU Ecolabel',
  'USDA Organic',
  'Cradle to Cradle',
  'B Corp Certified',
  'GOTS',
  'Energy Star',
  'Rainforest Alliance',
  'Carbon Neutral Certified',
];

const MATERIAL_SOURCES = [
  'recycled',
  'organic',
  'upcycled',
  'bio-based',
  'reclaimed',
];

const CARBON_FOOTPRINTS = ['low', 'medium', 'high'];

const END_OF_LIFE = [
  'recyclable',
  'biodegradable',
  'compostable',
  'reusable',
  'non-recyclable',
];

/** Boolean sustainability flags that can be true/false on a product */
const BOOLEAN_FLAGS = [
  'plasticFree',
  'vegan',
  'compostable',
  'recyclable',
  'biodegradable',
  'locallySourced',
];

module.exports = {
  CERTIFICATIONS,
  MATERIAL_SOURCES,
  CARBON_FOOTPRINTS,
  END_OF_LIFE,
  BOOLEAN_FLAGS,
};
