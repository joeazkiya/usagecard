// Wrapped-style insights from a claude.ai export: topic categories and a
// "Claude personality". Everything is computed on the user's machine from
// conversation titles and the opening of each conversation; nothing is sent anywhere.

/** Universal categories. Keywords cover English and Indonesian. Order breaks ties. */
export const CATEGORIES = [
  { id: 'code', en: 'Coding & debugging', id_: 'Coding & debugging', kw: ['code', 'coding', 'bug', 'error', 'debug', 'api', 'function', 'react', 'next.js', 'nextjs', 'python', 'javascript', 'typescript', 'sql', 'database', 'supabase', 'deploy', 'script', 'github', 'git ', 'css', 'html', 'app ', 'aplikasi', 'website', 'web app', 'backend', 'frontend', 'server', 'regex', 'fix'] },
  { id: 'content', en: 'Content & social media', id_: 'Konten & media sosial', kw: ['content', 'konten', 'instagram', 'tiktok', 'youtube', 'reel', 'carousel', 'caption', 'thread', 'hook', 'video script', 'script video', 'podcast', 'newsletter', 'linkedin post'] },
  { id: 'marketing', en: 'Marketing & ads', id_: 'Marketing & iklan', kw: ['marketing', 'ads', 'iklan', 'campaign', 'kampanye', 'copywriting', 'copy ', 'brand', 'seo', 'funnel', 'landing page', 'tagline', 'promo', 'audience'] },
  { id: 'business', en: 'Business & strategy', id_: 'Bisnis & strategi', kw: ['business', 'bisnis', 'strategy', 'strategi', 'pricing', 'harga', 'startup', 'pitch', 'investor', 'revenue', 'client', 'klien', 'proposal', 'roadmap', 'okr', 'hiring', 'sales', 'customer'] },
  { id: 'writing', en: 'Writing & editing', id_: 'Menulis & editing', kw: ['write', 'writing', 'tulis', 'menulis', 'essay', 'esai', 'edit', 'rewrite', 'proofread', 'article', 'artikel', 'blog', 'email', 'letter', 'surat', 'story', 'cerita', 'novel', 'speech'] },
  { id: 'research', en: 'Research & analysis', id_: 'Riset & analisis', kw: ['research', 'riset', 'analy', 'analisis', 'compare', 'bandingkan', 'report', 'laporan', 'data', 'survey', 'market', 'pasar', 'competitor', 'kompetitor', 'trend'] },
  { id: 'learning', en: 'Learning & explaining', id_: 'Belajar & penjelasan', kw: ['explain', 'jelaskan', 'learn', 'belajar', 'what is', 'apa itu', 'how does', 'bagaimana', 'understand', 'tutorial', 'course', 'kursus', 'study', 'exam', 'ujian', 'skripsi', 'thesis'] },
  { id: 'money', en: 'Money & investing', id_: 'Keuangan & investasi', kw: ['invest', 'investasi', 'stock', 'saham', 'crypto', 'kripto', 'finance', 'keuangan', 'budget', 'anggaran', 'tax', 'pajak', 'portfolio', 'reksadana', 'loan'] },
  { id: 'design', en: 'Design & visuals', id_: 'Desain & visual', kw: ['design', 'desain', 'logo', 'ui', 'ux', 'figma', 'color', 'warna', 'font', 'illustration', 'ilustrasi', 'image prompt', 'mockup', 'poster', 'animation', 'animasi'] },
  { id: 'language', en: 'Translation & language', id_: 'Terjemahan & bahasa', kw: ['translate', 'translation', 'terjemah', 'grammar', 'bahasa inggris', 'english', 'japanese', 'arabic', 'vocabulary'] },
  { id: 'life', en: 'Health & everyday life', id_: 'Kesehatan & keseharian', kw: ['health', 'sehat', 'workout', 'olahraga', 'diet', 'recipe', 'resep', 'masak', 'cook', 'sleep', 'tidur', 'travel', 'trip', 'liburan', 'gift', 'hadiah', 'wedding'] },
];

// Keywords match at the start of a word, so "ui" doesn't fire on "building".
const esc = (k) => k.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RX = CATEGORIES.map((c) => ({ c, rx: c.kw.map((k) => new RegExp(`(?:^|[^\\p{L}\\p{N}])${esc(k)}`, 'u')) }));

/** Best category for a conversation, or null. Title hits count 3x. */
export function classify(title = '', opening = '') {
  const t = title.toLowerCase();
  const o = opening.toLowerCase().slice(0, 400);
  let best = null;
  let bestScore = 0;
  for (const { c, rx } of RX) {
    let score = 0;
    for (const r of rx) score += (r.test(t) ? 3 : 0) + (r.test(o) ? 1 : 0);
    if (score > bestScore) [best, bestScore] = [c, score];
  }
  return best;
}

/** Top topics by number of your messages. Unclassified conversations are left out. */
export function topTopics(convTopics, lang, n = 5) {
  const sum = new Map();
  let all = 0;
  for (const { cat, messages } of convTopics) {
    all += messages;
    if (cat) sum.set(cat, (sum.get(cat) ?? 0) + messages);
  }
  const list = [...sum]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([cat, messages]) => ({ name: lang === 'id' ? cat.id_ : cat.en, messages, share: all ? messages / all : 0 }));
  return { list, total: all };
}

const WEEKDAYS = {
  en: ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'],
  id: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'],
};
const WEEKDAY_ONE = { en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], id: WEEKDAYS.id };

/**
 * Pick one personality from the user's real rhythm. The first rule that
 * matches wins, so the order is from most to least distinctive.
 */
export function personality({ stats, hours, weekdays, messagesPerConversation }, lang) {
  const total = hours.reduce((a, b) => a + b, 0) || 1;
  const night = (hours.slice(21).reduce((a, b) => a + b, 0) + hours.slice(0, 4).reduce((a, b) => a + b, 0)) / total;
  const early = hours.slice(4, 9).reduce((a, b) => a + b, 0) / total;
  const wkTotal = weekdays.reduce((a, b) => a + b, 0) || 1;
  const topDay = weekdays.indexOf(Math.max(...weekdays));
  const topDayShare = weekdays[topDay] / wkTotal;
  const weekend = (weekdays[0] + weekdays[6]) / wkTotal;
  const span = stats.firstDate ? (Date.parse(stats.lastDate) - Date.parse(stats.firstDate)) / 86_400_000 + 1 : 1;
  const consistency = stats.activeDays / span;
  const id = lang === 'id';

  const P = (name, line) => ({ name, line });
  if (stats.longestStreak >= 60)
    return id
      ? P('Si Pantang Libur', `Kamu muncul ${stats.longestStreak} hari berturut-turut. Kebiasaan, bukan kebetulan.`)
      : P('The Unstoppable', `You showed up ${stats.longestStreak} days in a row. That's a habit, not a streak.`);
  if (night >= 0.3)
    return id ? P('Si Burung Hantu', 'Ide terbaikmu muncul setelah gelap.') : P('The Night Owl', 'Your best ideas show up after dark.');
  if (early >= 0.25)
    return id ? P('Si Pagi Buta', 'Kamu sudah kerja saat yang lain masih tidur.') : P('The Early Riser', 'You get the work done before the world wakes up.');
  if (topDayShare >= 0.25)
    return id
      ? P(`Si Sprinter ${WEEKDAYS.id[topDay]}`, `Hari ${WEEKDAY_ONE.id[topDay]} adalah hari tempurmu.`)
      : P(`The ${WEEKDAY_ONE.en[topDay]} Sprinter`, `${WEEKDAYS.en[topDay]} are when you go all in.`);
  if (weekend >= 0.35)
    return id ? P('Si Builder Akhir Pekan', 'Akhir pekanmu dipakai untuk membangun.') : P('The Weekend Builder', 'Your weekends are for building.');
  if (messagesPerConversation >= 15)
    return id ? P('Si Penyelam', 'Kamu nggak berhenti di jawaban pertama.') : P('The Deep Diver', "You don't stop at the first answer.");
  if (consistency >= 0.5)
    return id ? P('Si Rutin', `Aktif ${Math.round(consistency * 100)}% dari semua hari.`) : P('The Daily Regular', `Active on ${Math.round(consistency * 100)}% of all days.`);
  return id ? P('Si Builder Konsisten', 'Sedikit demi sedikit, tapi terus jalan.') : P('The Steady Builder', 'Bit by bit, you kept shipping.');
}

export const busiestWeekday = (weekdays, lang) => WEEKDAYS[lang === 'id' ? 'id' : 'en'][weekdays.indexOf(Math.max(...weekdays))];
