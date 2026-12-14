// Shared building blocks for templates. Satori requires display:flex on any div with more than one child.

export const THEMES = {
  ocean: { bg: '#101215', panel: '#171a1f', line: '#262a31', t1: '#f1f2f4', t2: '#9aa0a9', t3: '#6b717b', empty: '#1f2329', ramp: ['#0c3d6e', '#145a9e', '#2f7fd0', '#6fa9e6', '#b8d6f6'] },
  ember: { bg: '#141110', panel: '#1c1816', line: '#2e2724', t1: '#f4f0ee', t2: '#a89d97', t3: '#766c67', empty: '#251f1c', ramp: ['#6b2a12', '#9c3d17', '#d4592a', '#f08b5c', '#f8c3a6'] },
  moss: { bg: '#0f1310', panel: '#161b17', line: '#252d27', t1: '#eff3f0', t2: '#97a39a', t3: '#68736b', empty: '#1d241f', ramp: ['#14482a', '#1c6b3c', '#2f9a57', '#62c283', '#a9e2bb'] },
};

export const STRINGS = {
  en: {
    subtitle: (since) => `AI coding usage · since ${since}`,
    cost: 'API-equivalent cost',
    output: 'Tokens written by AI',
    peak: (d) => `Heaviest day · ${d}`,
    longest: 'Longest streak',
    current: 'Current streak',
    activeDays: 'Active days',
    days: (n) => `${n} ${n === 1 ? 'day' : 'days'}`,
    processed: (n) => `What ${n} processed tokens were made of`,
    cacheRead: 'Cache read',
    cacheCreate: 'Cache write',
    outputK: 'Output',
    input: 'Input',
    less: 'Less',
    more: 'More',
    footer: 'Generated locally with usagecard',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    weekdays: ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'],
    year: (y) => `${y} in review`,
    subtitleChat: (since) => `Claude chats · since ${since}`,
    messages: 'Messages you sent',
    conversations: 'Conversations',
    busiest: (d) => `Busiest day · ${d}`,
    hoursTitle: (hr) => `When you chat · busiest at ${hr}`,
    showedUp: 'Days you showed up',
    subtitleChatCode: (since) => `Claude chat + Claude Code · since ${since}`,
    lifetimeTokens: 'Lifetime tokens',
    writtenCode: 'Tokens written in Claude Code',
    topicsTitle: 'Your top topics',
    topicsSub: (y) => `What you and Claude worked on in ${y}`,
    msgs: (n) => `${n} messages`,
    topicsNote: 'Grouped on your device from conversation titles.',
    personaKicker: (y) => `Your ${y} Claude personality`,
    busiestWeekday: 'Your busiest day',
    peakHour: 'Your peak hour',
    topTopic: 'Your top topic',
  },
  id: {
    subtitle: (since) => `Penggunaan AI coding · sejak ${since}`,
    cost: 'Setara harga API',
    output: 'Token ditulis AI',
    peak: (d) => `Hari terberat · ${d}`,
    longest: 'Streak terpanjang',
    current: 'Streak sekarang',
    activeDays: 'Hari aktif',
    days: (n) => `${n} hari`,
    processed: (n) => `Isi ${n} token yang diproses`,
    cacheRead: 'Cache read',
    cacheCreate: 'Cache write',
    outputK: 'Output',
    input: 'Input',
    less: 'Sedikit',
    more: 'Banyak',
    footer: 'Dibuat lokal dengan usagecard',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
    weekdays: ['Sen', '', 'Rab', '', 'Jum', '', 'Min'],
    year: (y) => `Rekap ${y}`,
    subtitleChat: (since) => `Chat dengan Claude · sejak ${since}`,
    messages: 'Pesan yang kamu kirim',
    conversations: 'Percakapan',
    busiest: (d) => `Hari tersibuk · ${d}`,
    hoursTitle: (hr) => `Jam ngobrol · paling sibuk ${hr}`,
    showedUp: 'Hari kamu muncul',
    subtitleChatCode: (since) => `Chat Claude + Claude Code · sejak ${since}`,
    lifetimeTokens: 'Total token diproses',
    writtenCode: 'Token ditulis di Claude Code',
    topicsTitle: 'Topik teratas kamu',
    topicsSub: (y) => `Yang kamu kerjakan bareng Claude di ${y}`,
    msgs: (n) => `${n} pesan`,
    topicsNote: 'Dikelompokkan di perangkatmu dari judul percakapan.',
    personaKicker: (y) => `Kepribadian Claude kamu di ${y}`,
    busiestWeekday: 'Hari tersibukmu',
    peakHour: 'Jam paling sibuk',
    topTopic: 'Topik teratasmu',
  },
};

export function h(type, style = {}, ...children) {
  const kids = children.flat().filter((c) => c !== null && c !== undefined && c !== false);
  const s = kids.length > 1 && type === 'div' && !style.display ? { display: 'flex', ...style } : style;
  return { type, props: { style: s, children: kids.length === 0 ? undefined : kids.length === 1 ? kids[0] : kids } };
}

export function compact(n) {
  const a = Math.abs(n);
  if (a >= 1e9) return `${(n / 1e9).toFixed(1).replace(/\.0$/, '')}B`;
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 1 : 2).replace(/\.?0+$/, '')}M`;
  if (a >= 1e3) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.round(n));
}

export function money(n) {
  if (n >= 10_000) return `$${(n / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

export function pct(part, whole) {
  if (!whole) return '0%';
  const p = (part / whole) * 100;
  if (p > 0 && p < 0.1) return '<0.1%';
  return `${p.toFixed(1)}%`;
}

export function prettyDate(iso, lang) {
  if (!iso) return '—';
  const m = STRINGS[lang].months[+iso.slice(5, 7) - 1];
  return `${+iso.slice(8, 10)} ${m}`;
}

export function prettyDateYear(iso, lang) {
  return iso ? `${prettyDate(iso, lang)} ${iso.slice(0, 4)}` : '—';
}

export function initials(name) {
  return (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

/** Cost thresholds (USD/day) for the 5 heatmap shades. */
export const LEVELS = [20, 60, 120, 200];
/** Message-count thresholds (messages/day) for the export-based cards. */
export const CHAT_LEVELS = [5, 15, 30, 60];
const level = (v, levels) => {
  const i = levels.findIndex((t) => v < t);
  return i === -1 ? 4 : i;
};

/** Year heatmap: 53 week columns × 7 weekday rows, Monday first. */
export function heatmap({ year, byDate, today, theme, lang, cell, gap, labelSize, levels = LEVELS }) {
  const S = STRINGS[lang];
  const jan1 = new Date(Date.UTC(year, 0, 1));
  const offset = (jan1.getUTCDay() + 6) % 7;
  const cols = [];
  const monthAt = {};
  for (let i = 0; ; i++) {
    const t = Date.UTC(year, 0, 1) + (i - offset) * 86_400_000;
    const d = new Date(t);
    const col = Math.floor(i / 7);
    if (d.getUTCFullYear() > year && i % 7 === 0) break;
    cols[col] ??= [];
    const iso = d.toISOString().slice(0, 10);
    const inYear = d.getUTCFullYear() === year;
    if (inYear && d.getUTCDate() === 1) monthAt[col] = d.getUTCMonth();
    const v = byDate[iso];
    cols[col].push(
      h('div', {
        width: cell,
        height: cell,
        borderRadius: Math.max(2, Math.round(cell / 5)),
        backgroundColor: !inYear ? 'transparent' : v ? theme.ramp[level(v, levels)] : theme.empty,
        opacity: inYear && iso > today ? 0.4 : 1,
      }),
    );
  }

  const labelW = labelSize * 3;
  const monthRow = h(
    'div',
    { display: 'flex', marginLeft: labelW, height: labelSize * 1.6, position: 'relative' },
    ...Object.entries(monthAt).map(([col, m]) =>
      h('div', { position: 'absolute', left: +col * (cell + gap), top: 0, fontSize: labelSize, color: theme.t2 }, S.months[m]),
    ),
  );
  const dayLabels = h(
    'div',
    { display: 'flex', flexDirection: 'column', width: labelW, gap },
    ...S.weekdays.map((w) => h('div', { height: cell, fontSize: labelSize, color: theme.t2, display: 'flex', alignItems: 'center' }, w || ' ')),
  );
  const grid = h('div', { display: 'flex', gap }, ...cols.map((c) => h('div', { display: 'flex', flexDirection: 'column', gap }, ...c)));
  return h('div', { display: 'flex', flexDirection: 'column' }, monthRow, h('div', { display: 'flex' }, dayLabels, grid));
}

export function legend({ theme, lang, size }) {
  const S = STRINGS[lang];
  const sw = (c) => h('div', { width: size, height: size, borderRadius: Math.max(2, size / 5), backgroundColor: c });
  return h(
    'div',
    { display: 'flex', alignItems: 'center', gap: size / 3, fontSize: size, color: theme.t2 },
    h('div', { marginRight: size / 3 }, S.less),
    sw(theme.empty),
    ...theme.ramp.map(sw),
    h('div', { marginLeft: size / 3 }, S.more),
  );
}

export function composition({ totals, theme, lang, height, fontSize }) {
  const S = STRINGS[lang];
  const T = totals.tokens || 1;
  const parts = [
    { k: S.cacheRead, v: totals.cacheRead, c: theme.ramp[4] },
    { k: S.cacheCreate, v: totals.cacheCreate, c: theme.ramp[2] },
    { k: S.outputK, v: totals.output, c: theme.ramp[1] },
    { k: S.input, v: totals.input, c: theme.line },
  ];
  const bar = h(
    'div',
    { display: 'flex', height, borderRadius: height / 2.5, overflow: 'hidden', gap: 3, width: '100%' },
    ...parts.map((p) => h('div', { flexGrow: Math.max(p.v / T, 0.004), height, backgroundColor: p.c })),
  );
  const keys = h(
    'div',
    { display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: fontSize * 0.9, rowGap: fontSize * 0.5 },
    ...parts.map((p) =>
      h(
        'div',
        { display: 'flex', alignItems: 'center', gap: fontSize * 0.5, fontSize, color: theme.t2 },
        h('div', { width: fontSize * 0.85, height: fontSize * 0.85, borderRadius: 3, backgroundColor: p.c }),
        `${p.k} ${compact(p.v)} · ${pct(p.v, T)}`,
      ),
    ),
  );
  return h('div', { display: 'flex', flexDirection: 'column' }, h('div', { fontSize, color: theme.t2, marginBottom: fontSize * 0.7 }, S.processed(compact(T))), bar, keys);
}

/** 24 bars, one per hour of the day, busiest hour highlighted. */
export function hoursChart({ hours, theme, lang, height, fontSize }) {
  const S = STRINGS[lang];
  const max = Math.max(1, ...hours);
  const top = hours.indexOf(max);
  const hr = (i) => `${String(i).padStart(2, '0')}:00`;
  return h(
    'div',
    { display: 'flex', flexDirection: 'column' },
    h('div', { fontSize, color: theme.t2, marginBottom: fontSize * 0.9 }, S.hoursTitle(hr(top))),
    h(
      'div',
      { display: 'flex', alignItems: 'flex-end', gap: 4, height },
      ...hours.map((v, i) =>
        h('div', { flex: 1, height: Math.max(3, (v / max) * height), borderRadius: 3, backgroundColor: !v ? theme.empty : i === top ? theme.ramp[4] : theme.ramp[2] }),
      ),
    ),
    h(
      'div',
      { display: 'flex', justifyContent: 'space-between', marginTop: fontSize * 0.5, fontSize: fontSize * 0.85, color: theme.t3 },
      ...['00', '06', '12', '18', '23'].map((t) => h('div', {}, t)),
    ),
  );
}

export function avatar({ name, theme, size }) {
  return h(
    'div',
    { width: size, height: size, borderRadius: size, backgroundColor: theme.ramp[1], color: theme.ramp[4], display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.38, fontWeight: 600 },
    initials(name),
  );
}
