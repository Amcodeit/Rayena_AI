// ---------------------------------------------------------------------------
// Express application setup
// ---------------------------------------------------------------------------
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const proposalRoutes = require('./routes/proposalRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// ---- Global middleware ----
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ---- Health check ----
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ---- API routes ----
app.use('/api/proposals', proposalRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);

// ---- 404 handler ----
app.use((_req, res) => {
  res.status(404).json({ success: false, error: { message: 'Route not found' } });
});

// ---- Global error handler (must be last) ----
app.use(errorHandler);

module.exports = app;
