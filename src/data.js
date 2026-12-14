import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const TIMEOUT_MS = 120_000;

/** Run the bundled ccusage CLI and return its parsed JSON report. */
export function runCcusage({ source = 'claude', since, offline = false, timezone } = {}) {
  const bin = require.resolve('ccusage/src/cli.js');
  const args = source === 'all' ? ['daily'] : [source, 'daily'];
  args.push('--json');
  if (since) args.push('--since', since.replaceAll('-', ''));
  if (offline) args.push('--offline');
  if (timezone) args.push('--timezone', timezone);

  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bin, ...args], {
      env: { ...process.env, CCUSAGE_TELEMETRY_DISABLED: '1', DO_NOT_TRACK: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    let err = '';
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`ccusage took longer than ${TIMEOUT_MS / 1000}s`));
    }, TIMEOUT_MS);
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (err += d));
    child.on('error', (e) => {
      clearTimeout(timer);
      reject(e);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) return reject(new Error(`ccusage exited with code ${code}: ${err.trim().slice(0, 500)}`));
      try {
        resolve(JSON.parse(out));
      } catch {
        reject(new Error('Could not parse ccusage output as JSON'));
      }
    });
  });
}

export async function readReport(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

/** Normalize a ccusage daily report to [{date, cost, input, output, cacheCreate, cacheRead, total}]. */
export function normalize(report) {
  const rows = Array.isArray(report) ? report : report?.daily ?? [];
  return rows
    .map((r) => {
      const input = r.inputTokens ?? 0;
      const output = r.outputTokens ?? 0;
      const cacheCreate = r.cacheCreationTokens ?? 0;
      const cacheRead = r.cacheReadTokens ?? 0;
      return {
        date: String(r.date ?? r.period ?? '').slice(0, 10),
        cost: r.totalCost ?? r.cost ?? 0,
        input,
        output,
        cacheCreate,
        cacheRead,
        total: r.totalTokens ?? input + output + cacheCreate + cacheRead,
      };
    })
    .filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.date))
    .sort((a, b) => a.date.localeCompare(b.date));
}

const DAY = 86_400_000;
const toUTC = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
export const isoOf = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * Compute card statistics. `today` is an ISO date (YYYY-MM-DD) in the user's local calendar.
 * A day counts as active when it has any tokens.
 */
export function computeStats(days, today) {
  const active = days.filter((d) => d.total > 0);
  const sum = (k) => active.reduce((s, d) => s + d[k], 0);

  let longest = 0;
  let run = 0;
  let prev = null;
  for (const d of active) {
    const t = toUTC(d.date);
    run = prev !== null && t - prev === DAY ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = t;
  }

  // Current streak: counts back from today; a streak that ended yesterday still counts (today not over yet).
  const set = new Set(active.map((d) => d.date));
  let cursor = toUTC(today);
  if (!set.has(isoOf(cursor))) cursor -= DAY;
  let current = 0;
  while (set.has(isoOf(cursor))) {
    current++;
    cursor -= DAY;
  }

  const peak = active.reduce((best, d) => (!best || d.cost > best.cost ? d : best), null);
  const totals = {
    cost: sum('cost'),
    input: sum('input'),
    output: sum('output'),
    cacheCreate: sum('cacheCreate'),
    cacheRead: sum('cacheRead'),
  };
  totals.tokens = totals.input + totals.output + totals.cacheCreate + totals.cacheRead;

  return {
    totals,
    activeDays: active.length,
    firstDate: active[0]?.date ?? null,
    lastDate: active.at(-1)?.date ?? null,
    peak: peak ? { date: peak.date, cost: peak.cost } : null,
    longestStreak: longest,
    currentStreak: current,
    byDate: Object.fromEntries(active.map((d) => [d.date, d.cost])),
  };
}

export function localToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
