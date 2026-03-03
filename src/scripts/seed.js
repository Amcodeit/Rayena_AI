// ---------------------------------------------------------------------------
// Seed script – populates the products collection with sample eco products
// Usage: npm run seed   OR   node src/scripts/seed.js
// ---------------------------------------------------------------------------
require('dotenv').config();

const mongoose = require('mongoose');
const Product = require('../models/Product');
const config = require('../config/environment');

const MONGODB_URI = config.mongo.uri;

const sampleProducts = [
  {
    name: 'Biodegradable Mailer Bags (Pack of 100)',
    description:
      'Compostable mailing bags made from cornstarch-based PLA. Fully biodegradable within 180 days in commercial composting. Water-resistant and tear-proof. Ideal for e-commerce shipping.',
    sku: 'ECO-PKG-001',
    price: 24.99,
    currency: 'USD',
    unit: 'pack',
    moq: 5,
    category: 'Sustainable Packaging',
    subCategory: 'Compostable Mailers',
    tags: ['biodegradable', 'mailer', 'compostable', 'shipping', 'PLA'],
    sustainabilityFilters: {
      certifications: ['EU Ecolabel'],
      materialSource: 'bio-based',
      carbonFootprint: 'low',
      endOfLife: 'compostable',
      plasticFree: true,
      vegan: true,
      compostable: true,
      recyclable: false,
      biodegradable: true,
      locallySourced: false,
    },
  },
  {
    name: 'Recycled A4 Printer Paper (5000 sheets)',
    description:
      '100% post-consumer recycled A4 paper, 80gsm. FSC certified. Suitable for laser and inkjet printers. Bright white finish despite recycled content.',
    sku: 'ECO-OFF-001',
    price: 34.5,
    currency: 'USD',
    unit: 'pack',
    moq: 2,
    category: 'Eco-Friendly Office Supplies',
    subCategory: 'Recycled Paper Products',
    tags: ['recycled', 'paper', 'A4', 'office', 'FSC', 'printer'],
    sustainabilityFilters: {
      certifications: ['FSC'],
      materialSource: 'recycled',
      carbonFootprint: 'low',
      endOfLife: 'recyclable',
      plasticFree: true,
      vegan: true,
      compostable: false,
      recyclable: true,
      biodegradable: true,
      locallySourced: false,
    },
  },
  {
    name: 'Bamboo Desk Organizer',
    description:
      'Sustainably sourced bamboo desktop organizer with 5 compartments. Holds pens, notes, phone, and small accessories. Natural finish, no chemical coatings.',
    sku: 'ECO-OFF-002',
    price: 18.75,
    currency: 'USD',
    unit: 'piece',
    moq: 10,
    category: 'Eco-Friendly Office Supplies',
    subCategory: 'Eco Desk Accessories',
    tags: ['bamboo', 'desk', 'organizer', 'sustainable', 'office'],
    sustainabilityFilters: {
      certifications: ['FSC'],
      materialSource: 'organic',
      carbonFootprint: 'low',
      endOfLife: 'biodegradable',
      plasticFree: true,
      vegan: true,
      compostable: false,
      recyclable: false,
      biodegradable: true,
      locallySourced: false,
    },
  },
  {
    name: 'Concentrated All-Purpose Cleaner (1L)',
    description:
      'Plant-based concentrated cleaner. Dilutes 1:10 for general cleaning. Free from phosphates, parabens, and synthetic fragrances. Cruelty-free and vegan.',
    sku: 'ECO-CLN-001',
    price: 12.99,
    currency: 'USD',
    unit: 'liter',
    moq: 12,
    category: 'Green Cleaning Products',
    subCategory: 'Concentrated Refills',
    tags: ['cleaner', 'plant-based', 'concentrated', 'vegan', 'eco-friendly'],
    sustainabilityFilters: {
      certifications: ['EU Ecolabel', 'Cradle to Cradle'],
      materialSource: 'bio-based',
      carbonFootprint: 'low',
      endOfLife: 'biodegradable',
      plasticFree: false,
      vegan: true,
      compostable: false,
      recyclable: true,
      biodegradable: true,
      locallySourced: false,
    },
  },
  {
    name: 'Organic Cotton Tote Bags (Pack of 50)',
    description:
      'GOTS certified organic cotton tote bags, 140gsm. Unbleached natural cotton. Ideal for corporate branding and trade shows. Reusable and machine washable.',
    sku: 'ECO-TXT-001',
    price: 89.0,
    currency: 'USD',
    unit: 'pack',
    moq: 2,
    category: 'Sustainable Textiles & Apparel',
    subCategory: 'Organic Cotton Workwear',
    tags: ['organic', 'cotton', 'tote', 'reusable', 'GOTS', 'branding'],
    sustainabilityFilters: {
      certifications: ['GOTS', 'Fair Trade Certified'],
      materialSource: 'organic',
      carbonFootprint: 'low',
      endOfLife: 'biodegradable',
      plasticFree: true,
      vegan: true,
      compostable: true,
      recyclable: false,
      biodegradable: true,
      locallySourced: false,
    },
  },
  {
    name: 'Solar-Powered Desk Lamp',
    description:
      'LED desk lamp with integrated solar panel and USB charging. 3 brightness levels. Made from recycled ABS plastic. 10,000-hour LED lifespan.',
    sku: 'ECO-ENR-001',
    price: 45.0,
    currency: 'USD',
    unit: 'piece',
    moq: 5,
    category: 'Renewable Energy Equipment',
    subCategory: 'Portable Solar Chargers',
    tags: ['solar', 'LED', 'desk lamp', 'energy-efficient', 'USB'],
    sustainabilityFilters: {
      certifications: ['Energy Star'],
      materialSource: 'recycled',
      carbonFootprint: 'low',
      endOfLife: 'recyclable',
      plasticFree: false,
      vegan: true,
      compostable: false,
      recyclable: true,
      biodegradable: false,
      locallySourced: false,
    },
  },
  {
    name: 'Compostable Coffee Cups (Pack of 200)',
    description:
      'Single-wall compostable hot cups made from sustainably sourced paperboard with PLA lining. 12oz capacity. Printed with soy-based ink. Breaks down in commercial composting.',
    sku: 'ECO-PKG-002',
    price: 32.0,
    currency: 'USD',
    unit: 'pack',
    moq: 3,
    category: 'Sustainable Packaging',
    subCategory: 'Paper-Based Packaging',
    tags: ['compostable', 'coffee cups', 'PLA', 'soy ink', 'disposable'],
    sustainabilityFilters: {
      certifications: ['FSC', 'Cradle to Cradle'],
      materialSource: 'bio-based',
      carbonFootprint: 'low',
      endOfLife: 'compostable',
      plasticFree: true,
      vegan: true,
      compostable: true,
      recyclable: false,
      biodegradable: true,
      locallySourced: false,
    },
  },
  {
    name: 'Recycled Polyester Uniform Polo Shirt',
    description:
      'Polo shirt made from 100% recycled PET bottles. Moisture-wicking, breathable. Available in 5 corporate colours. Each shirt repurposes approx. 12 plastic bottles.',
    sku: 'ECO-TXT-002',
    price: 22.5,
    currency: 'USD',
    unit: 'piece',
    moq: 20,
    category: 'Sustainable Textiles & Apparel',
    subCategory: 'Recycled Polyester Uniforms',
    tags: ['recycled', 'polyester', 'polo', 'uniform', 'PET', 'corporate'],
    sustainabilityFilters: {
      certifications: ['GOTS'],
      materialSource: 'recycled',
      carbonFootprint: 'medium',
      endOfLife: 'recyclable',
      plasticFree: false,
      vegan: true,
      compostable: false,
      recyclable: true,
      biodegradable: false,
      locallySourced: false,
    },
  },
  {
    name: 'Zero-Waste Office Starter Kit',
    description:
      'All-in-one kit: bamboo cutlery set, stainless steel water bottle, beeswax food wraps, reusable produce bags, and organic cotton napkins. Perfect for new employee onboarding.',
    sku: 'ECO-WMR-001',
    price: 38.0,
    currency: 'USD',
    unit: 'set',
    moq: 10,
    category: 'Waste Management & Recycling',
    subCategory: 'Zero-Waste Kits',
    tags: ['zero-waste', 'starter kit', 'bamboo', 'reusable', 'onboarding'],
    sustainabilityFilters: {
      certifications: ['B Corp Certified'],
      materialSource: 'organic',
      carbonFootprint: 'low',
      endOfLife: 'reusable',
      plasticFree: true,
      vegan: false,
      compostable: false,
      recyclable: true,
      biodegradable: true,
      locallySourced: true,
    },
  },
  {
    name: 'Bamboo Toothbrush (Pack of 12)',
    description:
      'Biodegradable bamboo handle toothbrushes with charcoal-infused BPA-free nylon bristles. Individually wrapped in recycled kraft paper. Great for hospitality amenities.',
    sku: 'ECO-PCR-001',
    price: 15.99,
    currency: 'USD',
    unit: 'pack',
    moq: 10,
    category: 'Eco Personal Care',
    subCategory: 'Bamboo Toothbrushes',
    tags: ['bamboo', 'toothbrush', 'biodegradable', 'charcoal', 'hospitality'],
    sustainabilityFilters: {
      certifications: ['FSC'],
      materialSource: 'organic',
      carbonFootprint: 'low',
      endOfLife: 'biodegradable',
      plasticFree: true,
      vegan: true,
      compostable: true,
      recyclable: false,
      biodegradable: true,
      locallySourced: false,
    },
  },
  {
    name: 'Low-VOC Interior Wall Paint (5L)',
    description:
      'Premium interior wall paint with near-zero VOC content (<1g/L). Water-based formula. Excellent coverage and durability. EU Ecolabel certified. Available in 20 colours.',
    sku: 'ECO-BLD-001',
    price: 55.0,
    currency: 'USD',
    unit: 'liter',
    moq: 4,
    category: 'Eco Building Materials',
    subCategory: 'Low-VOC Paints',
    tags: ['low-VOC', 'paint', 'interior', 'water-based', 'EU Ecolabel'],
    sustainabilityFilters: {
      certifications: ['EU Ecolabel', 'Cradle to Cradle'],
      materialSource: 'bio-based',
      carbonFootprint: 'medium',
      endOfLife: 'non-recyclable',
      plasticFree: false,
      vegan: true,
      compostable: false,
      recyclable: false,
      biodegradable: false,
      locallySourced: true,
    },
  },
  {
    name: 'Office Composting Bin (20L)',
    description:
      'Indoor countertop compost bin with activated charcoal filter to eliminate odours. Made from recycled stainless steel. Handles organic waste for small offices.',
    sku: 'ECO-WMR-002',
    price: 42.0,
    currency: 'USD',
    unit: 'piece',
    moq: 5,
    category: 'Waste Management & Recycling',
    subCategory: 'Composters',
    tags: ['compost', 'bin', 'office', 'stainless steel', 'odour-free'],
    sustainabilityFilters: {
      certifications: [],
      materialSource: 'recycled',
      carbonFootprint: 'low',
      endOfLife: 'recyclable',
      plasticFree: true,
      vegan: true,
      compostable: false,
      recyclable: true,
      biodegradable: false,
      locallySourced: false,
    },
  },
  {
    name: 'Fair-Trade Organic Coffee Beans (1kg)',
    description:
      'Single-origin Arabica beans from Rainforest Alliance certified farms in Colombia. Fair-trade premium supports local farming cooperatives. Medium roast, whole bean.',
    sku: 'ECO-FTF-001',
    price: 18.0,
    currency: 'USD',
    unit: 'kg',
    moq: 5,
    category: 'Organic & Fair Trade Food',
    subCategory: 'Fair-Trade Coffee & Tea',
    tags: ['fair-trade', 'organic', 'coffee', 'Arabica', 'Rainforest Alliance'],
    sustainabilityFilters: {
      certifications: ['Fair Trade Certified', 'Rainforest Alliance', 'USDA Organic'],
      materialSource: 'organic',
      carbonFootprint: 'medium',
      endOfLife: 'compostable',
      plasticFree: true,
      vegan: true,
      compostable: true,
      recyclable: false,
      biodegradable: true,
      locallySourced: false,
    },
  },
  {
    name: 'Refillable Hand Soap Dispenser + 3 Refills',
    description:
      'Stainless steel wall-mounted soap dispenser with 3 plant-based hand soap concentrate refill pods. Each pod makes 250ml of soap. Reduces plastic waste by 90%.',
    sku: 'ECO-PCR-002',
    price: 28.5,
    currency: 'USD',
    unit: 'set',
    moq: 10,
    category: 'Eco Personal Care',
    subCategory: 'Refillable Soap Dispensers',
    tags: ['refillable', 'soap', 'dispenser', 'plant-based', 'zero-waste'],
    sustainabilityFilters: {
      certifications: ['Cradle to Cradle'],
      materialSource: 'recycled',
      carbonFootprint: 'low',
      endOfLife: 'reusable',
      plasticFree: true,
      vegan: true,
      compostable: false,
      recyclable: true,
      biodegradable: false,
      locallySourced: false,
    },
  },
  {
    name: 'Mushroom Packaging Inserts (Pack of 50)',
    description:
      'Custom-mouldable packaging inserts grown from agricultural waste and mycelium. Replaces styrofoam. Fully compostable in home compost within 45 days.',
    sku: 'ECO-PKG-003',
    price: 62.0,
    currency: 'USD',
    unit: 'pack',
    moq: 2,
    category: 'Sustainable Packaging',
    subCategory: 'Mushroom Packaging',
    tags: ['mushroom', 'mycelium', 'packaging', 'compostable', 'styrofoam-alternative'],
    sustainabilityFilters: {
      certifications: ['Cradle to Cradle'],
      materialSource: 'bio-based',
      carbonFootprint: 'low',
      endOfLife: 'compostable',
      plasticFree: true,
      vegan: true,
      compostable: true,
      recyclable: false,
      biodegradable: true,
      locallySourced: true,
    },
  },
];

async function seed() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing products
    await Product.deleteMany({});
    console.log('Cleared existing products');

    // Insert seed data
    const result = await Product.insertMany(sampleProducts);
    console.log(`Seeded ${result.length} products successfully`);

    // Print summary
    result.forEach((p) => {
      console.log(`  ✓ ${p.sku} – ${p.name} ($${p.price}/${p.unit})`);
    });
  } catch (err) {
    console.error('Seed failed:', err.message);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

seed();
