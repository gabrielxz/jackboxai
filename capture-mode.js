#!/usr/bin/env node

/**
 * capture-mode.js
 *
 * Debug mode that captures screenshots and HTML from every screen state
 * during a Jackbox game. This helps identify proper selectors and logic.
 *
 * USAGE:
 *   node capture-mode.js
 *
 * WHAT IT DOES:
 * 1. Joins the game like normal
 * 2. Every 2 seconds, captures:
 *    - Screenshot with timestamp
 *    - Full page HTML
 *    - Detected elements (prompts, inputs, buttons)
 * 3. Saves everything to ./debug-captures/ folder
 * 4. Logs a summary file showing the sequence
 *
 * After playing a full game, review the captures to understand:
 * - What HTML appears on each screen
 * - How to distinguish question prompts from voting screens
 * - Why Thriplash submit isn't working
 * - Why duplicate submissions happen
 */

require('./load-env');
const { chromium } = require('playwright');
const config = require('./config');
const fs = require('fs');
const path = require('path');

// Create captures directory
const CAPTURE_DIR = path.join(__dirname, 'debug-captures');
const SESSION_DIR = path.join(CAPTURE_DIR, `session-${Date.now()}`);

if (!fs.existsSync(CAPTURE_DIR)) {
  fs.mkdirSync(CAPTURE_DIR);
}
fs.mkdirSync(SESSION_DIR);

let captureCount = 0;
const captureLog = [];

// ============================================================================
// CAPTURE FUNCTION
// ============================================================================
async function capturePageState(page, description = '') {
  captureCount++;
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const prefix = `${String(captureCount).padStart(3, '0')}-${timestamp}`;

  console.log(`\n📸 CAPTURE #${captureCount}: ${description}`);

  try {
    // Take screenshot
    const screenshotPath = path.join(SESSION_DIR, `${prefix}-screenshot.png`);
    await page.screenshot({ path: screenshotPath, fullPage: true });

    // Get full HTML
    const html = await page.content();
    const htmlPath = path.join(SESSION_DIR, `${prefix}-page.html`);
    fs.writeFileSync(htmlPath, html);

    // Detect elements
    const detected = {
      timestamp: new Date().toISOString(),
      description,
      elements: {}
    };

    // Check for prompt
    try {
      const promptElement = await page.$(config.SELECTORS.promptText);
      if (promptElement) {
        detected.elements.prompt = await promptElement.innerText();
      }
    } catch (err) {
      detected.elements.prompt = null;
    }

    // Check for inputs
    try {
      const inputs = await page.$$('#input-text-textarea, input[type="text"]');
      detected.elements.inputCount = inputs.length;
      detected.elements.inputsVisible = [];
      for (const input of inputs) {
        const isVisible = await input.isVisible();
        detected.elements.inputsVisible.push(isVisible);
      }
    } catch (err) {
      detected.elements.inputCount = 0;
    }

    // Check for submit button
    try {
      const submitButton = await page.$(config.SELECTORS.submitButton);
      if (submitButton) {
        detected.elements.submitButton = {
          exists: true,
          visible: await submitButton.isVisible(),
          text: await submitButton.innerText().catch(() => '')
        };
      } else {
        detected.elements.submitButton = { exists: false };
      }
    } catch (err) {
      detected.elements.submitButton = { exists: false };
    }

    // Check for various text patterns that might indicate screen type
    const bodyText = await page.$eval('body', el => el.innerText).catch(() => '');
    detected.elements.bodyText = bodyText.substring(0, 200); // First 200 chars

    // Look for voting indicators
    detected.elements.hasVoting = bodyText.includes('vote') || bodyText.includes('Vote') || bodyText.includes('VOTE');
    detected.elements.hasWaiting = bodyText.includes('wait') || bodyText.includes('Wait') || bodyText.includes('WAIT');

    // Check for header text
    try {
      const header = await page.$eval('#prompt .header', el => el.innerText).catch(() => '');
      detected.elements.header = header;
    } catch (err) {
      detected.elements.header = '';
    }

    // Save detection info
    const infoPath = path.join(SESSION_DIR, `${prefix}-info.json`);
    fs.writeFileSync(infoPath, JSON.stringify(detected, null, 2));

    // Add to log
    captureLog.push({
      number: captureCount,
      timestamp: detected.timestamp,
      description,
      hasPrompt: !!detected.elements.prompt,
      inputCount: detected.elements.inputCount,
      hasSubmitButton: detected.elements.submitButton.exists,
      isVoting: detected.elements.hasVoting,
      isWaiting: detected.elements.hasWaiting,
      header: detected.elements.header
    });

    // Console summary
    console.log(`   Screenshot: ${prefix}-screenshot.png`);
    console.log(`   Prompt: ${detected.elements.prompt ? `"${detected.elements.prompt.substring(0, 60)}..."` : 'None'}`);
    console.log(`   Inputs: ${detected.elements.inputCount} (${detected.elements.inputsVisible.filter(v => v).length} visible)`);
    console.log(`   Submit: ${detected.elements.submitButton.exists ? (detected.elements.submitButton.visible ? 'Visible ✓' : 'Hidden') : 'Not found'}`);
    console.log(`   Screen type: ${detected.elements.hasVoting ? 'VOTING' : detected.elements.hasWaiting ? 'WAITING' : 'PLAYING'}`);

  } catch (error) {
    console.error(`   Error capturing: ${error.message}`);
  }
}

// ============================================================================
// MAIN
// ============================================================================
async function main() {
  console.log('============================================================');
  console.log('              JACKBOX DEBUG CAPTURE MODE');
  console.log('============================================================');
  console.log(`Captures will be saved to: ${SESSION_DIR}`);
  console.log('Play through a full game and this will record everything!');
  console.log('============================================================\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 50,
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });

  const page = await context.newPage();

  try {
    // Navigate to Jackbox
    console.log('[BROWSER] Navigating to Jackbox.tv...');
    await page.goto(config.JACKBOX_URL, { waitUntil: 'networkidle' });
    await capturePageState(page, 'Initial load - Jackbox.tv');

    // Try to join the room
    console.log('\n[JOIN] Attempting to join room...');
    try {
      await page.waitForSelector(config.SELECTORS.roomCodeInput, { timeout: 10000 });
      await page.fill(config.SELECTORS.roomCodeInput, config.ROOM_CODE);
      await page.waitForTimeout(500);
      await capturePageState(page, 'After entering room code');

      // Try name input
      try {
        await page.waitForSelector(config.SELECTORS.nameInput, { timeout: 3000 });
        await page.fill(config.SELECTORS.nameInput, config.PLAYER_NAME);
        await capturePageState(page, 'After entering name');
      } catch (err) {
        console.log('[JOIN] Name input not found yet');
      }

      // Click join
      await page.waitForSelector(config.SELECTORS.joinButton, { timeout: 5000 });
      await page.click(config.SELECTORS.joinButton);
      await page.waitForTimeout(2000);
      await capturePageState(page, 'After clicking join');

      // Try name again if needed
      try {
        const nameInputVisible = await page.isVisible(config.SELECTORS.nameInput);
        if (nameInputVisible) {
          await page.fill(config.SELECTORS.nameInput, config.PLAYER_NAME);
          await page.press(config.SELECTORS.nameInput, 'Enter');
          await page.waitForTimeout(1000);
          await capturePageState(page, 'After entering name (second attempt)');
        }
      } catch (err) {
        // Name not needed
      }

      console.log('[JOIN] Successfully joined!\n');
    } catch (error) {
      console.error('[JOIN ERROR]', error.message);
      console.log('Continuing anyway - capture mode is running\n');
    }

    // Continuous capture loop
    console.log('\n🎮 GAME STARTED - Capturing every 2 seconds');
    console.log('Press Ctrl+C to stop\n');

    let lastBodyText = '';

    while (true) {
      await page.waitForTimeout(2000);

      // Check if page has changed
      const currentBodyText = await page.$eval('body', el => el.innerText).catch(() => '');

      if (currentBodyText !== lastBodyText) {
        await capturePageState(page, 'Page content changed');
        lastBodyText = currentBodyText;
      }
    }

  } catch (error) {
    console.error('[ERROR]', error);
  } finally {
    // Save summary log
    const logPath = path.join(SESSION_DIR, '000-SUMMARY.json');
    fs.writeFileSync(logPath, JSON.stringify({
      sessionStart: new Date().toISOString(),
      totalCaptures: captureCount,
      captures: captureLog
    }, null, 2));

    console.log('\n\n============================================================');
    console.log('              CAPTURE SESSION COMPLETE');
    console.log('============================================================');
    console.log(`Total captures: ${captureCount}`);
    console.log(`Saved to: ${SESSION_DIR}`);
    console.log('\nReview the captures to understand:');
    console.log('1. What HTML appears on each screen');
    console.log('2. How to detect voting vs playing vs waiting');
    console.log('3. Why submissions happen multiple times');
    console.log('4. Why Thriplash submit fails');
    console.log('============================================================\n');

    await browser.close();
  }
}

main().catch(error => {
  console.error('[FATAL ERROR]', error);
  process.exit(1);
});
