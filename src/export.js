// Reads the data export from claude.ai (Settings → Privacy → Export data).
// Only timestamps and who sent each message are used. Message text is never
// read into the stats, stored or sent anywhere.
import { execFile } from 'node:child_process';
import { readFile, readdir, stat } from 'node:fs/promises';
import { homedir, platform } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { classify } from './wrapped.js';

const run = promisify(execFile);
export const PRIVACY_URL = 'https://claude.ai/settings/data-privacy-controls';

const localDate = (ms) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const textOf = (m) =>
  typeof m.text === 'string' && m.text ? m.text : (m.content ?? []).map((p) => (typeof p?.text === 'string' ? p.text : '')).join(' ');

/** Load conversations.json from a .zip, a folder, or the file itself. */
export async function loadExport(path) {
  const info = await stat(path).catch(() => null);
  if (!info) throw new Error(`can't find ${path}`);
  let text;
  if (info.isDirectory()) {
    text = await readFile(join(path, 'conversations.json'), 'utf8').catch(() => {
      throw new Error(`no conversations.json inside ${path}`);
    });
  } else if (path.toLowerCase().endsWith('.zip')) {
    try {
      ({ stdout: text } = await run('unzip', ['-p', path, 'conversations.json'], { maxBuffer: 2 ** 31 - 1, timeout: 120_000 }));
    } catch {
      throw new Error(`couldn't read conversations.json from ${path}. Unzip it yourself and pass the folder instead.`);
    }
  } else {
    text = await readFile(path, 'utf8');
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('conversations.json is not valid JSON. Is this a Claude data export?');
  }
}

/**
 * Turn the export into per-day counts of messages *you* sent.
 * Returns { days, conversations, hours, weekdays, topics, ... } where days match normalize()'s shape
 * (cost = messages) so computeStats works unchanged.
 */
export function summarizeExport(data) {
  const convs = Array.isArray(data) ? data : data?.conversations ?? [];
  const perDay = new Map();
  const hours = Array(24).fill(0);
  const weekdays = Array(7).fill(0);
  const topics = [];
  let conversations = 0;
  for (const c of convs) {
    const msgs = c?.chat_messages ?? c?.messages ?? [];
    let mine = 0;
    let opening = '';
    for (const m of msgs) {
      const who = m?.sender ?? m?.role;
      if (who !== 'human' && who !== 'user') continue;
      const ms = Date.parse(m.created_at ?? m.timestamp ?? '');
      if (Number.isNaN(ms)) continue;
      const day = localDate(ms);
      perDay.set(day, (perDay.get(day) ?? 0) + 1);
      hours[new Date(ms).getHours()]++;
      weekdays[new Date(ms).getDay()]++;
      if (!mine) opening = textOf(m);
      mine++;
    }
    if (mine) {
      conversations++;
      topics.push({ cat: classify(String(c.name ?? ''), opening), messages: mine });
    }
  }
  const days = [...perDay]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, n]) => ({ date, cost: n, input: 0, output: 0, cacheCreate: 0, cacheRead: 0, total: n }));
  const sent = days.reduce((a, d) => a + d.cost, 0);
  return { days, conversations, hours, weekdays, topics, messagesPerConversation: conversations ? sent / conversations : 0 };
}

/** Newest zip in ~/Downloads that holds conversations.json, or null. */
export async function findExportZip(dir = join(homedir(), 'Downloads')) {
  const names = await readdir(dir).catch(() => []);
  const zips = await Promise.all(
    names.filter((n) => n.toLowerCase().endsWith('.zip')).map(async (n) => ({ p: join(dir, n), t: (await stat(join(dir, n))).mtimeMs })),
  );
  for (const { p } of zips.sort((a, b) => b.t - a.t).slice(0, 20)) {
    try {
      const { stdout } = await run('unzip', ['-Z1', p], { timeout: 15_000, maxBuffer: 64 * 2 ** 20 });
      if (stdout.split('\n').includes('conversations.json')) return p;
    } catch {
      /* not a readable zip, skip */
    }
  }
  return null;
}

export const EXPORT_GUIDE = `How to get your Claude data export

  1. Open Claude → Settings → Privacy (opening it for you now):
     ${PRIVACY_URL}
  2. Click "Export data". The export covers your whole account:
     every conversation and project, from day one.
  3. Claude emails you a download link. It can take a few minutes.
  4. Download the .zip into your Downloads folder. Don't unzip it.
  5. Run this again:

     npx usagecard export

usagecard finds the zip by itself, reads only message timestamps
from conversations.json, and turns them into cards. Nothing leaves your machine.`;

/** Open a URL in the default browser. Best effort, never throws. */
export async function openUrl(url) {
  const cmd = platform() === 'darwin' ? ['open', [url]] : platform() === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  await run(...cmd, { timeout: 10_000 }).catch(() => {});
}
