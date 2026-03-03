// ---------------------------------------------------------------------------
// Server entry point – loads env, connects DB, starts Express
// ---------------------------------------------------------------------------

// 1. Load .env BEFORE anything else
require('dotenv').config();

// 2. Validate environment (will crash with clear message if vars are missing)
const config = require('./src/config/environment');

// 3. Boot
const connectDB = require('./src/config/db');
const app = require('./src/app');
const logger = require('./src/utils/logger');

async function start() {
  await connectDB();

  app.listen(config.server.port, () => {
    logger.info(
      `Server running in ${config.server.env} mode on port ${config.server.port}`
    );
    logger.info(`Groq model: ${config.groq.model}`);
  });
}

start().catch((err) => {
  logger.error(`Failed to start server: ${err.message}`);
  process.exit(1);
});
