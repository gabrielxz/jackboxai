#!/usr/bin/env node

/**
 * test-provider.js
 *
 * Test script to verify your AI provider is working correctly
 * without launching the full browser automation.
 *
 * USAGE:
 *   node test-provider.js gemini
 *   node test-provider.js claude
 *   node test-provider.js openai
 */

require('./load-env');
const config = require('./config');
const { generateAIResponse } = require('./providers');

// Test prompts - Comprehensive Quiplash questions
const TEST_PROMPTS = [
  "What's the worst thing to find in your cereal?",
  "A bad name for a dental practice:",
  "The worst wedding gift:",
  "Honestly, you can never have too many <BLANK>",
  'You know a restaurant is bad when the waiter says "<BLANK>"',
  "That horror movie was so scary until the killer turned out to be <BLANK>",
  "What would you call your ANTI-social network?",
  "An old-fashioned curse word that nobody uses anymore",
  "What's the worst thing to wear when running a marathon?",
  "Your fish are bored! You should put a <BLANK> in their tank to amuse them.",
  'In this house, "Grandma" and "Grandpa" are known as <BLANK>',
  '"Pokémon Trainer" is a much nobler job title than "Pokémon <BLANK>"',
  "Archaeologists won't admit they've discovered cave paintings of <BLANK>",
  "The secret thing cats do when we're not looking",
  "A good sign that you're a terrible farmer",
  'If your childhood toys came to life, they would probably say "<BLANK>"',
  "The worst restaurant: <BLANK> Hut",
  "What skin tags probably taste like",
  'What your mom thinks the word "yeet" means',
];

async function testProvider(provider) {
  console.log('\n' + '='.repeat(70));
  console.log(`  TESTING AI PROVIDER: ${provider.toUpperCase()}`);
  console.log('='.repeat(70) + '\n');

  // Check if API key exists
  const apiKey = config.API_KEYS[provider.toLowerCase()];
  if (!apiKey) {
    console.error(`❌ ERROR: No API key found for ${provider}`);
    console.error(`   Please set ${provider.toUpperCase()}_API_KEY in your .env file\n`);
    process.exit(1);
  }

  console.log(`✓ API key found for ${provider}`);
  console.log(`✓ Model: ${config[`${provider.toUpperCase()}_MODEL`]}`);
  console.log(`✓ Temperature: ${config.TEMPERATURE}`);
  console.log(`✓ Max tokens: ${config.MAX_TOKENS}\n`);

  // Test each prompt
  for (let i = 0; i < TEST_PROMPTS.length; i++) {
    const prompt = TEST_PROMPTS[i];
    console.log(`\n📝 TEST ${i + 1}/${TEST_PROMPTS.length}`);
    console.log('─'.repeat(70));
    console.log(`PROMPT: ${prompt}`);
    console.log('─'.repeat(70));

    try {
      const startTime = Date.now();
      const answer = await generateAIResponse(provider, prompt, config);
      const elapsed = Date.now() - startTime;

      console.log(`✓ ANSWER: ${answer}`);
      console.log(`  (Generated in ${elapsed}ms)`);
    } catch (error) {
      console.error(`❌ ERROR: ${error.message}`);
      if (config.DEBUG_MODE) {
        console.error(error);
      }
    }
  }

  console.log('\n' + '='.repeat(70));
  console.log('  TEST COMPLETE');
  console.log('='.repeat(70) + '\n');
}

// Main
async function main() {
  const args = process.argv.slice(2);
  let provider = args[0] || config.PROVIDER;

  if (!provider) {
    console.error('Usage: node test-provider.js [gemini|claude|openai]');
    console.error('Or set PROVIDER in your .env file');
    process.exit(1);
  }

  provider = provider.toLowerCase();

  if (!['gemini', 'claude', 'openai'].includes(provider)) {
    console.error(`Invalid provider: ${provider}`);
    console.error('Valid options: gemini, claude, openai');
    process.exit(1);
  }

  await testProvider(provider);
}

main().catch(error => {
  console.error('\n❌ FATAL ERROR:', error.message);
  if (config.DEBUG_MODE) {
    console.error(error);
  }
  process.exit(1);
});
