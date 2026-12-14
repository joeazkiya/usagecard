import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, computeStats } from '../src/data.js';
import { compact, money, pct } from '../src/ui.js';
import { TEMPLATES, WRAPPED } from '../src/templates.js';
import { THEMES } from '../src/ui.js';
import { toPng } from '../src/render.js';

const row = (date, cost, output = 10) => ({ date, totalCost: cost, inputTokens: 1, outputTokens: output, cacheCreationTokens: 5, cacheReadTokens: 100 });

test('normalize accepts ccusage {daily} reports and sorts by date', () => {
  const days = normalize({ daily: [row('2026-03-02', 2), row('2026-03-01', 1)] });
  assert.deepEqual(days.map((d) => d.date), ['2026-03-01', '2026-03-02']);
  assert.equal(days[0].total, 116);
});

test('streaks: longest run and a current streak that includes today', () => {
  const days = normalize({ daily: ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-10', '2026-01-11'].map((d) => row(d, 1)) });
  const s = computeStats(days, '2026-01-11');
  assert.equal(s.longestStreak, 3);
  assert.equal(s.currentStreak, 2);
});

test('current streak still counts when today has no usage yet', () => {
  const days = normalize({ daily: ['2026-01-09', '2026-01-10'].map((d) => row(d, 1)) });
  assert.equal(computeStats(days, '2026-01-11').currentStreak, 2);
  assert.equal(computeStats(days, '2026-01-12').currentStreak, 0);
});

test('streak spans month and year boundaries', () => {
  const days = normalize({ daily: ['2025-12-31', '2026-01-01', '2026-02-28', '2026-03-01'].map((d) => row(d, 1)) });
  assert.equal(computeStats(days, '2026-03-01').longestStreak, 2);
});

test('totals, active days and peak day', () => {
  const days = normalize({ daily: [row('2026-05-01', 3, 100), row('2026-05-02', 9, 50), row('2026-05-03', 0, 0)] });
  days[2].total = 0;
  const s = computeStats(days, '2026-05-03');
  assert.equal(s.activeDays, 2);
  assert.equal(s.totals.output, 150);
  assert.deepEqual(s.peak, { date: '2026-05-02', cost: 9 });
});

test('empty data gives zeros, not crashes', () => {
  const s = computeStats([], '2026-05-03');
  assert.equal(s.activeDays, 0);
  assert.equal(s.peak, null);
  assert.equal(s.currentStreak, 0);
});

test('number formatting', () => {
  assert.equal(compact(14_499_741_379), '14.5B');
  assert.equal(compact(382_089_911), '382.1M');
  assert.equal(compact(1_832_037), '1.83M');
  assert.equal(compact(950), '950');
  assert.equal(money(7191.8), '$7,192');
  assert.equal(money(10_938), '$10.9K');
  assert.equal(pct(1, 100_000), '<0.1%');
});

test('every template renders a PNG with a tiny dataset', async () => {
  const stats = computeStats(normalize({ daily: [row('2026-06-01', 5)] }), '2026-06-01');
  for (const [name, tpl] of Object.entries(TEMPLATES)) {
    const png = await toPng(tpl({ stats, name: 'Test User', theme: THEMES.ember, lang: 'id', year: 2026, today: '2026-06-01' }));
    assert.equal(png.subarray(1, 4).toString(), 'PNG', name);
  }
});

// --- claude.ai data export -------------------------------------------------
import { summarizeExport, loadExport } from '../src/export.js';
import { mkdtemp, writeFile as wf } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join as pjoin } from 'node:path';

const msg = (sender, at) => ({ sender, text: 'x', created_at: at });
const fakeExport = [
  { uuid: 'a', chat_messages: [msg('human', '2026-03-02T12:00:00Z'), msg('assistant', '2026-03-02T12:00:05Z'), msg('human', '2026-03-02T12:10:00Z')] },
  { uuid: 'b', chat_messages: [msg('human', '2026-03-03T12:00:00Z'), msg('human', 'not a date')] },
  { uuid: 'c', chat_messages: [msg('assistant', '2026-03-04T12:00:00Z')] },
];

test('export: counts only your messages, per local day, and conversations you wrote in', () => {
  const { days, conversations, hours } = summarizeExport(fakeExport);
  assert.deepEqual(days.map((d) => [d.date, d.cost]), [['2026-03-02', 2], ['2026-03-03', 1]]);
  assert.equal(conversations, 2);
  assert.equal(hours.reduce((a, b) => a + b, 0), 3);
});

test('export: loads conversations.json from a folder and rejects a missing path', async () => {
  const dir = await mkdtemp(pjoin(tmpdir(), 'usagecard-'));
  await wf(pjoin(dir, 'conversations.json'), JSON.stringify(fakeExport));
  assert.equal((await loadExport(dir)).length, 3);
  await assert.rejects(loadExport(pjoin(dir, 'nope.zip')), /can't find/);
});

test('every template renders in chat mode', async () => {
  const { days, conversations, hours } = summarizeExport(fakeExport);
  const ctx = { stats: computeStats(days, '2026-03-05'), name: 'Test', theme: THEMES.ocean, lang: 'en', year: 2026, today: '2026-03-05', mode: 'chat', conversations, hours, topics: { list: [{ name: 'Coding & debugging', messages: 3, share: 1 }] }, persona: { name: 'The Daily Regular', line: 'x' }, busiestWeekday: 'Mondays' };
  for (const t of [...Object.values(TEMPLATES), ...Object.values(WRAPPED)]) {
    const png = await toPng(t(ctx), 0.25);
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
  }
});

// --- Wrapped insights -------------------------------------------------------
import { classify, topTopics, personality } from '../src/wrapped.js';

test('topics: universal categories, word-start matching, no match is null', () => {
  assert.equal(classify('Fix Supabase RLS error').en, 'Coding & debugging');
  assert.equal(classify('Resep rendang').en, 'Health & everyday life');
  assert.equal(classify('Building a house'), null); // "ui" must not match inside "building"
  const { list } = topTopics([{ cat: classify('Instagram carousel'), messages: 5 }, { cat: null, messages: 5 }], 'en');
  assert.deepEqual(list.map((t) => [t.name, t.share]), [['Content & social media', 0.5]]);
});

test('personality: long streaks win, then time-of-day and weekday rhythm', () => {
  const base = { firstDate: '2026-01-01', lastDate: '2026-03-01', activeDays: 20, longestStreak: 5 };
  const flat = Array(24).fill(1);
  const week = [1, 1, 1, 1, 1, 1, 1];
  assert.equal(personality({ stats: { ...base, longestStreak: 90 }, hours: flat, weekdays: week, messagesPerConversation: 3 }, 'en').name, 'The Unstoppable');
  const night = flat.map((v, i) => (i >= 22 || i < 2 ? 20 : v));
  assert.equal(personality({ stats: base, hours: night, weekdays: week, messagesPerConversation: 3 }, 'en').name, 'The Night Owl');
  assert.equal(personality({ stats: base, hours: flat, weekdays: [1, 1, 1, 1, 0, 9, 1], messagesPerConversation: 3 }, 'en').name, 'The Friday Sprinter');
});

// --- export + Claude Code usage ---------------------------------------------
import { withCodeUsage } from '../src/templates.js';

test('export + Claude Code: cost and token stats replace busiest day, current streak and conversations', async () => {
  const { days, conversations, hours } = summarizeExport(fakeExport);
  const base = { stats: computeStats(days, '2026-03-05'), name: 'Test', theme: THEMES.ocean, lang: 'en', year: 2026, today: '2026-03-05', mode: 'chat', conversations, hours, topics: { list: [] }, persona: { name: 'X', line: 'y' }, busiestWeekday: 'Mondays' };
  const ctx = withCodeUsage(base, { cost: 1234, tokens: 5e9, output: 2e7 });
  assert.deepEqual(ctx.slots.grid, ['cost', 'output', 'apiCost', 'longest', 'lifetimeTokens', 'writtenTokens']);
  assert.equal(ctx.extraStats.apiCost.value, '$1,234');
  assert.equal(ctx.extraStats.lifetimeTokens.value, '5B');
  for (const t of Object.values(TEMPLATES)) assert.equal((await toPng(t(ctx), 0.25)).subarray(1, 4).toString(), 'PNG');
});
