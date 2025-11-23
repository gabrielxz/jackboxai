# Jackbox AI Player - Project Summary

## Overview

A complete Node.js + Playwright automation system enabling AI agents to play Jackbox Games (Quiplash) as intelligent NPC players with personality-driven humor optimized for winning.

## Key Features

✅ **Multi-Provider Support** - Gemini, Claude, OpenAI with runtime switching
✅ **Personality System** - Clever, specific humor with controlled weirdness
✅ **Full Automation** - Detects prompts, generates answers, auto-submits
✅ **Smart Debouncing** - Prevents duplicate submissions
✅ **Debug Logging** - Comprehensive troubleshooting output
✅ **Safety Guardrails** - Content filtering with profanity flexibility
✅ **Extensible Design** - Easy to add new games and providers

## File Structure

```
jackbox-ai-player/
│
├── Core System
│   ├── ai-player.js           # Main automation (Playwright + game loop)
│   ├── providers.js            # AI provider abstraction (Gemini/Claude/OpenAI)
│   ├── config.js               # Configuration, personality, selectors
│   └── load-env.js             # Environment variable loader
│
├── Configuration
│   ├── package.json            # npm configuration with scripts
│   ├── .env.example            # Environment variable template
│   └── .gitignore              # Git ignore rules
│
├── Documentation
│   ├── README.md               # Complete documentation
│   ├── QUICKSTART.md           # 5-minute setup guide
│   └── PROJECT_SUMMARY.md      # This file
│
└── Testing
    └── test-provider.js        # API key and provider tester
```

## Architecture

### 1. **config.js** - Central Configuration
- API keys and provider settings
- Model selection (Gemini 2.0 Flash, GPT-4o, Claude 3.5 Sonnet)
- Personality prompts and system instructions
- Safety guardrails
- DOM selectors for web automation
- Temperature, max tokens, polling intervals

### 2. **providers.js** - AI Abstraction Layer
- Unified `generateAIResponse(provider, prompt, config)` interface
- Provider-specific implementations:
  - `callGemini()` - Google Gemini REST API
  - `callOpenAI()` - OpenAI Chat Completions API
  - `callClaude()` - Anthropic Messages API
- HTTPS request handling
- Error management and response parsing

### 3. **ai-player.js** - Main Automation
- Playwright browser automation
- Room joining logic
- Event loop with configurable polling
- Prompt detection and extraction
- AI response generation
- Answer submission with typing simulation
- Debouncing to prevent duplicates
- Comprehensive logging

### 4. **load-env.js** - Environment Management
- Custom .env file parser (no external dependencies)
- Loads API keys and configuration
- Falls back to system environment variables

### 5. **test-provider.js** - Testing Utility
- Validates API keys without browser automation
- Tests AI responses with sample prompts
- Performance timing
- Error diagnostics

## Personality Specification

### Winning Strategy
Optimized for **Quiplash victory** through:
- Specificity over vagueness
- Juxtaposition and unexpected connections
- Understatement and dry delivery
- Precision in word choice
- Controlled weirdness (slight baseline, occasional moderate)

### What It Does ✅
- Uses concrete details
- Combines unrelated concepts intelligently
- Employs matter-of-fact absurdity
- Creates subtle surreal twists
- Keeps answers concise

### What It Avoids ❌
- Memes and internet tropes
- "LOL random" chaos
- Prompt repetition
- Clichés and predictability
- Verbose answers

### Content Policy
- Profanity: ✅ Allowed when comedically appropriate
- Dark humor: ✅ Acceptable if clever
- Hate speech: ❌ Strictly forbidden
- Sexual content: ❌ No explicit material
- Harassment: ❌ Not permitted

## Usage Patterns

### Quick Start
```bash
npm install
npm run install-browsers
cp .env.example .env
# Edit .env with API key
node ai-player.js --provider=gemini
```

### Testing API Keys
```bash
npm run test:gemini   # Test Gemini
npm run test:claude   # Test Claude
npm run test:openai   # Test OpenAI
```

### Runtime Provider Switching
```bash
node ai-player.js --provider=gemini
node ai-player.js --provider=claude
node ai-player.js --provider=openai
```

### Environment Override
```bash
ROOM_CODE=WXYZ PLAYER_NAME=BotName node ai-player.js
```

## Technical Specifications

### Dependencies
- **playwright** (^1.48.0) - Browser automation
- **Node.js** (v18+) - Runtime environment

### AI Models
- **Gemini**: gemini-2.0-flash-exp
- **OpenAI**: gpt-4o
- **Claude**: claude-3-5-sonnet-20241022

### Performance
- Poll interval: 1000ms (configurable)
- Temperature: 0.9 (high creativity)
- Max tokens: 100 (concise answers)
- Typing delay: 50ms per character

### Browser Settings
- Non-headless by default (visual debugging)
- 1280x720 viewport
- 50ms slow motion for visibility
- Chromium browser

## Extension Guide

### Adding New Games
1. Update `SELECTORS` in `config.js` for new DOM structure
2. Adjust personality prompts if needed
3. Add game-specific logic in `ai-player.js` (if required)

### Adding New AI Providers
1. Add API key to `config.js` API_KEYS
2. Implement `callNewProvider()` in `providers.js`
3. Add case in `generateAIResponse()` switch statement
4. Update documentation

### Customizing Personality
Edit `config.js`:
- `SYSTEM_INSTRUCTIONS` - Core behavior
- `PERSONALITY_PROMPT` - Tone and style
- `SAFETY_GUARDRAILS` - Content restrictions
- `TEMPERATURE` - Creativity level
- `PERSONALITY_WEIRDNESS` - Humor intensity

## Security & Privacy

### Environment Variables
- Never commit `.env` file (in `.gitignore`)
- API keys loaded from environment only
- No hardcoded credentials

### Safety Features
- Content filtering via safety guardrails
- No PII collection or storage
- Local execution only
- Transparent logging in debug mode

## Troubleshooting

### Common Issues

| Issue | Solution |
|-------|----------|
| "API key not found" | Check `.env` file exists and has correct key name |
| Browser doesn't join | Verify `ROOM_CODE` and adjust selectors if needed |
| No AI responses | Test with `npm run test:gemini` to verify API key |
| Duplicate answers | Increase `POLL_INTERVAL_MS` in config |
| Incorrect selectors | Use DevTools to inspect DOM and update `SELECTORS` |

### Debug Mode
Enabled by default (`DEBUG_MODE=true`), shows:
- Provider selection
- Prompt detection
- AI responses
- Submission status
- Error messages

## Performance Optimization

### Reduce Latency
- Use `headless: true` in `ai-player.js`
- Decrease `POLL_INTERVAL_MS`
- Use faster models (Gemini Flash)

### Reduce Costs
- Lower `TEMPERATURE` (less token usage)
- Reduce `MAX_TOKENS`
- Use cheaper models

### Improve Answers
- Increase `TEMPERATURE`
- Increase `MAX_TOKENS`
- Adjust personality prompts
- Try different providers

## Future Enhancements

Potential additions:
- Support for more Jackbox games (Fibbage, Drawful, etc.)
- Multiple simultaneous AI players
- Answer voting/rating system
- Machine learning from game outcomes
- Web dashboard for monitoring
- Docker containerization
- Voice synthesis for audio prompts

## Credits

Built with:
- **Playwright** - Browser automation
- **Google Gemini** - AI responses
- **Anthropic Claude** - AI responses
- **OpenAI GPT** - AI responses

## License

MIT License - See LICENSE file for details

## Disclaimer

Educational and entertainment purposes only. Respect Jackbox Games' terms of service. Always inform other players when using AI automation.

---

**Version**: 1.0.0
**Last Updated**: 2025-01-19
**Status**: Production Ready ✅
