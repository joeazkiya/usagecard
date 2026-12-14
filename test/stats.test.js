import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, computeStats } from '../src/data.js';
import { compact, money, pct } from '../src/ui.js';
import { TEMPLATES } from '../src/templates.js';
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
