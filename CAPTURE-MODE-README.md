# Debug Capture Mode 📸

Use this mode to record every screen state during a Jackbox game. This helps debug issues and understand the HTML structure.

## Quick Start

```bash
npm run capture
```

## What It Does

Every 2 seconds (or when the page changes), it captures:

1. **📸 Screenshot** - Full page image with timestamp
2. **📄 HTML** - Complete page source
3. **🔍 Detection Info** - JSON with:
   - Detected prompts
   - Input fields (count + visibility)
   - Submit buttons (exists + visible)
   - Screen type (PLAYING, VOTING, WAITING)
   - Header text
   - Body text sample

## Output Structure

```
debug-captures/
└── session-1234567890/
    ├── 000-SUMMARY.json          # Overview of entire session
    ├── 001-...-screenshot.png     # First capture
    ├── 001-...-page.html
    ├── 001-...-info.json
    ├── 002-...-screenshot.png     # Second capture
    ├── 002-...-page.html
    ├── 002-...-info.json
    └── ...
```

## How to Use

1. **Start a Jackbox game** (Quiplash recommended)
2. **Run capture mode:**
   ```bash
   npm run capture
   ```
3. **Let it join** (uses your .env ROOM_CODE and PLAYER_NAME)
4. **Play through a complete game:**
   - Answer questions
   - Vote on answers
   - See Thriplash round
   - Watch voting results
5. **Press Ctrl+C** when done
6. **Review captures** in `debug-captures/session-XXXXX/`

## What to Look For

### 1. Duplicate Submission Bug
Compare captures around submission:
- `050-after-submission.png` - What's on screen after submit?
- `051-next-screen.png` - Does the prompt still exist?
- Check if prompt text changes between submissions

### 2. Voting False Positive
Look for voting screens:
- Check `info.json` for `hasVoting: true`
- See what HTML exists during voting
- Look for patterns that distinguish voting from prompts

### 3. Thriplash Submit Failure
Find the Thriplash round:
- Look for captures with `inputCount: 3`
- Check `submitButton.visible` in `info.json`
- See if button exists but isn't being clicked

### 4. Screen Types
The summary shows:
```json
{
  "hasPrompt": true,
  "inputCount": 1,
  "hasSubmitButton": true,
  "isVoting": false,
  "isWaiting": false
}
```

## Example Analysis

```bash
# After capture session, review summary
cat debug-captures/session-XXXXX/000-SUMMARY.json

# Look at a specific capture
open debug-captures/session-XXXXX/042-...-screenshot.png
cat debug-captures/session-XXXXX/042-...-info.json
```

## Console Output

During capture, you'll see:
```
📸 CAPTURE #15: Page content changed
   Screenshot: 015-2024-01-19-screenshot.png
   Prompt: "What's the worst thing to find in your cereal..."
   Inputs: 1 (1 visible)
   Submit: Visible ✓
   Screen type: PLAYING
```

## Tips

- **Play slowly** - Give time for captures between actions
- **Take notes** - Write down which capture corresponds to which game moment
- **Full game** - Capture an entire game from start to finish
- **Different games** - Try Quiplash 1, 2, and 3 in separate sessions

## What We'll Learn

With these captures, we can:
1. ✅ Create better selectors for each screen type
2. ✅ Detect voting vs playing states
3. ✅ Fix duplicate submission logic
4. ✅ Debug Thriplash submit button
5. ✅ Understand the complete game flow

## Next Steps

After you run capture mode and share the session folder:
1. I'll analyze the HTML patterns
2. Identify proper detection logic
3. Fix the duplicate submission bug
4. Add voting screen detection
5. Fix Thriplash submit

---

**Ready to capture!** 🎬
