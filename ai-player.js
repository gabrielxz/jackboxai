#!/usr/bin/env node

/**
 * ============================================================================
 *                          JACKBOX AI PLAYER
 * ============================================================================
 *
 * A Node.js + Playwright automation system that allows an AI agent to play
 * Jackbox Games (starting with Quiplash) as a live "NPC player."
 *
 * FEATURES:
 * - Multi-provider support (Gemini, Claude, ChatGPT)
 * - Runtime provider switching
 * - Personality-driven humor optimized for winning
 * - Automatic prompt detection and answer submission
 * - Debouncing to prevent duplicate answers
 *
 * ============================================================================
 *                              INSTALLATION
 * ============================================================================
 *
 * 1. Install Node.js (v18 or higher recommended)
 * 2. Install dependencies:
 *
 *    npm init -y
 *    npm install playwright
 *    npx playwright install chromium
 *
 * ============================================================================
 *                              CONFIGURATION
 * ============================================================================
 *
 * Set environment variables for API keys and settings:
 *
 *    export GEMINI_API_KEY="your-gemini-key"
 *    export OPENAI_API_KEY="your-openai-key"
 *    export CLAUDE_API_KEY="your-claude-key"
 *    export ROOM_CODE="ABCD"
 *    export PLAYER_NAME="AI_Bot"
 *
 * Or create a .env file and load it with a library like 'dotenv'.
 *
 * ============================================================================
 *                              USAGE
 * ============================================================================
 *
 * Run with a specific provider (auto mode):
 *
 *    node ai-player.js --provider=gemini
 *    node ai-player.js --provider=claude
 *    node ai-player.js --provider=openai
 *
 * Run in multi-AI selection mode:
 *
 *    node ai-player.js --mode=select
 *
 * This generates answers from all three AI providers and lets you choose!
 *
 * Run with custom room code and name:
 *
 *    ROOM_CODE=WXYZ PLAYER_NAME=CleverBot node ai-player.js --provider=gemini
 *
 * ============================================================================
 *                              HOW IT WORKS
 * ============================================================================
 *
 * 1. Launches a Chromium browser via Playwright
 * 2. Navigates to https://jackbox.tv
 * 3. Joins the game room with provided room code and player name
 * 4. Polls the DOM every second for new game prompts
 * 5. When a new prompt is detected:
 *    - Extracts the prompt text
 *    - Calls the configured AI provider (Gemini/Claude/OpenAI)
 *    - Generates a clever, funny answer based on personality rules
 *    - Types the answer into the input field
 *    - Submits the answer
 * 6. Continues until manually stopped (Ctrl+C)
 *
 * ============================================================================
 */

// Load environment variables from .env file if it exists
require('./load-env');

const { chromium } = require('playwright');
const config = require('./config');
const { generateAIResponse } = require('./providers');

// ============================================================================
// GLOBAL STATE
// ============================================================================
let lastSeenPrompt = null;
let isProcessing = false;

// ============================================================================
// COMMAND-LINE ARGUMENT PARSING
// ============================================================================
function parseArgs() {
  const args = process.argv.slice(2);
  const parsedArgs = {};

  args.forEach(arg => {
    if (arg.startsWith('--provider=')) {
      parsedArgs.provider = arg.split('=')[1];
    } else if (arg.startsWith('--mode=')) {
      parsedArgs.mode = arg.split('=')[1];
    }
  });

  return parsedArgs;
}

// ============================================================================
// MAIN FUNCTION
// ============================================================================
async function main() {
  const args = parseArgs();
  const provider = args.provider || config.PROVIDER;
  const mode = args.mode || 'auto'; // 'auto' or 'select'

  console.log('============================================================');
  console.log('              JACKBOX AI PLAYER - STARTING');
  console.log('============================================================');
  console.log(`Mode:         ${mode === 'select' ? 'MULTI-AI SELECTION' : 'AUTO (' + provider + ')'}`);
  console.log(`Room Code:    ${config.ROOM_CODE}`);
  console.log(`Player Name:  ${config.PLAYER_NAME}`);
  console.log(`Debug Mode:   ${config.DEBUG_MODE}`);
  console.log('============================================================\n');

  // Validate API keys based on mode
  if (mode === 'select') {
    // Check all three API keys for select mode
    const missingKeys = [];
    if (!config.API_KEYS.gemini) missingKeys.push('GEMINI_API_KEY');
    if (!config.API_KEYS.openai) missingKeys.push('OPENAI_API_KEY');
    if (!config.API_KEYS.claude) missingKeys.push('CLAUDE_API_KEY');

    if (missingKeys.length > 0) {
      console.error(`ERROR: Multi-AI selection mode requires all three API keys.`);
      console.error(`Missing: ${missingKeys.join(', ')}`);
      console.error(`Please set these environment variables.`);
      process.exit(1);
    }
  } else {
    // Check single provider key for auto mode
    const apiKey = config.API_KEYS[provider.toLowerCase()];
    if (!apiKey) {
      console.error(`ERROR: API key not found for provider "${provider}"`);
      console.error(`Please set the ${provider.toUpperCase()}_API_KEY environment variable.`);
      process.exit(1);
    }
  }

  // Launch browser
  const browser = await chromium.launch({
    headless: false, // Set to true for headless mode
    slowMo: 50, // Slow down actions for visibility
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });

  const page = await context.newPage();

  try {
    // Navigate to Jackbox.tv
    console.log('[BROWSER] Navigating to Jackbox.tv...');
    await page.goto(config.JACKBOX_URL, { waitUntil: 'networkidle' });

    // Join the room
    await joinRoom(page, config.ROOM_CODE, config.PLAYER_NAME);

    console.log('\n[AI PLAYER] Waiting for game prompts...\n');

    // Start the main game loop
    await gameLoop(page, provider, mode);

  } catch (error) {
    console.error('[ERROR]', error);
  } finally {
    // Clean up
    await browser.close();
  }
}

// ============================================================================
// JOIN ROOM
// ============================================================================
async function joinRoom(page, roomCode, playerName) {
  console.log('[JOIN] Entering room code and player name...');

  try {
    // Wait for room code input
    await page.waitForSelector(config.SELECTORS.roomCodeInput, { timeout: 10000 });
    await page.fill(config.SELECTORS.roomCodeInput, roomCode);

    if (config.DEBUG_MODE) {
      console.log(`[JOIN] Entered room code: ${roomCode}`);
    }

    // Wait a moment for the UI to update
    await page.waitForTimeout(500);

    // Look for the name input or join button
    try {
      await page.waitForSelector(config.SELECTORS.nameInput, { timeout: 5000 });
      await page.fill(config.SELECTORS.nameInput, playerName);

      if (config.DEBUG_MODE) {
        console.log(`[JOIN] Entered player name: ${playerName}`);
      }
    } catch (err) {
      // Name input might not be required or might appear after clicking join
      console.log('[JOIN] Name input not found or not required yet');
    }

    // Click join button
    await page.waitForSelector(config.SELECTORS.joinButton, { timeout: 5000 });
    await page.click(config.SELECTORS.joinButton);

    console.log('[JOIN] Clicked join button');

    // Wait for the game lobby to load
    await page.waitForTimeout(2000);

    // Try to enter name again if the prompt appears
    try {
      const nameInputVisible = await page.isVisible(config.SELECTORS.nameInput);
      if (nameInputVisible) {
        await page.fill(config.SELECTORS.nameInput, playerName);
        await page.press(config.SELECTORS.nameInput, 'Enter');
        console.log('[JOIN] Entered player name after join');
      }
    } catch (err) {
      // Name input not needed
    }

    console.log('[JOIN] Successfully joined the room!\n');

  } catch (error) {
    console.error('[JOIN ERROR] Failed to join room:', error.message);
    console.log('[JOIN ERROR] You may need to manually join the room or adjust selectors.');
    console.log('[JOIN ERROR] Continuing anyway...\n');
  }
}

// ============================================================================
// TIMEOUT WRAPPER
// ============================================================================
function withTimeout(promise, timeoutMs, providerName) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${providerName} timed out after ${timeoutMs/1000}s`)), timeoutMs)
    )
  ]);
}

// ============================================================================
// PARALLEL AI GENERATION (for select mode)
// ============================================================================
async function generateAllAnswers(prompt, isThriplashRound = false) {
  const mode = isThriplashRound ? 'THRIPLASH' : 'standard';
  const TIMEOUT_MS = 38000; // 38 seconds
  console.log(`[MULTI-AI] Generating ${mode} answers from all providers (38s timeout)...\n`);

  // Generate from all three providers in parallel with timeout
  const results = await Promise.allSettled([
    withTimeout(
      generateAIResponse('gemini', prompt, config, isThriplashRound).then(answer => ({ provider: 'Gemini', answer })),
      TIMEOUT_MS,
      'Gemini'
    ),
    withTimeout(
      generateAIResponse('claude', prompt, config, isThriplashRound).then(answer => ({ provider: 'Claude', answer })),
      TIMEOUT_MS,
      'Claude'
    ),
    withTimeout(
      generateAIResponse('openai', prompt, config, isThriplashRound).then(answer => ({ provider: 'OpenAI', answer })),
      TIMEOUT_MS,
      'OpenAI'
    ),
  ]);

  // Extract successful responses and handle failures/timeouts
  const answers = [];
  const providers = ['Gemini', 'Claude', 'OpenAI'];

  results.forEach((result, index) => {
    if (result.status === 'fulfilled') {
      const { provider, answer } = result.value;
      console.log(`[${provider}] ${answer}`);
      answers.push({ provider, answer });
    } else {
      const errorMsg = result.reason.message;
      if (errorMsg.includes('timed out')) {
        console.log(`[${providers[index]}] ⏱️  Timed out (skipping)`);
      } else {
        console.error(`[${providers[index]}] ❌ ERROR: ${errorMsg}`);
      }
    }
  });

  // If no answers came back, use a fallback
  if (answers.length === 0) {
    console.log('[FALLBACK] All AIs failed/timed out, using safety quip');
    answers.push({ provider: 'Safety', answer: 'Gary' });
  }

  console.log(`\n[MULTI-AI] Got ${answers.length}/3 answers\n`);
  return answers;
}

// ============================================================================
// SHOW SELECTION OVERLAY IN BROWSER
// ============================================================================
async function showSelectionOverlay(page, prompt, answers, isThriplashRound = false) {
  const selectedAnswer = await page.evaluate((data) => {
    const { promptText, answersData, isThriplash } = data;
    return new Promise((resolve) => {
      // Create overlay container
      const overlay = document.createElement('div');
      overlay.id = 'ai-selection-overlay';
      overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.95);
        z-index: 999999;
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: center;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
        padding: 20px;
      `;

      // Title
      const title = document.createElement('h1');
      title.textContent = 'Choose Your Answer';
      title.style.cssText = `
        color: #ffffff;
        font-size: 24px;
        margin-bottom: 15px;
        text-align: center;
      `;
      overlay.appendChild(title);

      // Question/Prompt display
      const question = document.createElement('div');
      question.textContent = promptText;
      question.style.cssText = `
        color: #ffd700;
        font-size: 28px;
        font-weight: bold;
        margin-bottom: 30px;
        text-align: center;
        max-width: 800px;
        padding: 20px;
        background: rgba(255, 255, 255, 0.1);
        border-radius: 12px;
        border: 2px solid #ffd700;
      `;
      overlay.appendChild(question);

      // Create buttons for each answer
      answersData.forEach((item, index) => {
        const button = document.createElement('button');
        button.style.cssText = `
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 12px;
          padding: 20px 30px;
          margin: 10px;
          font-size: 18px;
          cursor: pointer;
          max-width: 600px;
          width: 100%;
          text-align: left;
          transition: transform 0.2s, box-shadow 0.2s;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
        `;

        // Provider label
        const providerLabel = document.createElement('div');
        providerLabel.textContent = item.provider;
        providerLabel.style.cssText = `
          font-size: 14px;
          font-weight: bold;
          margin-bottom: 8px;
          opacity: 0.9;
          text-transform: uppercase;
          letter-spacing: 1px;
        `;

        // Answer text
        const answerText = document.createElement('div');
        if (isThriplash) {
          // THRIPLASH: Show 3 lines with numbers
          const lines = item.answer.split('\n').filter(l => l.trim());
          lines.forEach((line, idx) => {
            const lineDiv = document.createElement('div');
            lineDiv.textContent = `${idx + 1}. ${line}`;
            lineDiv.style.cssText = `
              font-size: 18px;
              line-height: 1.6;
              margin: 4px 0;
            `;
            answerText.appendChild(lineDiv);
          });
        } else {
          // REGULAR: Single line
          answerText.textContent = item.answer;
          answerText.style.cssText = `
            font-size: 20px;
            line-height: 1.4;
          `;
        }

        button.appendChild(providerLabel);
        button.appendChild(answerText);

        // Hover effects
        button.onmouseenter = () => {
          button.style.transform = 'translateY(-2px)';
          button.style.boxShadow = '0 6px 12px rgba(0, 0, 0, 0.4)';
        };
        button.onmouseleave = () => {
          button.style.transform = 'translateY(0)';
          button.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.3)';
        };

        // Click handler
        button.onclick = () => {
          overlay.remove();
          resolve(item.answer);
        };

        overlay.appendChild(button);
      });

      // Keyboard shortcuts (1, 2, 3)
      const handleKeyPress = (e) => {
        const key = parseInt(e.key);
        if (key >= 1 && key <= answersData.length) {
          document.removeEventListener('keydown', handleKeyPress);
          overlay.remove();
          resolve(answersData[key - 1].answer);
        }
      };
      document.addEventListener('keydown', handleKeyPress);

      // Add hint text
      const hint = document.createElement('div');
      hint.textContent = 'Press 1, 2, or 3 on your keyboard';
      hint.style.cssText = `
        color: #aaaaaa;
        font-size: 14px;
        margin-top: 20px;
      `;
      overlay.appendChild(hint);

      document.body.appendChild(overlay);
    });
  }, { promptText: prompt, answersData: answers, isThriplash: isThriplashRound });

  return selectedAnswer;
}

// ============================================================================
// GAME LOOP
// ============================================================================
async function gameLoop(page, provider, mode) {
  while (true) {
    try {
      // Check if processing is already happening (debounce)
      if (isProcessing) {
        await page.waitForTimeout(config.POLL_INTERVAL_MS);
        continue;
      }

      // Check for a new prompt
      const prompt = await extractPrompt(page);

      if (prompt && prompt !== lastSeenPrompt) {
        // Check if this is a voting/results screen
        const isVoting = await isVotingOrResultsScreen(page);
        if (isVoting) {
          console.log('[VOTING] Skipping voting/results screen...');
          await page.waitForTimeout(config.POLL_INTERVAL_MS);
          continue;
        }

        // New prompt detected!
        isProcessing = true;
        lastSeenPrompt = prompt;

        // Check if this is Thriplash
        const thriplash = await isThriplash(page);

        console.log(`\n${'='.repeat(60)}`);
        console.log(`[NEW PROMPT DETECTED]${thriplash ? ' - THRIPLASH!' : ''}`);
        console.log(`${'='.repeat(60)}`);
        console.log(prompt);
        console.log(`${'='.repeat(60)}\n`);

        let answer;

        if (mode === 'select') {
          // Multi-AI selection mode
          const allAnswers = await generateAllAnswers(prompt, thriplash);
          answer = await showSelectionOverlay(page, prompt, allAnswers, thriplash);
          console.log('[SELECTED]', answer);
        } else {
          // Auto mode (single provider) with timeout
          const TIMEOUT_MS = 38000; // 38 seconds
          try {
            answer = await withTimeout(
              generateAIResponse(provider, prompt, config, thriplash),
              TIMEOUT_MS,
              provider
            );
            console.log('[AI ANSWER]', answer);
          } catch (error) {
            if (error.message.includes('timed out')) {
              console.log(`[${provider}] ⏱️  Timed out after 38s, using safety quip`);
              answer = 'Gary';
            } else {
              throw error; // Re-throw other errors
            }
          }
        }

        console.log('');

        // Submit the answer
        await submitAnswer(page, answer);

        console.log('[SUBMITTED] Answer submitted successfully!\n');

        // Wait longer for page transition (Quiplash 3 needs more time)
        await page.waitForTimeout(5000);

        // Clear the last seen prompt so we can detect the next one
        // (but keep it for a moment in case the page hasn't transitioned yet)
        const checkPrompt = await extractPrompt(page);
        if (checkPrompt === prompt) {
          // Still showing same prompt, wait a bit more
          await page.waitForTimeout(3000);
        }

        isProcessing = false;
      }

      // Wait before next poll
      await page.waitForTimeout(config.POLL_INTERVAL_MS);

    } catch (error) {
      if (config.DEBUG_MODE) {
        console.error('[LOOP ERROR]', error.message);
      }
      isProcessing = false;
      await page.waitForTimeout(config.POLL_INTERVAL_MS);
    }
  }
}

// ============================================================================
// DETECT THRIPLASH (Quiplash 3 Final Round)
// ============================================================================
async function isThriplash(page) {
  try {
    // Thriplash has 3 input textareas instead of 1
    const textareas = await page.$$('#input-text-textarea');
    return textareas.length === 3;
  } catch (error) {
    return false;
  }
}

// ============================================================================
// EXTRACT PROMPT FROM PAGE
// ============================================================================
async function extractPrompt(page) {
  try {
    const element = await page.$(config.SELECTORS.promptText);
    if (element) {
      const text = await element.innerText();
      return text.trim();
    }
    return null;
  } catch (error) {
    return null;
  }
}

// ============================================================================
// DETECT VOTING/RESULTS SCREEN
// ============================================================================
async function isVotingOrResultsScreen(page) {
  try {
    // FIRST: Check if there are visible input fields
    // If inputs exist, it's NOT a voting screen (even if old voting text is visible)
    const inputs = await page.$$('#input-text-textarea, input[type="text"]');
    const visibleInputs = [];
    for (const input of inputs) {
      const isVisible = await input.isVisible().catch(() => false);
      if (isVisible) {
        visibleInputs.push(input);
      }
    }

    if (visibleInputs.length > 0) {
      // There are visible inputs, so this is a playing screen, not voting
      return false;
    }

    // SECOND: No visible inputs, check for voting/waiting text
    const bodyText = await page.$eval('body', el => el.innerText).catch(() => '');

    const votingIndicators = [
      'Wait for other players',
      'You wrote this',
      'wait for other players',
      'waiting for',
      'players to vote'
    ];

    for (const indicator of votingIndicators) {
      if (bodyText.includes(indicator)) {
        return true;
      }
    }

    // If no inputs visible, assume voting/waiting
    return true;
  } catch (error) {
    return false;
  }
}

// ============================================================================
// SUBMIT ANSWER
// ============================================================================
async function submitAnswer(page, answer) {
  try {
    // Check if this is Thriplash (3 inputs)
    const textareas = await page.$$('#input-text-textarea');

    if (textareas.length === 3) {
      // THRIPLASH: Fill all 3 textareas
      const answers = answer.split('\n').filter(a => a.trim()).slice(0, 3);

      if (answers.length !== 3) {
        console.error('[THRIPLASH ERROR] Expected 3 answers but got', answers.length);
        console.error('Answer was:', answer);
        throw new Error('Thriplash requires exactly 3 answers');
      }

      // Fill each textarea
      for (let i = 0; i < 3; i++) {
        await textareas[i].fill('');
        await textareas[i].type(answers[i], { delay: 30 });
      }

      console.log('[THRIPLASH] Filled 3 answers:', answers.join(' | '));
    } else {
      // REGULAR: Single input
      await page.waitForSelector(config.SELECTORS.inputField, { timeout: 5000 });
      await page.fill(config.SELECTORS.inputField, '');
      await page.type(config.SELECTORS.inputField, answer, { delay: 50 });
    }

    // Wait for UI to update (longer for Thriplash)
    const isThriplashRound = textareas.length === 3;
    await page.waitForTimeout(isThriplashRound ? 1000 : 500);

    // Try to click submit button
    try {
      // Wait for button to appear and become visible
      const submitButton = await page.$(config.SELECTORS.submitButton);
      if (submitButton) {
        // For Thriplash, wait up to 2 seconds for button to become visible
        if (isThriplashRound) {
          try {
            await submitButton.waitForElementState('visible', { timeout: 2000 });
          } catch (e) {
            console.log('[SUBMIT] Button exists but not becoming visible');
          }
        }

        const isVisible = await submitButton.isVisible();
        console.log(`[SUBMIT] Button found, visible: ${isVisible}, Thriplash: ${isThriplashRound}`);

        if (isVisible) {
          await submitButton.click();
          console.log('[SUBMIT] Clicked submit button');
          return;
        }

        // Try JavaScript click as second fallback
        if (isThriplashRound) {
          console.log('[SUBMIT] Trying JavaScript click for Thriplash...');
          try {
            await submitButton.evaluate(btn => btn.click());
            console.log('[SUBMIT] JavaScript click succeeded');
            return;
          } catch (err) {
            console.log('[SUBMIT] JavaScript click failed:', err.message);
          }
        }
      } else {
        console.log('[SUBMIT] Submit button not found, trying fallback');
      }
    } catch (err) {
      console.log('[SUBMIT] Error with button:', err.message);
    }

    // Fallback: press Enter on input
    console.log('[SUBMIT] Using Enter key fallback');
    if (isThriplashRound) {
      await textareas[0].press('Enter');
      console.log('[SUBMIT] Pressed Enter on first Thriplash input');
    } else {
      await page.press(config.SELECTORS.inputField, 'Enter');
      console.log('[SUBMIT] Pressed Enter on input field');
    }

  } catch (error) {
    console.error('[SUBMIT ERROR]', error.message);
    throw error;
  }
}

// ============================================================================
// RUN THE PROGRAM
// ============================================================================
main().catch(error => {
  console.error('[FATAL ERROR]', error);
  process.exit(1);
});
