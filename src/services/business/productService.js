// ---------------------------------------------------------------------------
// Product Business Service – CRUD operations
// ---------------------------------------------------------------------------
const Product = require('../../models/Product');

/**
 * Create a new product.
 */
async function createProduct(data) {
  return Product.create(data);
}

/**
 * Get all active products (used by proposal generator to build context).
 */
async function getActiveProducts() {
  return Product.find({ isActive: true }).lean();
}

/**
 * Get a single product by ID.
 */
async function getProductById(id) {
  return Product.findById(id).lean();
}

/**
 * List products with optional pagination.
 */
async function listProducts({ page = 1, limit = 20, category, search } = {}) {
  const filter = { isActive: true };
  if (category) filter.category = category;
  if (search) filter.$text = { $search: search };

  const [docs, total] = await Promise.all([
    Product.find(filter)
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 })
      .lean(),
    Product.countDocuments(filter),
  ]);

  return { products: docs, total, page, totalPages: Math.ceil(total / limit) };
}

/**
 * Update a product by ID.
 */
async function updateProduct(id, data) {
  return Product.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
}

/**
 * Soft-delete: deactivate a product by ID.
 */
async function deleteProduct(id) {
  return Product.findByIdAndUpdate(id, { isActive: false }, { new: true }).lean();
}

module.exports = {
  createProduct,
  getActiveProducts,
  getProductById,
  listProducts,
  updateProduct,
  deleteProduct,
};
