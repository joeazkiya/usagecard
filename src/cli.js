#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { userInfo } from 'node:os';
import { join, resolve } from 'node:path';
import { runCcusage, readReport, normalize, computeStats, localToday } from './data.js';
import { TEMPLATES, WRAPPED, withCodeUsage } from './templates.js';
import { topTopics, personality, busiestWeekday } from './wrapped.js';
import { loadExport, summarizeExport, findExportZip, openUrl, EXPORT_GUIDE, PRIVACY_URL } from './export.js';
import { THEMES, STRINGS } from './ui.js';
import { toPng } from './render.js';

const HELP = `usagecard — turn your AI usage into shareable PNG cards

Usage
  npx usagecard [options]           Cards from local Claude Code / Codex logs
  npx usagecard export [options]    Cards from your claude.ai data export
                                    (finds the zip in ~/Downloads, or walks
                                    you through exporting it first)

Options
  -t, --template <name>   post | story | wide | all        (default: all)
                          export also has: topics | persona
  -n, --name <text>       Name shown on the card           (default: your OS username)
      --theme <name>      ${Object.keys(THEMES).join(' | ')}                  (default: ocean)
      --lang <code>       ${Object.keys(STRINGS).join(' | ')}                              (default: en)
      --year <yyyy>       Year shown on the heatmap         (default: this year)
      --since <date>      Only count usage from YYYY-MM-DD
      --source <name>     claude | codex | all             (default: claude)
      --offline           Use cached model prices, no network at all
      --input <file>      Read a saved \`ccusage daily --json\` report instead
                          (export mode: the Claude Code usage to add)
      --export <path>     Read a claude.ai export (.zip, folder or conversations.json)
      --chat-only         Export mode: skip local Claude Code usage (cost, tokens)
  -o, --out <dir>         Output folder                     (default: current folder)
      --scale <n>         Pixel scale, 1 = Instagram size   (default: 1)
  -h, --help              Show this help

Everything runs on your machine. Your logs are never uploaded.`;

async function main() {
  const { values: o, positionals } = parseArgs({
    allowPositionals: true,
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
      export: { type: 'string' },
      'chat-only': { type: 'boolean', default: false },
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
  if (!THEMES[o.theme]) fail(`unknown theme "${o.theme}". Use ${Object.keys(THEMES).join(', ')}.`);
  if (!STRINGS[o.lang]) fail(`unknown language "${o.lang}". Use ${Object.keys(STRINGS).join(', ')}.`);
  if (o.since && !/^\d{4}-\d{2}-\d{2}$/.test(o.since)) fail('--since must look like 2026-03-01');
  if (!['claude', 'codex', 'all'].includes(o.source)) fail('--source must be claude, codex or all');
  const scale = Number(o.scale);
  if (!(scale > 0 && scale <= 4)) fail('--scale must be between 0 and 4');

  const today = localToday();
  const year = o.year ? Number(o.year) : Number(today.slice(0, 4));
  if (!Number.isInteger(year) || year < 2020 || year > 2100) fail('--year must be a 4-digit year');

  if (positionals.length && !(positionals[0] === 'export' && positionals.length <= 2)) fail(`unknown command "${positionals.join(' ')}". Try --help.`);
  const exportMode = positionals[0] === 'export' || o.export !== undefined;
  const available = exportMode ? { ...TEMPLATES, ...WRAPPED } : TEMPLATES;
  const names = o.template === 'all' ? Object.keys(available) : [o.template];
  if (names.some((n) => !available[n])) {
    fail(
      WRAPPED[o.template]
        ? `the ${o.template} card needs your claude.ai export: npx usagecard export -t ${o.template}`
        : `unknown template "${o.template}". Use ${Object.keys(available).join(', ')} or all.`,
    );
  }

  let days;
  let extra = { mode: 'cost' };
  if (exportMode) {
    let path = o.export ?? positionals[1];
    if (!path) {
      process.stderr.write('Looking for a Claude data export in ~/Downloads…\n');
      path = await findExportZip();
    }
    if (!path) {
      console.log(EXPORT_GUIDE);
      await openUrl(PRIVACY_URL);
      return;
    }
    process.stderr.write(`Reading ${path}…\n`);
    const summary = summarizeExport(await loadExport(path));
    days = summary.days;
    extra = { mode: 'chat', summary };
    // Cost and tokens aren't in the export; add them from local Claude Code logs when there are any.
    if (!o['chat-only']) {
      try {
        process.stderr.write(o.input ? `Reading ${o.input}…\n` : 'Adding Claude Code usage from local logs…\n');
        const report = o.input ? await readReport(o.input) : await runCcusage({ source: 'claude', since: o.since, offline: o.offline });
        const code = computeStats(normalize(report), today);
        if (code.totals.tokens > 0) extra.codeTotals = code.totals;
      } catch {
        process.stderr.write('No Claude Code usage found, making chat-only cards.\n');
      }
    }
  } else {
    process.stderr.write(o.input ? `Reading ${o.input}…\n` : 'Reading local usage logs with ccusage…\n');
    const report = o.input ? await readReport(o.input) : await runCcusage({ source: o.source, since: o.since, offline: o.offline });
    days = normalize(report);
  }
  if (o.since) days = days.filter((d) => d.date >= o.since);
  const stats = computeStats(days, today);
  if (stats.activeDays === 0) {
    fail(
      exportMode
        ? 'no messages found in that export. Make sure it is the zip Claude emailed you (it contains conversations.json).'
        : 'no usage found. If you use Claude Code, note it deletes logs older than 30 days by default; ' +
            'set "cleanupPeriodDays" higher in ~/.claude/settings.json to keep more history. ' +
            'Or try `npx usagecard export` to use your claude.ai data export.',
    );
  }

  let ctx = { stats, name: o.name || userInfo().username, theme: THEMES[o.theme], lang: o.lang, year, today, mode: extra.mode };
  if (extra.summary) {
    const x = extra.summary;
    Object.assign(ctx, {
      conversations: x.conversations,
      hours: x.hours,
      topics: topTopics(x.topics, o.lang),
      persona: personality({ stats, hours: x.hours, weekdays: x.weekdays, messagesPerConversation: x.messagesPerConversation }, o.lang),
      busiestWeekday: busiestWeekday(x.weekdays, o.lang),
    });
    if (extra.codeTotals) ctx = withCodeUsage(ctx, extra.codeTotals);
  }
  const outDir = resolve(o.out);
  await mkdir(outDir, { recursive: true });
  for (const n of names) {
    const png = await toPng(available[n](ctx), scale);
    const file = join(outDir, `usagecard-${n}.png`);
    await writeFile(file, png);
    console.log(file);
  }
}

main().catch((e) => {
  console.error(`usagecard: ${e.message}`);
  process.exit(1);
});
