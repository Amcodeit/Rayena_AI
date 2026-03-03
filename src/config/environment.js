// ---------------------------------------------------------------------------
// Environment configuration – validates and exports a frozen config object.
// Must be imported BEFORE any other module that reads config values.
// ---------------------------------------------------------------------------
const { cleanEnv, str, port, num } = require('envalid');

// dotenv is loaded once in server.js before this module is required,
// so process.env already contains .env values at this point.

const env = cleanEnv(process.env, {
  GROQ_API_KEY: str({ desc: 'Groq API key' }),
  GROQ_MODEL: str({ default: 'llama-3.3-70b-versatile', desc: 'Groq model name' }),
  MONGODB_URI: str({ default: 'mongodb://localhost:27017/eco-catalog' }),
  PORT: port({ default: 3000 }),
  NODE_ENV: str({ choices: ['development', 'production', 'test'], default: 'development' }),
  LOG_LEVEL: str({ default: 'info' }),
  GROQ_MAX_RETRIES: num({ default: 3 }),
  GROQ_TIMEOUT_MS: num({ default: 30000 }),
});

const config = Object.freeze({
  groq: {
    apiKey: env.GROQ_API_KEY,
    model: env.GROQ_MODEL,
    maxRetries: env.GROQ_MAX_RETRIES,
    timeoutMs: env.GROQ_TIMEOUT_MS,
  },
  mongo: {
    uri: env.MONGODB_URI,
  },
  server: {
    port: env.PORT,
    env: env.NODE_ENV,
  },
  log: {
    level: env.LOG_LEVEL,
  },
});

module.exports = config;
