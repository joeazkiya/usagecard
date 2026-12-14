// Writes a fictional claude.ai export (conversations.json) for the README images:
// a daily user on a capped plan whose weekly limit runs out on Thursday and
// resets Friday morning. Usage: node docs/demo-export.mjs <out-folder>
import { writeFile, mkdir } from 'node:fs/promises';
const out = process.argv[2];
let seed = 7;
const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const between = (lo, hi) => Math.round(lo + rand() * (hi - lo));
const RANGE = { 5: [55, 75], 6: [32, 42], 0: [26, 36], 1: [42, 56], 2: [28, 38], 3: [14, 22], 4: [1, 5] };
// Conversation titles, repeated to weight how often each kind comes up.
const TITLES = [
  ...Array(9).fill(['Fix auth bug in Next.js app', 'Debug Supabase query error', 'Refactor React components', 'Write SQL for monthly report']).flat(),
  ...Array(6).fill(['Instagram carousel ideas', 'YouTube script outline', 'TikTok hooks for launch']).flat(),
  ...Array(5).fill(['Landing page copywriting', 'Ad campaign angles', 'SEO plan for blog']).flat(),
  ...Array(4).fill(['Pricing strategy for SaaS', 'Pitch deck feedback', 'Client proposal draft']).flat(),
  ...Array(3).fill(['Market research on competitors', 'Analyze survey data']).flat(),
  ...Array(2).fill(['Rewrite newsletter intro', 'Edit blog article']).flat(),
  'Explain vector databases', 'Weekly meal prep recipe', 'Translate deck to Spanish', 'Weekend trip plan',
];
const HOURS = [9, 10, 10, 11, 13, 14, 15, 15, 16, 16, 17, 20, 21, 22];
const convs = [];
for (let t = Date.UTC(2026, 0, 1); t <= Date.UTC(2026, 11, 14); t += 86_400_000) {
  const d = new Date(t);
  let n = between(...RANGE[d.getUTCDay()]);
  while (n > 0) {
    const k = Math.min(n, between(3, 12));
    n -= k;
    const msgs = [];
    const hr = HOURS[Math.floor(rand() * HOURS.length)];
    for (let i = 0; i < k; i++) {
      const at = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hr - 7, i * 3)).toISOString();
      msgs.push({ uuid: `h${convs.length}-${i}`, sender: 'human', text: 'Can you help me with this?', created_at: at });
      msgs.push({ uuid: `a${convs.length}-${i}`, sender: 'assistant', text: 'Sure.', created_at: at });
    }
    convs.push({ uuid: `c${convs.length}`, name: TITLES[Math.floor(rand() * TITLES.length)], created_at: msgs[0].created_at, chat_messages: msgs });
  }
}
await mkdir(out, { recursive: true });
await writeFile(`${out}/conversations.json`, JSON.stringify(convs));
console.log(convs.length, 'conversations');
