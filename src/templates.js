import { STRINGS, LEVELS, CHAT_LEVELS, h, compact, money, prettyDate, prettyDateYear, heatmap, legend, composition, hoursChart, avatar } from './ui.js';

// ctx.mode is 'cost' (local ccusage logs) or 'chat' (claude.ai data export).
const isChat = (ctx) => ctx.mode === 'chat';
const count = (n, lang) => Math.round(n).toLocaleString(lang === 'id' ? 'id-ID' : 'en-US');
const levelsOf = (ctx) => (isChat(ctx) ? CHAT_LEVELS : LEVELS);

/** The big number: money in cost mode, messages sent in chat mode. */
function headline(ctx) {
  const S = STRINGS[ctx.lang];
  return isChat(ctx) ? { value: count(ctx.stats.activeDays, ctx.lang), label: S.showedUp } : { value: money(ctx.stats.totals.cost), label: S.cost };
}

/** Token breakdown in cost mode, hour-of-day chart in chat mode. */
function bottomChart(ctx, height, fontSize) {
  return isChat(ctx)
    ? hoursChart({ hours: ctx.hours, theme: ctx.theme, lang: ctx.lang, height: height * 6, fontSize })
    : composition({ totals: ctx.stats.totals, theme: ctx.theme, lang: ctx.lang, height, fontSize });
}

function stat({ value, label, theme, valueSize, labelSize, align = 'center' }) {
  return h(
    'div',
    { display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', flex: 1 },
    h('div', { fontSize: valueSize, fontWeight: 600, color: theme.t1, letterSpacing: -0.5 }, value),
    h('div', { fontSize: labelSize, color: theme.t2, marginTop: labelSize * 0.3 }, label),
  );
}

function statValues(ctx) {
  const { stats: s, lang } = ctx;
  const S = STRINGS[lang];
  const chat = isChat(ctx);
  return {
    cost: headline(ctx),
    output: chat ? { value: count(s.totals.cost, lang), label: S.messages } : { value: compact(s.totals.output), label: S.output },
    peak: chat
      ? { value: s.peak ? count(s.peak.cost, lang) : '—', label: S.busiest(prettyDate(s.peak?.date, lang)) }
      : { value: s.peak ? money(s.peak.cost) : '—', label: S.peak(prettyDate(s.peak?.date, lang)) },
    longest: { value: S.days(s.longestStreak), label: S.longest },
    current: { value: S.days(s.currentStreak), label: S.current },
    active: chat ? { value: count(ctx.conversations, lang), label: S.conversations } : { value: String(s.activeDays), label: S.activeDays },
    ...ctx.extraStats, // extra { key: { value, label } } a caller can slot in
  };
}

// Which stat goes where. A caller can override any of these via ctx.slots.
const DEFAULT_SLOTS = { grid: ['cost', 'output', 'peak', 'longest', 'current', 'active'], tiles: ['output', 'peak', 'longest', 'current'], inline: ['cost', 'longest', 'active'] };
const slotsOf = (ctx) => ({ ...DEFAULT_SLOTS, ...ctx.slots });

const subtitleKey = (ctx) => (!isChat(ctx) ? 'subtitle' : ctx.withCode ? 'subtitleChatCode' : 'subtitleChat');

/**
 * Export mode + local Claude Code usage: swap busiest day, current streak and
 * conversations for API cost, lifetime tokens and tokens written in Code.
 */
export function withCodeUsage(ctx, codeTotals) {
  const S = STRINGS[ctx.lang];
  return {
    ...ctx,
    withCode: true,
    extraStats: {
      apiCost: { value: money(codeTotals.cost), label: S.cost },
      lifetimeTokens: { value: compact(codeTotals.tokens), label: S.lifetimeTokens },
      writtenTokens: { value: compact(codeTotals.output), label: S.writtenCode },
      ...ctx.extraStats,
    },
    slots: {
      grid: ['cost', 'output', 'apiCost', 'longest', 'lifetimeTokens', 'writtenTokens'],
      tiles: ['output', 'longest', 'apiCost', 'lifetimeTokens', 'writtenTokens'],
      inline: ['cost', 'longest', 'apiCost'],
      ...ctx.slots,
    },
  };
}

const pairs = (keys) => keys.reduce((out, k, i) => (i % 2 ? out[out.length - 1].push(k) : out.push([k]), out), []);

function header({ ctx, avatarSize, nameSize, subSize }) {
  const { stats, name, theme, lang } = ctx;
  return h(
    'div',
    { display: 'flex', flexDirection: 'column', alignItems: 'center' },
    avatar({ name, theme, size: avatarSize }),
    h('div', { fontSize: nameSize, fontWeight: 600, color: theme.t1, marginTop: avatarSize * 0.18, letterSpacing: -0.5 }, name),
    h('div', { fontSize: subSize, color: theme.t2, marginTop: subSize * 0.35 }, STRINGS[lang][subtitleKey(ctx)](prettyDateYear(stats.firstDate, lang))),
  );
}

function footer({ ctx, size }) {
  return h('div', { fontSize: size, color: ctx.theme.t3, display: 'flex' }, STRINGS[ctx.lang].footer);
}

/** Instagram post, 4:5. */
export function post(ctx) {
  const { stats, theme, lang, year, today } = ctx;
  const v = statValues(ctx);
  const row = (keys) =>
    h(
      'div',
      { display: 'flex', width: '100%' },
      ...keys.flatMap((k, i) => [
        i > 0 ? h('div', { width: 1, backgroundColor: theme.line, alignSelf: 'stretch' }) : null,
        stat({ ...v[k], theme, valueSize: 40, labelSize: 19 }),
      ]),
    );
  return {
    width: 1080,
    height: 1350,
    node: h(
      'div',
      { width: 1080, height: 1350, backgroundColor: theme.bg, display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: '72px 80px 56px', fontFamily: 'Inter' },
      header({ ctx, avatarSize: 136, nameSize: 48, subSize: 23 }),
      h(
        'div',
        { display: 'flex', flexDirection: 'column', gap: 34, marginTop: 60, padding: '40px 0', border: `1.5px solid ${theme.line}`, borderRadius: 24, backgroundColor: theme.panel },
        row(slotsOf(ctx).grid.slice(0, 3)),
        h('div', { height: 1, backgroundColor: theme.line, margin: '0 32px' }),
        row(slotsOf(ctx).grid.slice(3, 6)),
      ),
      h('div', { display: 'flex', flexDirection: 'column', marginTop: 76 }, heatmap({ year, byDate: stats.byDate, today, theme, lang, cell: 13.2, gap: 3.25, labelSize: 16, levels: levelsOf(ctx) })),
      h('div', { display: 'flex', justifyContent: 'flex-end', marginTop: 14 }, legend({ theme, lang, size: 15 })),
      h('div', { display: 'flex', flexDirection: 'column', marginTop: 68 }, bottomChart(ctx, 16, 17)),
      h('div', { flexGrow: 1 }),
      footer({ ctx, size: 16 }),
    ),
  };
}

/** Instagram story, 9:16. Keeps the top and bottom ~200px clear for Instagram's own UI. */
export function story(ctx) {
  const { stats, theme, lang, year, today } = ctx;
  const v = statValues(ctx);
  const tight = slotsOf(ctx).tiles.length > 4; // a third row of tiles needs the space
  const tile = (k) =>
    h(
      'div',
      { display: 'flex', flex: 1, padding: '28px 30px', backgroundColor: theme.panel, border: `1.5px solid ${theme.line}`, borderRadius: 24 },
      stat({ ...v[k], theme, valueSize: 46, labelSize: 21, align: 'left' }),
    );
  return {
    width: 1080,
    height: 1920,
    node: h(
      'div',
      { width: 1080, height: 1920, backgroundColor: theme.bg, display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: '220px 72px 200px', fontFamily: 'Inter' },
      header({ ctx, avatarSize: 132, nameSize: 52, subSize: 24 }),
      h(
        'div',
        { display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: tight ? 40 : 64 },
        h('div', { fontSize: 132, fontWeight: 600, color: theme.t1, letterSpacing: -4 }, headline(ctx).value),
        h('div', { fontSize: 24, color: theme.t2, marginTop: 4 }, headline(ctx).label),
      ),
      h(
        'div',
        { display: 'flex', flexDirection: 'column', gap: 18, marginTop: tight ? 40 : 56 },
        ...pairs(slotsOf(ctx).tiles).map((p) => h('div', { display: 'flex', gap: 18 }, ...p.map(tile))),
      ),
      h('div', { display: 'flex', flexDirection: 'column', marginTop: tight ? 44 : 60 }, heatmap({ year, byDate: stats.byDate, today, theme, lang, cell: 13.5, gap: 3.25, labelSize: 16, levels: levelsOf(ctx) })),
      h('div', { display: 'flex', justifyContent: 'flex-end', marginTop: 14 }, legend({ theme, lang, size: 15 })),
      h('div', { display: 'flex', flexDirection: 'column', marginTop: tight ? 44 : 64 }, bottomChart(ctx, tight ? 15 : 18, 17)),
      h('div', { flexGrow: 1 }),
      h('div', { display: 'flex', justifyContent: 'center' }, footer({ ctx, size: 18 })),
    ),
  };
}

/** Wide heatmap for X/LinkedIn or a README. */
export function wide(ctx) {
  const { stats, theme, lang, year, today, name } = ctx;
  const S = STRINGS[lang];
  const v = statValues(ctx);
  const inline = (k) =>
    h('div', { display: 'flex', alignItems: 'baseline', gap: 10 }, h('div', { fontSize: 30, fontWeight: 600, color: theme.t1 }, v[k].value), h('div', { fontSize: 18, color: theme.t2 }, v[k].label));
  return {
    width: 1600,
    height: 580,
    node: h(
      'div',
      { width: 1600, height: 580, backgroundColor: theme.bg, display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: '56px 64px 44px', fontFamily: 'Inter' },
      h(
        'div',
        { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' },
        h(
          'div',
          { display: 'flex', flexDirection: 'column' },
          h('div', { fontSize: 36, fontWeight: 600, color: theme.t1, letterSpacing: -0.5 }, `${name} · ${S.year(year)}`),
          h('div', { fontSize: 19, color: theme.t2, marginTop: 6 }, S[subtitleKey(ctx)](prettyDateYear(stats.firstDate, lang))),
        ),
        h('div', { display: 'flex', gap: 40 }, ...slotsOf(ctx).inline.map(inline)),
      ),
      h('div', { display: 'flex', marginTop: 44 }, heatmap({ year, byDate: stats.byDate, today, theme, lang, cell: 22, gap: 4, labelSize: 18, levels: levelsOf(ctx) })),
      h('div', { flexGrow: 1 }),
      h('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, footer({ ctx, size: 16 }), legend({ theme, lang, size: 16 })),
    ),
  };
}

const STORY = { width: 1080, height: 1920 };
const storyRoot = (theme, ...kids) =>
  h('div', { ...STORY, backgroundColor: theme.bg, display: 'flex', flexDirection: 'column', boxSizing: 'border-box', padding: '220px 80px 200px', fontFamily: 'Inter' }, ...kids);

function miniHeader(ctx) {
  const { name, theme } = ctx;
  return h(
    'div',
    { display: 'flex', alignItems: 'center', gap: 22 },
    avatar({ name, theme, size: 72 }),
    h('div', { fontSize: 30, fontWeight: 600, color: theme.t1 }, name),
  );
}

/** Wrapped story: top topics, ranked. Export mode only. */
export function topics(ctx) {
  const { theme, lang, year } = ctx;
  const S = STRINGS[lang];
  const list = ctx.topics.list;
  const max = Math.max(1, ...list.map((t) => t.messages));
  const row = (t, i) =>
    h(
      'div',
      { display: 'flex', alignItems: 'center', gap: 32 },
      h('div', { width: 70, fontSize: 64, fontWeight: 600, color: i === 0 ? theme.ramp[4] : theme.t3, letterSpacing: -2 }, String(i + 1)),
      h(
        'div',
        { display: 'flex', flexDirection: 'column', flex: 1 },
        h('div', { fontSize: 42, fontWeight: 600, color: theme.t1, letterSpacing: -0.5 }, t.name),
        h('div', { fontSize: 24, color: theme.t2, marginTop: 6 }, `${S.msgs(count(t.messages, lang))} · ${Math.round(t.share * 100)}%`),
        h('div', { display: 'flex', height: 12, borderRadius: 6, backgroundColor: theme.empty, marginTop: 16 }, h('div', { width: `${(t.messages / max) * 100}%`, height: 12, borderRadius: 6, backgroundColor: i === 0 ? theme.ramp[4] : theme.ramp[2] })),
      ),
    );
  return {
    ...STORY,
    node: storyRoot(
      theme,
      miniHeader(ctx),
      h('div', { fontSize: 92, fontWeight: 600, color: theme.t1, letterSpacing: -3, marginTop: 72, lineHeight: 1.05 }, S.topicsTitle),
      h('div', { fontSize: 30, color: theme.t2, marginTop: 18 }, S.topicsSub(year)),
      h('div', { display: 'flex', flexDirection: 'column', gap: 52, marginTop: 80 }, ...list.map(row)),
      h('div', { flexGrow: 1 }),
      h('div', { display: 'flex', justifyContent: 'space-between', fontSize: 18, color: theme.t3 }, h('div', {}, S.topicsNote), h('div', {}, 'usagecard')),
    ),
  };
}

/** Wrapped story: one personality, backed by the user's own numbers. Export mode only. */
export function persona(ctx) {
  const { theme, lang, year, stats } = ctx;
  const S = STRINGS[lang];
  const trait = (value, label) =>
    h(
      'div',
      { display: 'flex', flexDirection: 'column', padding: '30px 34px', backgroundColor: theme.panel, border: `1.5px solid ${theme.line}`, borderRadius: 24 },
      h('div', { fontSize: 44, fontWeight: 600, color: theme.t1, letterSpacing: -0.5 }, value),
      h('div', { fontSize: 22, color: theme.t2, marginTop: 6 }, label),
    );
  const peak = ctx.hours.indexOf(Math.max(...ctx.hours));
  const traits = [
    trait(S.days(stats.longestStreak), S.longest),
    trait(ctx.busiestWeekday, S.busiestWeekday),
    trait(`${String(peak).padStart(2, '0')}:00`, S.peakHour),
    ctx.topics.list[0] ? trait(ctx.topics.list[0].name, S.topTopic) : null,
  ].filter(Boolean);
  return {
    ...STORY,
    node: storyRoot(
      theme,
      miniHeader(ctx),
      h('div', { fontSize: 30, color: theme.ramp[4], marginTop: 96 }, S.personaKicker(year)),
      h('div', { fontSize: 116, fontWeight: 600, color: theme.t1, letterSpacing: -4, lineHeight: 1.02, marginTop: 20 }, ctx.persona.name),
      h('div', { fontSize: 38, color: theme.t2, lineHeight: 1.3, marginTop: 32 }, ctx.persona.line),
      h('div', { display: 'flex', flexDirection: 'column', gap: 18, marginTop: 80 }, ...traits),
      h('div', { flexGrow: 1 }),
      h('div', { display: 'flex', justifyContent: 'center' }, footer({ ctx, size: 18 })),
    ),
  };
}

export const TEMPLATES = { post, story, wide };
/** Extra Wrapped cards that need a claude.ai export. */
export const WRAPPED = { topics, persona };
