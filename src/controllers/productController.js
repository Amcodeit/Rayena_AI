// ---------------------------------------------------------------------------
// Product Controller – CRUD HTTP layer
// ---------------------------------------------------------------------------
const productService = require('../services/business/productService');

/**
 * POST /api/products
 */
async function createProduct(req, res, next) {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products
 */
async function listProducts(req, res, next) {
  try {
    const result = await productService.listProducts(req.query);
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/products/:id
 */
async function getProduct(req, res, next) {
  try {
    const product = await productService.getProductById(req.params.id);
    if (!product) {
      const err = new Error('Product not found');
      err.status = 404;
      throw err;
    }
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/products/:id
 */
async function updateProduct(req, res, next) {
  try {
    const product = await productService.updateProduct(req.params.id, req.body);
    if (!product) {
      const err = new Error('Product not found');
      err.status = 404;
      throw err;
    }
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/products/:id
 */
async function deleteProduct(req, res, next) {
  try {
    const product = await productService.deleteProduct(req.params.id);
    if (!product) {
      const err = new Error('Product not found');
      err.status = 404;
      throw err;
    }
    res.json({ success: true, message: 'Product deactivated', data: product });
  } catch (err) {
    next(err);
  }
}

module.exports = { createProduct, listProducts, getProduct, updateProduct, deleteProduct };
