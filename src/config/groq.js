// ---------------------------------------------------------------------------
// Groq client singleton (Llama 3 via Groq cloud inference)
// ---------------------------------------------------------------------------
const Groq = require('groq-sdk');
const config = require('./environment');

const groq = new Groq({ apiKey: config.groq.apiKey });

module.exports = { groq };
