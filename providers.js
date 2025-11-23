/**
 * providers.js
 *
 * AI Provider abstraction layer.
 * Supports Gemini, OpenAI, and Anthropic Claude.
 * All providers return a plain string answer.
 */

const https = require('https');

/**
 * Main entry point for generating AI responses
 * @param {string} provider - "gemini" | "openai" | "claude"
 * @param {string} userPrompt - The actual prompt from Jackbox
 * @param {object} config - Configuration object from config.js
 * @param {boolean} isThriplash - Whether this is a Thriplash round (3 answers)
 * @returns {Promise<string>} - The AI-generated answer
 */
async function generateAIResponse(provider, userPrompt, config, isThriplash = false) {
  const systemMessage = `${config.SYSTEM_INSTRUCTIONS}\n\n${config.SAFETY_GUARDRAILS}`;

  let fullPrompt;

  if (isThriplash) {
    // THRIPLASH: Use special examples and formatting
    fullPrompt = `${config.THRIPLASH_EXAMPLES}

PROMPT FROM JACKBOX:
${userPrompt}`;
  } else {
    // REGULAR: Use standard examples and personality
    const useModerateWeirdness = Math.random() < config.WEIRDNESS_MODERATE_CHANCE;
    const personalityPrompt = config.PERSONALITY_PROMPT +
      (useModerateWeirdness ? '\n\n[MODE: MODERATE WEIRDNESS - Be more creatively unexpected]' : '');

    fullPrompt = `${config.WINNING_EXAMPLES}

${personalityPrompt}

PROMPT FROM JACKBOX:
${userPrompt}`;
  }

  if (config.DEBUG_MODE) {
    console.log(`\n[PROVIDER] Using ${provider}${isThriplash ? ' (THRIPLASH)' : ''}`);
    console.log(`[PROMPT] ${userPrompt}`);
  }

  switch (provider.toLowerCase()) {
    case 'gemini':
      return await callGemini(systemMessage, fullPrompt, config);
    case 'openai':
      return await callOpenAI(systemMessage, fullPrompt, config);
    case 'claude':
      return await callClaude(systemMessage, fullPrompt, config);
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}

/**
 * Call Google Gemini API
 */
async function callGemini(systemMessage, userPrompt, config) {
  const apiKey = config.API_KEYS.gemini;
  if (!apiKey) {
    throw new Error('Gemini API key not found. Set GEMINI_API_KEY environment variable.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.GEMINI_MODEL}:generateContent?key=${apiKey}`;

  const payload = {
    contents: [
      {
        parts: [
          { text: systemMessage },
          { text: userPrompt }
        ]
      }
    ],
    generationConfig: {
      temperature: config.TEMPERATURE,
      maxOutputTokens: config.MAX_TOKENS,
      topP: config.TOP_P,
    }
  };

  const response = await makeHttpsRequest(url, 'POST', payload);

  // Check for successful response
  if (response.candidates && response.candidates[0]?.content?.parts?.[0]?.text) {
    return response.candidates[0].content.parts[0].text.trim();
  }

  // Handle MAX_TOKENS error with partial response
  if (response.candidates && response.candidates[0]?.finishReason === 'MAX_TOKENS') {
    const partialText = response.candidates[0]?.content?.parts?.[0]?.text;
    if (partialText) {
      return partialText.trim();
    }
    throw new Error(`Gemini hit MAX_TOKENS limit. Increase MAX_TOKENS in config.js. Current: ${config.MAX_TOKENS}`);
  }

  throw new Error(`Gemini API error: ${JSON.stringify(response)}`);
}

/**
 * Call OpenAI API (ChatGPT)
 */
async function callOpenAI(systemMessage, userPrompt, config) {
  const apiKey = config.API_KEYS.openai;
  if (!apiKey) {
    throw new Error('OpenAI API key not found. Set OPENAI_API_KEY environment variable.');
  }

  const url = 'https://api.openai.com/v1/chat/completions';

  const payload = {
    model: config.OPENAI_MODEL,
    messages: [
      { role: 'system', content: systemMessage },
      { role: 'user', content: userPrompt }
    ],
    temperature: config.TEMPERATURE,
    max_tokens: config.MAX_TOKENS,
    top_p: config.TOP_P,
    presence_penalty: config.PRESENCE_PENALTY,
    frequency_penalty: config.FREQUENCY_PENALTY,
  };

  const headers = {
    'Authorization': `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };

  const response = await makeHttpsRequest(url, 'POST', payload, headers);

  if (response.choices && response.choices[0]?.message?.content) {
    return response.choices[0].message.content.trim();
  }

  throw new Error(`OpenAI API error: ${JSON.stringify(response)}`);
}

/**
 * Call Anthropic Claude API
 */
async function callClaude(systemMessage, userPrompt, config) {
  const apiKey = config.API_KEYS.claude;
  if (!apiKey) {
    throw new Error('Claude API key not found. Set CLAUDE_API_KEY environment variable.');
  }

  const url = 'https://api.anthropic.com/v1/messages';

  const payload = {
    model: config.CLAUDE_MODEL,
    max_tokens: config.MAX_TOKENS,
    temperature: config.TEMPERATURE,
    top_p: config.TOP_P,
    system: systemMessage,
    messages: [
      { role: 'user', content: userPrompt }
    ]
  };

  const headers = {
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'Content-Type': 'application/json',
  };

  const response = await makeHttpsRequest(url, 'POST', payload, headers);

  if (response.content && response.content[0]?.text) {
    return response.content[0].text.trim();
  }

  throw new Error(`Claude API error: ${JSON.stringify(response)}`);
}

/**
 * Generic HTTPS request helper
 * @param {string} url - Full URL to call
 * @param {string} method - HTTP method
 * @param {object} payload - Request body
 * @param {object} customHeaders - Additional headers
 * @returns {Promise<object>} - Parsed JSON response
 */
function makeHttpsRequest(url, method, payload, customHeaders = {}) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url);
    const body = JSON.stringify(payload);

    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname + urlObj.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        ...customHeaders,
      },
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${data}`));
          }
        } catch (err) {
          reject(new Error(`Failed to parse response: ${data}`));
        }
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.write(body);
    req.end();
  });
}

module.exports = {
  generateAIResponse,
};
