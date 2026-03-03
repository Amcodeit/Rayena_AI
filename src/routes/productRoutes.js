// ---------------------------------------------------------------------------
// Product Routes – standard CRUD
// ---------------------------------------------------------------------------
const { Router } = require('express');
const productController = require('../controllers/productController');
const { validate, schemas } = require('../middleware/validateRequest');

const router = Router();

router.post('/', validate(schemas.createProduct), productController.createProduct);
router.get('/', validate(schemas.pagination, 'query'), productController.listProducts);
router.get('/:id', productController.getProduct);
router.put('/:id', validate(schemas.updateProduct), productController.updateProduct);
router.delete('/:id', productController.deleteProduct);

module.exports = router;
