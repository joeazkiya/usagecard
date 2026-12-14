import { STRINGS, h, compact, money, prettyDate, prettyDateYear, heatmap, legend, composition, avatar } from './ui.js';

function stat({ value, label, theme, valueSize, labelSize, align = 'center' }) {
  return h(
    'div',
    { display: 'flex', flexDirection: 'column', alignItems: align === 'center' ? 'center' : 'flex-start', flex: 1 },
    h('div', { fontSize: valueSize, fontWeight: 600, color: theme.t1, letterSpacing: -0.5 }, value),
    h('div', { fontSize: labelSize, color: theme.t2, marginTop: labelSize * 0.3 }, label),
  );
}

function statValues(s, lang) {
  const S = STRINGS[lang];
  return {
    cost: { value: money(s.totals.cost), label: S.cost },
    output: { value: compact(s.totals.output), label: S.output },
    peak: { value: s.peak ? money(s.peak.cost) : '—', label: S.peak(prettyDate(s.peak?.date, lang)) },
    longest: { value: S.days(s.longestStreak), label: S.longest },
    current: { value: S.days(s.currentStreak), label: S.current },
    active: { value: String(s.activeDays), label: S.activeDays },
  };
}

function header({ ctx, avatarSize, nameSize, subSize }) {
  const { stats, name, theme, lang } = ctx;
  return h(
    'div',
    { display: 'flex', flexDirection: 'column', alignItems: 'center' },
    avatar({ name, theme, size: avatarSize }),
    h('div', { fontSize: nameSize, fontWeight: 600, color: theme.t1, marginTop: avatarSize * 0.18, letterSpacing: -0.5 }, name),
    h('div', { fontSize: subSize, color: theme.t2, marginTop: subSize * 0.35 }, STRINGS[lang].subtitle(prettyDateYear(stats.firstDate, lang))),
  );
}

function footer({ ctx, size }) {
  return h('div', { fontSize: size, color: ctx.theme.t3, display: 'flex' }, STRINGS[ctx.lang].footer);
}

/** Instagram post, 4:5. */
export function post(ctx) {
  const { stats, theme, lang, year, today } = ctx;
  const v = statValues(stats, lang);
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
        row(['cost', 'output', 'peak']),
        h('div', { height: 1, backgroundColor: theme.line, margin: '0 32px' }),
        row(['longest', 'current', 'active']),
      ),
      h('div', { display: 'flex', flexDirection: 'column', marginTop: 76 }, heatmap({ year, byDate: stats.byDate, today, theme, lang, cell: 13.2, gap: 3.25, labelSize: 16 })),
      h('div', { display: 'flex', justifyContent: 'flex-end', marginTop: 14 }, legend({ theme, lang, size: 15 })),
      h('div', { display: 'flex', flexDirection: 'column', marginTop: 68 }, composition({ totals: stats.totals, theme, lang, height: 16, fontSize: 17 })),
      h('div', { flexGrow: 1 }),
      footer({ ctx, size: 16 }),
    ),
  };
}

/** Instagram story, 9:16. Keeps the top and bottom ~200px clear for Instagram's own UI. */
export function story(ctx) {
  const { stats, theme, lang, year, today } = ctx;
  const v = statValues(stats, lang);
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
        { display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: 64 },
        h('div', { fontSize: 132, fontWeight: 600, color: theme.t1, letterSpacing: -4 }, money(stats.totals.cost)),
        h('div', { fontSize: 24, color: theme.t2, marginTop: 4 }, STRINGS[lang].cost),
      ),
      h(
        'div',
        { display: 'flex', flexDirection: 'column', gap: 18, marginTop: 56 },
        h('div', { display: 'flex', gap: 18 }, tile('output'), tile('peak')),
        h('div', { display: 'flex', gap: 18 }, tile('longest'), tile('current')),
      ),
      h('div', { display: 'flex', flexDirection: 'column', marginTop: 60 }, heatmap({ year, byDate: stats.byDate, today, theme, lang, cell: 13.5, gap: 3.25, labelSize: 16 })),
      h('div', { display: 'flex', justifyContent: 'flex-end', marginTop: 14 }, legend({ theme, lang, size: 15 })),
      h('div', { display: 'flex', flexDirection: 'column', marginTop: 64 }, composition({ totals: stats.totals, theme, lang, height: 18, fontSize: 17 })),
      h('div', { flexGrow: 1 }),
      h('div', { display: 'flex', justifyContent: 'center' }, footer({ ctx, size: 18 })),
    ),
  };
}

/** Wide heatmap for X/LinkedIn or a README. */
export function wide(ctx) {
  const { stats, theme, lang, year, today, name } = ctx;
  const S = STRINGS[lang];
  const v = statValues(stats, lang);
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
          h('div', { fontSize: 19, color: theme.t2, marginTop: 6 }, S.subtitle(prettyDateYear(stats.firstDate, lang))),
        ),
        h('div', { display: 'flex', gap: 40 }, inline('cost'), inline('longest'), inline('active')),
      ),
      h('div', { display: 'flex', marginTop: 44 }, heatmap({ year, byDate: stats.byDate, today, theme, lang, cell: 22, gap: 4, labelSize: 18 })),
      h('div', { flexGrow: 1 }),
      h('div', { display: 'flex', justifyContent: 'space-between', alignItems: 'center' }, footer({ ctx, size: 16 }), legend({ theme, lang, size: 16 })),
    ),
  };
}

export const TEMPLATES = { post, story, wide };
