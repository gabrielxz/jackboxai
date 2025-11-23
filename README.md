# Jackbox AI Player 🎮🤖

An intelligent Node.js + Playwright automation system that allows AI agents to play Jackbox Games (starting with **Quiplash**) as live NPC players. The AI competes against humans with personality-driven humor optimized for winning.

## Features

- ✨ **Multi-Provider Support**: Choose between Google Gemini, Anthropic Claude, or OpenAI ChatGPT
- 🎭 **Personality-Driven Humor**: Clever, specific, and slightly weird responses optimized for winning
- 🔄 **Runtime Provider Switching**: Change AI providers on the fly
- 🎯 **Automatic Gameplay**: Detects prompts, generates answers, and submits automatically
- 🛡️ **Smart Debouncing**: Prevents duplicate answers for the same prompt
- 🐛 **Debug Mode**: Detailed logging for troubleshooting

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Jackbox.tv Game                         │
│                  (Browser via Playwright)                    │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ DOM Monitoring
                     │ Prompt Extraction
                     │ Answer Submission
                     │
┌────────────────────▼────────────────────────────────────────┐
│                       ai-player.js                           │
│              (Main Automation Logic)                         │
│  • Event Loop                                                │
│  • Prompt Detection                                          │
│  • Debouncing                                                │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ AI Request
                     │
┌────────────────────▼────────────────────────────────────────┐
│                      providers.js                            │
│              (AI Provider Abstraction)                       │
│  • Gemini API                                                │
│  • OpenAI API                                                │
│  • Claude API                                                │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ Configuration
                     │
┌────────────────────▼────────────────────────────────────────┐
│                       config.js                              │
│  • API Keys                                                  │
│  • Personality Prompts                                       │
│  • DOM Selectors                                             │
│  • Safety Guardrails                                         │
└─────────────────────────────────────────────────────────────┘
```

## Installation

### Prerequisites

- **Node.js** v18 or higher
- **npm** (comes with Node.js)

### Setup Steps

1. **Clone or download this repository**

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Install Playwright browser:**
   ```bash
   npm run install-browsers
   ```

4. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` and add your API keys:
   ```env
   GEMINI_API_KEY=your_actual_gemini_key
   OPENAI_API_KEY=your_actual_openai_key
   CLAUDE_API_KEY=your_actual_claude_key
   ROOM_CODE=ABCD
   PLAYER_NAME=AI_Bot
   PROVIDER=gemini
   ```

### Getting API Keys

- **Google Gemini**: https://makersuite.google.com/app/apikey
- **OpenAI**: https://platform.openai.com/api-keys
- **Anthropic Claude**: https://console.anthropic.com/settings/keys

### Test Your Setup

Before running the full automation, test that your API key works:

```bash
# Test with your chosen provider
npm run test:gemini
npm run test:claude
npm run test:openai
```

This will generate a few test responses without launching the browser.

## Usage

### Basic Usage

Run with the default provider (set in `.env` or `config.js`):

```bash
node ai-player.js
```

Or using npm scripts:

```bash
npm start
```

### Specify Provider at Runtime

```bash
# Use Gemini
node ai-player.js --provider=gemini
npm run start:gemini

# Use Claude
node ai-player.js --provider=claude
npm run start:claude

# Use OpenAI/ChatGPT
node ai-player.js --provider=openai
npm run start:openai
```

### Override Room Code and Player Name

```bash
ROOM_CODE=WXYZ PLAYER_NAME=CleverBot node ai-player.js --provider=gemini
```

## How It Works

1. **Launch**: Opens a Chromium browser window via Playwright
2. **Navigate**: Goes to https://jackbox.tv
3. **Join**: Enters the room code and player name automatically
4. **Monitor**: Polls the DOM every second for new game prompts
5. **Generate**: When a new prompt is detected:
   - Extracts the prompt text
   - Sends it to the selected AI provider
   - Receives a clever, funny answer
6. **Submit**: Types the answer and submits it automatically
7. **Repeat**: Continues until manually stopped (Ctrl+C)

## Personality Design

The AI is optimized for **winning Quiplash**, not just random humor:

### ✅ What It Does

- **Specificity**: Uses concrete details instead of vague references
- **Juxtaposition**: Combines unrelated concepts intelligently
- **Understatement**: Dry, matter-of-fact delivery of absurd ideas
- **Precision**: Exact word choice for maximum impact
- **Subtle Weirdness**: Unexpected details with occasional creative leaps

### ❌ What It Avoids

- Memes or internet culture references
- "LOL random" chaos without structure
- Repeating the prompt verbatim
- Clichés or predictable punchlines
- Overlong answers

### Profanity Policy

Profanity is **allowed** when it serves the comedic structure. The AI uses it naturally, not gratuitously.

### Safety Guardrails

- ❌ NO hate speech or slurs
- ❌ NO explicitly sexual content
- ❌ NO harassment or bullying
- ✅ Mild adult humor and profanity OK
- ✅ Dark humor acceptable if clever

## Configuration

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `GEMINI_API_KEY` | Google Gemini API key | - | If using Gemini |
| `OPENAI_API_KEY` | OpenAI API key | - | If using OpenAI |
| `CLAUDE_API_KEY` | Anthropic Claude API key | - | If using Claude |
| `ROOM_CODE` | Jackbox room code | `ABCD` | Yes |
| `PLAYER_NAME` | Display name for AI player | `AI_Bot` | Yes |
| `PROVIDER` | AI provider to use | `gemini` | Yes |
| `DEBUG_MODE` | Enable detailed logging | `true` | No |

### Adjusting Selectors

If the DOM selectors don't work for your game, edit `config.js`:

```javascript
SELECTORS: {
  promptText: 'div[class*="Prompt"]',
  inputField: 'input[type="text"]',
  submitButton: 'button[type="submit"]',
  // ... etc
}
```

Use browser DevTools to inspect the actual Jackbox page and find the correct selectors.

## Troubleshooting

### "API key not found" error

Make sure you've set the appropriate environment variable:
```bash
export GEMINI_API_KEY="your-key-here"
# or edit .env file
```

### Browser doesn't join the room

The default selectors might not match your game's DOM. Enable `DEBUG_MODE=true` and check the console output. Adjust selectors in `config.js`.

### AI generates no response or errors

Check:
1. Your API key is valid and has credits/quota
2. Network connectivity
3. Debug mode logs for specific error messages

### Duplicate answers being submitted

The debouncing logic should prevent this, but if it happens:
1. Check `POLL_INTERVAL_MS` in config (increase if needed)
2. Ensure prompt text is being extracted consistently

## Extending to Other Games

To add support for other Jackbox games:

1. **Update selectors** in `config.js` for the new game's DOM structure
2. **Adjust personality prompts** if the humor style should differ
3. **Add game-specific logic** in `ai-player.js` if needed (e.g., different input patterns)

## File Structure

```
jackbox-ai-player/
├── ai-player.js       # Main automation script
├── providers.js       # AI provider abstraction layer
├── config.js          # Configuration and personality settings
├── package.json       # npm configuration
├── .env.example       # Environment variable template
└── README.md          # This file
```

## Performance Tips

- **Headless Mode**: Edit `ai-player.js` and set `headless: true` to run without GUI (faster)
- **Poll Interval**: Increase `POLL_INTERVAL_MS` to reduce CPU usage
- **Temperature**: Lower `TEMPERATURE` in `config.js` for more consistent (less creative) responses

## License

MIT

## Disclaimer

This tool is for educational and entertainment purposes. Use responsibly and respect Jackbox Games' terms of service. Always inform other players when using AI automation in games.

---

**Made with ❤️ and AI**
