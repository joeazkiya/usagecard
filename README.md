# usagecard

Turn your local AI coding usage into shareable PNG cards: an Instagram post, an Instagram story, and a wide heatmap for X, LinkedIn or your README.

```bash
npx usagecard --name "Your Name"
```

That writes `usagecard-post.png` (1080×1350), `usagecard-story.png` (1080×1920) and `usagecard-wide.png` (1600×580) to the current folder.

![Wide card](docs/wide.png)

<p>
  <img src="docs/post.png" width="32%" alt="Instagram post card">
  <img src="docs/story.png" width="32%" alt="Instagram story card">
  <img src="docs/story-ember-id.png" width="32%" alt="Story card, ember theme, Indonesian">
</p>

## What's on the card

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
-t, --template <name>   post | story | wide | all        (default: all)
-n, --name <text>       Name shown on the card           (default: your OS username)
    --theme <name>      ocean | ember | moss             (default: ocean)
    --lang <code>       en | id                          (default: en)
    --year <yyyy>       Year shown on the heatmap         (default: this year)
    --since <date>      Only count usage from YYYY-MM-DD
    --source <name>     claude | codex | all             (default: claude)
    --offline           Use cached model prices, no network at all
    --input <file>      Read a saved `ccusage daily --json` report instead
-o, --out <dir>         Output folder                     (default: current folder)
    --scale <n>         Pixel scale, 1 = Instagram size   (default: 1)
```

Examples:

```bash
npx usagecard -t story --theme ember --lang id -n "Joe"
npx usagecard -t wide --year 2026 -o ./cards
npx ccusage claude daily --json > usage.json && npx usagecard --input usage.json
```

## Privacy

Everything runs on your machine. usagecard reads your local logs through [ccusage](https://github.com/ccusage/ccusage) with its telemetry switched off (`CCUSAGE_TELEMETRY_DISABLED=1`, `DO_NOT_TRACK=1`). The only network request is ccusage fetching current model prices; pass `--offline` to skip it. No logs, names or numbers leave your computer until you share the image yourself.

## Missing history?

Claude Code deletes conversation logs older than 30 days by default, so a first run may only show the last month. To keep more history for next time, raise `cleanupPeriodDays` in `~/.claude/settings.json`:

```json
{ "cleanupPeriodDays": 3650 }
```

## How it works

- `src/data.js` runs ccusage, normalizes the daily report and computes streaks, totals and the peak day.
- `src/templates.js` lays out each card; `src/ui.js` holds themes, strings, the heatmap and shared pieces.
- `src/render.js` renders with [satori](https://github.com/vercel/satori) and [resvg](https://github.com/yisibl/resvg-js). No headless browser, so `npx` stays fast.

Add a template by exporting a function from `src/templates.js` that returns `{ width, height, node }`, and registering it in `TEMPLATES`.

## Development

```bash
npm install
npm test
node src/cli.js --name "Test" -o ./out
```

Not affiliated with or endorsed by Anthropic or any AI provider. MIT licensed.
