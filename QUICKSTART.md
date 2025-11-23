# Quick Start Guide 🚀

Get your AI player up and running in 5 minutes!

## Step 1: Install Dependencies

```bash
npm install
npm run install-browsers
```

## Step 2: Get an API Key

Choose ONE provider (you don't need all three):

- **Gemini** (FREE tier available): https://makersuite.google.com/app/apikey
- **OpenAI**: https://platform.openai.com/api-keys
- **Claude**: https://console.anthropic.com/settings/keys

## Step 3: Configure

Create a `.env` file (copy from `.env.example`):

```bash
cp .env.example .env
```

Edit `.env` and add your API key:

```env
# Add your API key (only need one)
GEMINI_API_KEY=your_key_here_123456789

# Set your room code and player name
ROOM_CODE=ABCD
PLAYER_NAME=AI_Bot

# Choose provider (gemini, openai, or claude)
PROVIDER=gemini
```

## Step 4: Start a Jackbox Game

1. Go to https://jackbox.tv in your browser (not the AI browser)
2. Start a Quiplash game
3. Note the room code (e.g., "WXYZ")
4. Update your `.env` file with this room code

## Step 5: Run the AI Player

```bash
node ai-player.js
```

Or with a specific provider:

```bash
node ai-player.js --provider=gemini
```

## What You'll See

1. A browser window opens automatically
2. The AI joins your Jackbox room
3. When prompts appear, the AI generates and submits answers
4. Console shows what's happening:
   ```
   [NEW PROMPT DETECTED]
   What's the worst thing to find in your soup?

   [AI ANSWER] A smaller, judgmental soup

   [SUBMITTED] Answer submitted successfully!
   ```

## Troubleshooting

### "API key not found" error
- Make sure your `.env` file exists in the same folder as `ai-player.js`
- Check that you copied the key correctly (no extra spaces)

### Browser doesn't join the room
- Double-check the `ROOM_CODE` in your `.env` file
- Try manually entering the room code when prompted

### AI doesn't respond to prompts
- The DOM selectors might need adjustment
- Check the browser window - can you see the prompt yourself?
- Open `config.js` and update the `SELECTORS` section

## Tips

- **Watch the browser window** - you'll see the AI typing in real-time!
- **Enable debug mode** - Already on by default, shows detailed logs
- **Switch providers** - Try different AI models to see which is funniest
- **Adjust personality** - Edit `config.js` to tweak the humor style

## Next Steps

- Read the full [README.md](README.md) for advanced configuration
- Try different AI providers to compare humor styles
- Adjust the personality prompts in `config.js`
- Extend to support other Jackbox games

---

Need help? Check the [README.md](README.md) for detailed documentation!
