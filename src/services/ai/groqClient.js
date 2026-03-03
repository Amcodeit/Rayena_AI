// ---------------------------------------------------------------------------
// Shared AI client wrapper – Groq (Llama 3) – handles calls, retries, JSON parsing, logging
// ---------------------------------------------------------------------------
const { groq } = require('../../config/groq');
const config = require('../../config/environment');
const PromptLog = require('../../models/PromptLog');
const { retryWithBackoff } = require('../../utils/retryHelper');
const logger = require('../../utils/logger');

/**
 * Call Groq with a prompt and a JSON response schema, returning parsed data.
 *
 * - Uses `response_format: { type: "json_object" }` for guaranteed JSON output.
 * - Injects the expected JSON schema into the system message.
 * - Wraps the call in retry-with-backoff.
 * - Logs prompt + response to the PromptLog collection.
 *
 * @param {object} params
 * @param {string} params.promptText       – full prompt
 * @param {object} params.responseSchema   – JSON Schema describing expected output
 * @param {string} params.module           – "proposal" | "category"
 * @param {string} [params.ip]             – requester IP for logging
 * @returns {Promise<{ data: object, promptLogId: string }>}
 */
async function generateStructuredJSON({ promptText, responseSchema, module: aiModule, ip = '' }) {
  const startTime = Date.now();

  let rawText = '';
  let parsedData = null;
  let logStatus = 'success';
  let errorMessage = '';
  let tokenUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

  // Build the system message with schema instructions
  const systemMessage = `You are an expert AI assistant. You MUST respond ONLY with a valid JSON object that conforms to the following JSON schema. Do NOT include any text outside the JSON object — no explanations, no markdown fences, no commentary.\n\nJSON Schema:\n${JSON.stringify(responseSchema, null, 2)}`;

  try {
    // ---------- Call Groq (with retry) ----------
    const result = await retryWithBackoff(
      async () => {
        const chatCompletion = await groq.chat.completions.create({
          model: config.groq.model,
          messages: [
            { role: 'system', content: systemMessage },
            { role: 'user', content: promptText },
          ],
          response_format: { type: 'json_object' },
          temperature: 0.2,
          max_tokens: 4096,
        }, { timeout: config.groq.timeoutMs });
        return chatCompletion;
      },
      {
        maxRetries: config.groq.maxRetries,
        label: `groq-${aiModule}`,
      }
    );

    rawText = result.choices?.[0]?.message?.content || '';

    // Check finish reason
    const finishReason = result.choices?.[0]?.finish_reason;
    if (finishReason && finishReason !== 'stop') {
      throw new Error(`Groq response incomplete: finish_reason=${finishReason}`);
    }

    // Token usage
    if (result.usage) {
      tokenUsage = {
        promptTokens: result.usage.prompt_tokens || 0,
        completionTokens: result.usage.completion_tokens || 0,
        totalTokens: result.usage.total_tokens || 0,
      };
    }

    // ---------- Parse JSON ----------
    try {
      parsedData = JSON.parse(rawText);
    } catch (parseErr) {
      logStatus = 'parse_error';
      errorMessage = `JSON parse failed: ${parseErr.message}`;
      throw new Error(errorMessage);
    }
  } catch (err) {
    if (logStatus !== 'parse_error') {
      logStatus = 'error';
      errorMessage = err.message;
    }

    // Save the log even on failure, then re-throw
    const latencyMs = Date.now() - startTime;
    const logDoc = await PromptLog.create({
      module: aiModule,
      promptText,
      responseText: rawText,
      parsedResponse: parsedData,
      model: config.groq.model,
      tokenUsage,
      latencyMs,
      status: logStatus,
      errorMessage,
      requestMeta: { ip },
    });

    logger.error(`[groqClient] ${aiModule} call failed (${latencyMs}ms): ${err.message}`);
    err.promptLogId = logDoc._id.toString();
    throw err;
  }

  // ---------- Success – log and return ----------
  const latencyMs = Date.now() - startTime;

  const logDoc = await PromptLog.create({
    module: aiModule,
    promptText,
    responseText: rawText,
    parsedResponse: parsedData,
    model: config.groq.model,
    tokenUsage,
    latencyMs,
    status: 'success',
    requestMeta: { ip },
  });

  logger.info(
    `[groqClient] ${aiModule} call succeeded (${latencyMs}ms, ${tokenUsage.totalTokens} tokens)`
  );

  return { data: parsedData, promptLogId: logDoc._id.toString() };
}

module.exports = { generateStructuredJSON };
