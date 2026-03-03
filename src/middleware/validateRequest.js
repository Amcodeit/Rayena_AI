// ---------------------------------------------------------------------------
// Request validation middleware – uses Joi schemas
// ---------------------------------------------------------------------------
const Joi = require('joi');

/**
 * Factory that returns Express middleware validating `req[property]` against
 * the given Joi schema.
 *
 * @param {Joi.ObjectSchema} schema   – Joi schema
 * @param {'body'|'query'|'params'} property – which part of the request to validate
 */
function validate(schema, property = 'body') {
  return (req, _res, next) => {
    const { error, value } = schema.validate(req[property], {
      abortEarly: false,
      stripUnknown: true,
    });
    if (error) {
      const err = new Error(
        error.details.map((d) => d.message).join('; ')
      );
      err.status = 400;
      err.isValidation = true;
      return next(err);
    }
    req[property] = value; // overwrite with sanitised values
    next();
  };
}

// ===================== Joi schemas =====================

const objectId = Joi.string().regex(/^[0-9a-fA-F]{24}$/, 'valid ObjectId');

const generateProposalSchema = Joi.object({
  clientName: Joi.string().trim().min(1).max(200).required(),
  clientRequirements: Joi.string().trim().min(10).max(5000).required(),
  budget: Joi.object({
    amount: Joi.number().positive().required(),
    currency: Joi.string().valid('USD', 'EUR', 'GBP', 'INR').default('USD'),
  }).required(),
});

const categorizeByIdSchema = Joi.object({
  productId: objectId.required(),
});

const categorizeDirectSchema = Joi.object({
  productName: Joi.string().trim().min(2).max(300).required(),
  productDescription: Joi.string().trim().min(20).max(5000).required(),
});

const bulkCategorizeSchema = Joi.object({
  productIds: Joi.array().items(objectId.required()).min(1).max(50).required(),
});

const createProductSchema = Joi.object({
  name: Joi.string().trim().min(2).max(300).required(),
  description: Joi.string().trim().min(10).max(5000).required(),
  sku: Joi.string().trim().max(50).optional(),
  price: Joi.number().positive().required(),
  currency: Joi.string().valid('USD', 'EUR', 'GBP', 'INR').default('USD'),
  unit: Joi.string().valid('piece', 'kg', 'liter', 'pack', 'set').default('piece'),
  moq: Joi.number().integer().min(1).default(1),
  category: Joi.string().trim().max(100).optional().allow(''),
  subCategory: Joi.string().trim().max(100).optional().allow(''),
  tags: Joi.array().items(Joi.string().trim()).optional(),
  sustainabilityFilters: Joi.object().optional(),
});

const updateProductSchema = createProductSchema.fork(
  ['name', 'description', 'price'],
  (s) => s.optional()
);

const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  category: Joi.string().trim().optional(),
  search: Joi.string().trim().optional(),
  status: Joi.string().valid('draft', 'sent', 'accepted', 'rejected').optional(),
});

module.exports = {
  validate,
  schemas: {
    generateProposal: generateProposalSchema,
    categorizeById: categorizeByIdSchema,
    categorizeDirect: categorizeDirectSchema,
    bulkCategorize: bulkCategorizeSchema,
    createProduct: createProductSchema,
    updateProduct: updateProductSchema,
    pagination: paginationSchema,
  },
};
