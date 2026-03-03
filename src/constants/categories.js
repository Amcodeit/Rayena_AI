// ---------------------------------------------------------------------------
// Predefined product categories for sustainable / eco-friendly B2B catalog
// ---------------------------------------------------------------------------

const CATEGORIES = {
  'Sustainable Packaging': [
    'Biodegradable Wraps',
    'Compostable Mailers',
    'Recycled Cardboard',
    'Mushroom Packaging',
    'Paper-Based Packaging',
    'Reusable Containers',
  ],
  'Eco-Friendly Office Supplies': [
    'Recycled Paper Products',
    'Refillable Writing Instruments',
    'Plant-Based Ink Cartridges',
    'Sustainable Stationery',
    'Eco Desk Accessories',
  ],
  'Green Cleaning Products': [
    'Bio-Enzymatic Cleaners',
    'Concentrated Refills',
    'Plastic-Free Sponges',
    'Natural Disinfectants',
    'Eco Laundry Products',
  ],
  'Renewable Energy Equipment': [
    'Solar Panels',
    'Wind Micro-Turbines',
    'Energy Monitors',
    'Portable Solar Chargers',
    'Battery Storage Systems',
  ],
  'Sustainable Textiles & Apparel': [
    'Organic Cotton Workwear',
    'Hemp Fabric',
    'Recycled Polyester Uniforms',
    'Bamboo Fiber Textiles',
    'Natural Dye Products',
  ],
  'Eco Building Materials': [
    'Bamboo Flooring',
    'Recycled Insulation',
    'Low-VOC Paints',
    'Reclaimed Wood',
    'Green Roofing',
  ],
  'Water Conservation': [
    'Low-Flow Fixtures',
    'Rainwater Harvesting',
    'Greywater Systems',
    'Water Filtration',
    'Drip Irrigation Kits',
  ],
  'Organic & Fair Trade Food': [
    'Organic Bulk Ingredients',
    'Fair-Trade Coffee & Tea',
    'Plant-Based Alternatives',
    'Sustainable Snacks',
    'Eco Food Packaging',
  ],
  'Waste Management & Recycling': [
    'Composters',
    'Sorting Bins',
    'Upcycled Products',
    'Recycling Equipment',
    'Zero-Waste Kits',
  ],
  'Sustainable Electronics': [
    'Refurbished Devices',
    'Energy-Efficient Appliances',
    'E-Waste Recycling Kits',
    'Solar-Powered Gadgets',
    'Eco Phone Accessories',
  ],
  'Eco Personal Care': [
    'Bamboo Toothbrushes',
    'Refillable Soap Dispensers',
    'Zero-Waste Hygiene Kits',
    'Natural Skincare',
    'Biodegradable Wipes',
  ],
  'Green Transportation': [
    'EV Charging Equipment',
    'Cargo Bikes',
    'Carbon-Offset Logistics',
    'Electric Scooters',
    'Bike Accessories',
  ],
  'Sustainable Agriculture': [
    'Organic Fertilizers',
    'Drip Irrigation',
    'Biodegradable Mulch',
    'Seed Banks',
    'Soil Testing Kits',
  ],
  'Carbon Offset & ESG Services': [
    'Carbon Credits',
    'ESG Reporting Tools',
    'Sustainability Consulting',
    'Green Certifications',
    'Impact Measurement',
  ],
};

/** Flat array of primary category names */
const PRIMARY_CATEGORIES = Object.keys(CATEGORIES);

/**
 * Get sub-categories for a given primary category.
 * @param {string} primary
 * @returns {string[]}
 */
const getSubCategories = (primary) => CATEGORIES[primary] || [];

module.exports = { CATEGORIES, PRIMARY_CATEGORIES, getSubCategories };
