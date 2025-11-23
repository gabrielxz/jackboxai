/**
 * load-env.js
 *
 * Optional utility to load environment variables from a .env file.
 *
 * USAGE:
 * 1. Install dotenv: npm install dotenv
 * 2. Uncomment the line below in ai-player.js:
 *    // require('./load-env');
 *
 * This allows you to use a .env file instead of exporting variables manually.
 */

const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');

if (fs.existsSync(envPath)) {
  try {
    // Manual .env parsing (no external dependencies)
    const envContent = fs.readFileSync(envPath, 'utf8');
    const lines = envContent.split('\n');

    lines.forEach(line => {
      // Skip comments and empty lines
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) {
        return;
      }

      // Parse KEY=VALUE
      const match = trimmed.match(/^([^=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        let value = match[2].trim();

        // Remove quotes if present
        if ((value.startsWith('"') && value.endsWith('"')) ||
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }

        // Only set if not already in environment
        if (!process.env[key]) {
          process.env[key] = value;
        }
      }
    });

    console.log('[ENV] Loaded environment variables from .env file');
  } catch (error) {
    console.warn('[ENV] Warning: Could not parse .env file:', error.message);
  }
} else {
  console.log('[ENV] No .env file found, using system environment variables');
}
