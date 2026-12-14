#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { userInfo } from 'node:os';
import { join, resolve } from 'node:path';
import { runCcusage, readReport, normalize, computeStats, localToday } from './data.js';
import { TEMPLATES } from './templates.js';
import { THEMES, STRINGS } from './ui.js';
import { toPng } from './render.js';

const HELP = `usagecard — turn your local AI coding usage into shareable PNG cards

Usage: npx usagecard [options]

Options
  -t, --template <name>   post | story | wide | all        (default: all)
  -n, --name <text>       Name shown on the card           (default: your OS username)
      --theme <name>      ${Object.keys(THEMES).join(' | ')}                  (default: ocean)
      --lang <code>       ${Object.keys(STRINGS).join(' | ')}                              (default: en)
      --year <yyyy>       Year shown on the heatmap         (default: this year)
      --since <date>      Only count usage from YYYY-MM-DD
      --source <name>     claude | codex | all             (default: claude)
      --offline           Use cached model prices, no network at all
      --input <file>      Read a saved \`ccusage daily --json\` report instead
  -o, --out <dir>         Output folder                     (default: current folder)
      --scale <n>         Pixel scale, 1 = Instagram size   (default: 1)
  -h, --help              Show this help

Everything runs on your machine. Your logs are never uploaded.`;

async function main() {
  const { values: o } = parseArgs({
    options: {
      template: { type: 'string', short: 't', default: 'all' },
      name: { type: 'string', short: 'n' },
      theme: { type: 'string', default: 'ocean' },
      lang: { type: 'string', default: 'en' },
      year: { type: 'string' },
      since: { type: 'string' },
      source: { type: 'string', default: 'claude' },
      offline: { type: 'boolean', default: false },
      input: { type: 'string' },
      out: { type: 'string', short: 'o', default: '.' },
      scale: { type: 'string', default: '1' },
      help: { type: 'boolean', short: 'h', default: false },
    },
  });
  if (o.help) return console.log(HELP);

  const fail = (msg) => {
    console.error(`usagecard: ${msg}`);
    process.exit(1);
  };
  const names = o.template === 'all' ? Object.keys(TEMPLATES) : [o.template];
  if (names.some((n) => !TEMPLATES[n])) fail(`unknown template "${o.template}". Use ${Object.keys(TEMPLATES).join(', ')} or all.`);
  if (!THEMES[o.theme]) fail(`unknown theme "${o.theme}". Use ${Object.keys(THEMES).join(', ')}.`);
  if (!STRINGS[o.lang]) fail(`unknown language "${o.lang}". Use ${Object.keys(STRINGS).join(', ')}.`);
  if (o.since && !/^\d{4}-\d{2}-\d{2}$/.test(o.since)) fail('--since must look like 2026-03-01');
  if (!['claude', 'codex', 'all'].includes(o.source)) fail('--source must be claude, codex or all');
  const scale = Number(o.scale);
  if (!(scale > 0 && scale <= 4)) fail('--scale must be between 0 and 4');

  const today = localToday();
  const year = o.year ? Number(o.year) : Number(today.slice(0, 4));
  if (!Number.isInteger(year) || year < 2020 || year > 2100) fail('--year must be a 4-digit year');

  process.stderr.write(o.input ? `Reading ${o.input}…\n` : 'Reading local usage logs with ccusage…\n');
  const report = o.input ? await readReport(o.input) : await runCcusage({ source: o.source, since: o.since, offline: o.offline });
  let days = normalize(report);
  if (o.since) days = days.filter((d) => d.date >= o.since);
  const stats = computeStats(days, today);
  if (stats.activeDays === 0) {
    fail(
      'no usage found. If you use Claude Code, note it deletes logs older than 30 days by default; ' +
        'set "cleanupPeriodDays" higher in ~/.claude/settings.json to keep more history.',
    );
  }

  const ctx = { stats, name: o.name || userInfo().username, theme: THEMES[o.theme], lang: o.lang, year, today };
  const outDir = resolve(o.out);
  await mkdir(outDir, { recursive: true });
  for (const n of names) {
    const png = await toPng(TEMPLATES[n](ctx), scale);
    const file = join(outDir, `usagecard-${n}.png`);
    await writeFile(file, png);
    console.log(file);
  }
}

main().catch((e) => {
  console.error(`usagecard: ${e.message}`);
  process.exit(1);
});
