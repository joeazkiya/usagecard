# usagecard

Turn your AI usage into shareable PNG cards: Instagram posts and stories, a wide heatmap for X, LinkedIn or your README, and a Wrapped-style recap of your whole year with Claude.

Two ways in:

```bash
npx usagecard --name "Your Name"          # Claude Code / Codex usage from your local logs
npx usagecard export --name "Your Name"   # Your Claude Wrapped, from your claude.ai data export
```

Cards are written to the current folder as `usagecard-<template>.png`.

> All images below use made-up sample data: someone who uses Claude every day on a capped plan, runs out on Thursday and comes back hard when the limit resets Friday morning.

![Wide card](docs/wide.png)

<p>
  <img src="docs/post.png" width="32%" alt="Instagram post card">
  <img src="docs/story.png" width="32%" alt="Instagram story card">
</p>

## Claude Wrapped from your data export

Local logs only cover Claude Code, and only the last 30 days by default. Your claude.ai export covers every conversation since day one, so it makes a proper year-in-review.

<p>
  <img src="docs/export-persona.png" width="32%" alt="Your Claude personality">
  <img src="docs/export-topics.png" width="32%" alt="Your top topics">
  <img src="docs/export-story.png" width="32%" alt="Days you showed up">
</p>

```bash
npx usagecard export
```

The first time, there's no export yet, so usagecard walks you through it and opens the right page:

1. Claude → **Settings → Privacy → Export data**. The export covers your whole account: every conversation and project.
2. Claude emails you a download link. Download the `.zip` into your Downloads folder. No need to unzip it.
3. Run `npx usagecard export` again. It finds the newest Claude export in `~/Downloads` by itself.

You can also point it at the file: `npx usagecard export ~/Downloads/data-2026-12-14.zip` (a zip, an unzipped folder, or `conversations.json` all work).

What you get, on top of the post, story and wide cards:

| Card | What's on it |
|---|---|
| `persona` | Your Claude personality, picked from your real rhythm: The Unstoppable, The Night Owl, The Early Riser, The Friday Sprinter, The Weekend Builder, The Deep Diver, The Daily Regular or The Steady Builder. Backed by your longest streak, busiest weekday, peak hour and top topic. |
| `topics` | Your top 5 topics in plain, universal categories (Coding & debugging, Marketing & ads, Writing & editing…), ranked by how many messages you sent. No project or people names, so it's safe to post. |
| `story` / `post` / `wide` | Days you showed up, messages, longest streak, a daily heatmap and the hours you chat most. If you also use Claude Code on this machine, they add your API-equivalent cost, lifetime tokens and tokens written in Claude Code (read from your local logs, since the export has no token data). Pass `--chat-only` to leave Code out. |

Only timestamps, conversation titles and the first lines of each conversation are read, to count activity and pick a topic. That all happens on your machine; nothing is uploaded.

## What's on the usage cards

| Stat | Why it's there |
|---|---|
| API-equivalent cost | What your usage would cost at API prices. Not your bill if you're on a subscription. |
| Tokens written by AI | Output tokens: the closest number to "how much work got done". |
| Heaviest day | The single most expensive day. |
| Longest / current streak | Consecutive days with any usage. A streak that ended yesterday still counts as current. |
| Active days | Days with any usage. |
| Daily heatmap | One square per day for the chosen year, shaded by cost. |
| Token composition | Most "processed tokens" are cache reads, the same context read again every turn. This bar shows it honestly instead of a single inflated total. |

## Options

```
npx usagecard [options]           Cards from local Claude Code / Codex logs
npx usagecard export [path]       Cards from your claude.ai data export

-t, --template <name>   post | story | wide | all        (default: all)
                        export also has: topics | persona
-n, --name <text>       Name shown on the card           (default: your OS username)
    --theme <name>      ocean | ember | moss             (default: ocean)
    --lang <code>       en | id                          (default: en)
    --year <yyyy>       Year shown on the heatmap         (default: this year)
    --since <date>      Only count usage from YYYY-MM-DD
    --source <name>     claude | codex | all             (default: claude)
    --offline           Use cached model prices, no network at all
    --input <file>      Read a saved `ccusage daily --json` report instead
    --export <path>     Same as `export <path>`
    --chat-only         Export mode: leave out Claude Code cost and tokens
-o, --out <dir>         Output folder                     (default: current folder)
    --scale <n>         Pixel scale, 1 = Instagram size   (default: 1)
```

Examples:

```bash
npx usagecard -t story --theme ember --lang id -n "Alex"
npx usagecard export -t persona --theme moss
npx usagecard -t wide --year 2026 -o ./cards
npx ccusage claude daily --json > usage.json && npx usagecard --input usage.json
```

## Privacy

Everything runs on your machine. With `--chat-only`, export mode makes no network requests at all. Otherwise it reads your local logs through [ccusage](https://github.com/ccusage/ccusage) with its telemetry switched off (`CCUSAGE_TELEMETRY_DISABLED=1`, `DO_NOT_TRACK=1`). The only network request is ccusage fetching current model prices; pass `--offline` to skip it. No logs, names or numbers leave your computer until you share the image yourself.

## Missing history?

Claude Code deletes conversation logs older than 30 days by default, so a first run may only show the last month. To keep more history for next time, raise `cleanupPeriodDays` in `~/.claude/settings.json`:

```json
{ "cleanupPeriodDays": 3650 }
```

## How it works

- `src/export.js` reads the claude.ai export; `src/wrapped.js` picks topics and the personality.
- `src/data.js` runs ccusage, normalizes the daily report and computes streaks, totals and the peak day.
- `src/templates.js` lays out each card; `src/ui.js` holds themes, strings, the heatmap and shared pieces.
- `src/render.js` renders with [satori](https://github.com/vercel/satori) and [resvg](https://github.com/yisibl/resvg-js). No headless browser, so `npx` stays fast.

Add a template by exporting a function from `src/templates.js` that returns `{ width, height, node }`, and registering it in `TEMPLATES`.

## Development

```bash
npm install
npm test
node src/cli.js --name "Test" -o ./out
node docs/demo-data.mjs && node src/cli.js --input docs/demo.json -n "Alex Rivera"   # sample usage data
node docs/demo-export.mjs ./demo-export && node src/cli.js export ./demo-export --input docs/demo.json   # sample export + sample Code usage
```

Not affiliated with or endorsed by Anthropic or any AI provider. MIT licensed.
