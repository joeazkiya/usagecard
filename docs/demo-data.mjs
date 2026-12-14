// Generates docs/demo.json: a fictional heavy user for the README images.
// Pattern: uses Claude every day on a capped plan whose weekly limit runs out
// on Thursday and resets Friday morning, so Friday is the busiest day and
// Thursday is nearly empty. Seeded, so the output is the same every run.
import { writeFile } from 'node:fs/promises';

let seed = 42;
const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const between = (lo, hi) => lo + rand() * (hi - lo);

// Daily API-equivalent cost range (USD) by weekday, 0 = Sunday.
const RANGE = {
  5: [130, 180], // Fri: limit just reset
  6: [80, 110],
  0: [70, 100],
  1: [100, 140],
  2: [70, 95],
  3: [40, 60], // Wed: rationing what's left
  4: [4, 18], // Thu: limit hit early
};

const start = Date.UTC(2026, 0, 1);
const end = Date.UTC(2026, 11, 14);
const daily = [];
for (let t = start; t <= end; t += 86_400_000) {
  const d = new Date(t);
  const ramp = 0.75 + 0.25 * ((t - start) / (end - start)); // slowly gets heavier
  const cost = between(...RANGE[d.getUTCDay()]) * ramp;
  const cacheReadTokens = Math.round(cost * between(1.8e6, 2.1e6));
  const cacheCreationTokens = Math.round(cost * between(45e3, 60e3));
  const outputTokens = Math.round(cost * between(4.5e3, 6e3));
  const inputTokens = Math.round(cost * between(200, 300));
  daily.push({
    date: d.toISOString().slice(0, 10),
    inputTokens,
    outputTokens,
    cacheCreationTokens,
    cacheReadTokens,
    totalTokens: inputTokens + outputTokens + cacheCreationTokens + cacheReadTokens,
    totalCost: Math.round(cost * 100) / 100,
  });
}
await writeFile(new URL('./demo.json', import.meta.url), JSON.stringify({ daily }));
console.log(`${daily.length} days, $${Math.round(daily.reduce((a, r) => a + r.totalCost, 0))}`);
