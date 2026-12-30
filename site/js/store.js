// Progress state: a local copy first, plus a private per-user cloud copy when the host offers one.
const KEY = 'vazi-progress-v1';
const DAY_FIELDS = ['xp', 'lessons', 'right', 'perfect', 'review'];
const DEFAULTS = { goal: 30, sound: true, voice: true, alphabet: 'lat', lead: 'tr' };

const pad = n => String(n).padStart(2, '0');
const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const shiftDay = (key, by) => { const [y, m, d] = key.split('-').map(Number); return dayKey(new Date(y, m - 1, d + by, 12)); };
const num = v => Number.isFinite(+v) ? Math.max(0, +v) : 0;
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
const isItem = id => !!WORDS[id] || (id.startsWith('L:') && !!LETTER[id.slice(2)]);

const emptyState = () => ({ reset: 0, started: 0, days: {}, done: {}, items: {}, ach: {}, best: { combo: 0, streak: 0 }, set: { ...DEFAULTS, lang: firstLang() }, setAt: 0 });

// Coerces anything loaded from storage into a well-formed state.
function clean(raw) {
  const s = emptyState(), r = obj(raw);
  s.reset = num(r.reset); s.started = num(r.started); s.setAt = num(r.setAt);
  for (const [k, d] of Object.entries(obj(r.days))) if (/^\d{4}-\d\d-\d\d$/.test(k)) {
    s.days[k] = {};
    for (const f of DAY_FIELDS) if (num(d?.[f])) s.days[k][f] = num(d[f]);
  }
  for (const n of [...NODES, ...LETTER_NODES]) if (num(r.done?.[n.id])) s.done[n.id] = num(r.done[n.id]);
  for (const [id, x] of Object.entries(obj(r.items))) if (isItem(id) && x) s.items[id] = { b: Math.min(5, num(x.b)), n: num(x.n), t: num(x.t) };
  for (const a of ACHIEVEMENTS) if (num(r.ach?.[a.id])) s.ach[a.id] = num(r.ach[a.id]);
  for (const k in s.best) s.best[k] = num(r.best?.[k]);
  const q = obj(r.set);
  if ([15, 30, 50, 80].includes(q.goal)) s.set.goal = q.goal;
  for (const k of ['sound', 'voice']) if (typeof q[k] === 'boolean') s.set[k] = q[k];
  if (LANGS.includes(q.lang)) s.set.lang = q.lang; else if (s.started) s.set.lang = 'ru'; // saves from before English existed
  if (['lat', 'cyr'].includes(q.alphabet)) s.set.alphabet = q.alphabet;
  if (['tr', 'ge'].includes(q.lead)) s.set.lead = q.lead;
  return s;
}

// Commutative merge of two copies, so devices converge. A later reset wins outright.
function merge(a, b) {
  if (a.reset !== b.reset) return a.reset > b.reset ? a : b;
  const m = emptyState();
  m.reset = a.reset;
  m.started = Math.min(a.started || b.started, b.started || a.started);
  for (const k of new Set([...Object.keys(a.days), ...Object.keys(b.days)])) {
    m.days[k] = {};
    for (const f of DAY_FIELDS) { const v = Math.max(a.days[k]?.[f] || 0, b.days[k]?.[f] || 0); if (v) m.days[k][f] = v; }
  }
  for (const s of [a, b]) {
    for (const k in s.done) m.done[k] = Math.max(m.done[k] || 0, s.done[k]);
    for (const k in s.items) if (!m.items[k] || s.items[k].t > m.items[k].t) m.items[k] = s.items[k];
    for (const k in s.ach) m.ach[k] = Math.min(m.ach[k] || Infinity, s.ach[k]);
    for (const k in m.best) m.best[k] = Math.max(m.best[k], s.best[k]);
  }
  // Same age: the copy with progress wins, then a fixed order, so that two devices never keep overwriting each other.
  const newer = a.setAt !== b.setAt ? (a.setAt > b.setAt ? a : b) : !a.started !== !b.started ? (a.started ? a : b) : canonical(a.set) >= canonical(b.set) ? a : b;
  m.set = { ...newer.set }; m.setAt = newer.setAt;
  return m;
}
const canonical = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => p < q ? -1 : 1)) : x);

// ---------- Achievements ----------
const known = kind => Object.keys(S.items).filter(id => (kind === 'letter') === id.startsWith('L:'));
const total = field => Object.values(S.days).reduce((t, d) => t + (d[field] || 0), 0);
const passed = unit => S.done[`${unit}-x`] ? 1 : 0;
const levelUnits = n => UNITS.filter(u => u.level === n - 1);
const levelBadge = (id, n) => ({ id, name: LEVELS[n - 1].name, text: [`Сдать все проверки уровня ${n}`, `Pass every quiz of level ${n}`], of: levelUnits(n).length, val: () => levelUnits(n).reduce((t, u) => t + passed(u.id), 0) });
const ACHIEVEMENTS = [
  { id: 'first', name: ['Первая вершина', "First peak"], text: ['Пройти первый урок', "Finish your first lesson"], of: 1, val: () => Object.keys(S.done).length },
  { id: 'grape', name: ['Гроздь', "Bunch of grapes"], text: ['Узнать 25 слов', "Meet 25 words"], of: 25, val: () => known('word').length },
  { id: 'vine', name: ['Лоза', "Grapevine"], text: ['Узнать 100 слов', "Meet 100 words"], of: 100, val: () => known('word').length },
  { id: 'jug', name: ['Полный квеври', "Full kvevri"], text: ['Узнать 200 слов', "Meet 200 words"], of: 200, val: () => known('word').length },
  { id: 'crow', name: ['Важная птица', "Big bird"], text: ['Узнать 500 слов', "Meet 500 words"], of: 500, val: () => known('word').length },
  { id: 'fish', name: ['Богатый улов', "A good catch"], text: ['Узнать 1000 слов', "Meet 1000 words"], of: 1000, val: () => known('word').length },
  { id: 'crescent', name: ['Лестница на луну', "Ladder to the moon"], text: ['Узнать 2000 слов', "Meet 2000 words"], of: 2000, val: () => known('word').length },
  { id: 'letter-a', name: ['Пять гласных', "Five vowels"], text: ['Узнать первые 5 букв', "Meet your first 5 letters"], of: 5, val: () => known('letter').length },
  { id: 'letter-q', name: ['Горный звук', "Mountain sound"], text: ['Познакомиться с буквой q\'', "Meet the letter q'"], of: 1, val: () => S.items['L:ყ'] ? 1 : 0 },
  { id: 'letters', name: ['Весь алфавит', "Whole alphabet"], text: ['Узнать все 33 буквы', "Meet all 33 letters"], of: 33, val: () => known('letter').length },
  { id: 'sun3', name: ['Три солнца', "Three suns"], text: ['Заниматься 3 дня подряд', "Practice 3 days in a row"], of: 3, val: () => S.best.streak },
  { id: 'sun7', name: ['Солнечная неделя', "Sunny week"], text: ['Заниматься 7 дней подряд', "Practice 7 days in a row"], of: 7, val: () => S.best.streak },
  { id: 'moon', name: ['Лунный месяц', "Moon month"], text: ['Заниматься 30 дней подряд', "Practice 30 days in a row"], of: 30, val: () => S.best.streak },
  { id: 'bird', name: ['Лёгкий полёт', "Light flight"], text: ['Пройти урок без ошибок', "Finish a lesson with no mistakes"], of: 1, val: () => total('perfect') },
  { id: 'fire', name: ['В огне', "On fire"], text: ['15 верных ответов подряд', "15 right answers in a row"], of: 15, val: () => S.best.combo },
  { id: 'heart', name: ['Запало в душу', "Learned by heart"], text: ['Довести 20 слов до полной прочности', "Bring 20 words to full strength"], of: 20, val: () => known('word').filter(i => S.items[i].b >= 5).length },
  { id: 'bread', name: ['Хачапури', "Khachapuri"], text: ['Сдать проверку про еду', "Pass the food quiz"], of: 1, val: () => passed('u4') },
  { id: 'glass', name: ['Тамада', "Tamada"], text: ['Сдать проверку про вино и застолье', "Pass the quiz on wine and feasting"], of: 1, val: () => passed('u11') },
  levelBadge('church', 1), levelBadge('tower', 2), levelBadge('horn', 3), levelBadge('loco', 4),
  levelBadge('donkey', 5), levelBadge('man', 6), levelBadge('clock', 7), levelBadge('angel', 8)
];

let S = emptyState();
let cloud = null;          // document reference once the first server read has answered
let cloudSeen = '';        // canonical JSON of what the server holds
let cloudStatus = 'local'; // local | synced | saving | error
let writing = false, writeTimer = 0;
let onRemote = () => {};

try { S = clean(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { /* storage blocked: play without it */ }

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage blocked */ }
  clearTimeout(writeTimer);
  writeTimer = setTimeout(push, 900);
}
async function push() {
  if (!cloud || writing) return;
  const text = canonical(S);
  if (text === cloudSeen) return;
  writing = true; cloudStatus = 'saving';
  try { await cloud.set(JSON.parse(text)); cloudSeen = text; cloudStatus = 'synced'; }
  catch { cloudStatus = 'error'; clearTimeout(writeTimer); writeTimer = setTimeout(push, 20000); }
  writing = false;
  if (cloudStatus === 'synced' && canonical(S) !== cloudSeen) push();
}
async function connectCloud() {
  try {
    const host = window.claude;
    if (!host?.use) return;
    const [db, user] = await Promise.all([host.use('db'), host.use('user')]);
    const uid = await user?.id?.();
    if (!db || !uid) return;
    const ref = db.collection('data/users/' + uid).doc('progress');
    ref.onSnapshot(snap => {
      if (snap.metadata?.fromCache) return; // may be stale: never merge-and-write from it
      const before = canonical(S);
      if (snap.exists) { const remote = clean(snap.data()); cloudSeen = canonical(remote); S = merge(S, remote); }
      cloud = ref; cloudStatus = 'synced';
      if (canonical(S) !== before) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage blocked */ } }
      if (canonical(S) !== cloudSeen && S.started) push();
      onRemote(canonical(S) !== before);
    }, () => { cloudStatus = 'error'; onRemote(false); });
  } catch { cloudStatus = 'local'; }
}

// ---------- Derived values ----------
const today = () => S.days[dayKey()] ||= {};
const totalXp = () => total('xp');
const levelStart = n => 40 * n * (n - 1); // level 2 at 80, level 3 at 240, level 4 at 480...
function level(xp = totalXp()) { let n = 1; while (xp >= levelStart(n + 1)) n++; return n; }
const LEVEL_NAMES = [['Гость', 'Guest'], ['Путник', 'Wayfarer'], ['Сосед', 'Neighbor'], ['Друг дома', 'Friend of the house'], ['Виноградарь', 'Vine grower'], ['Винодел', 'Winemaker'], ['Горец', 'Highlander'], ['Хозяин стола', 'Host of the table'], ['Тамада', 'Tamada'], ['Легенда', 'Legend']];
const levelName = n => T(LEVEL_NAMES[Math.min(n, LEVEL_NAMES.length) - 1]);

function streak() {
  const active = k => (S.days[k]?.xp || 0) > 0;
  let k = dayKey(), count = 0;
  if (!active(k)) k = shiftDay(k, -1);
  while (active(k)) { count++; k = shiftDay(k, -1); }
  return count;
}
const isOpen = i => i === 0 || !!S.done[NODES[i].id] || !!S.done[NODES[i - 1].id];
const currentIndex = () => NODES.findIndex((n, i) => !S.done[n.id] && isOpen(i));
const REST = [0, 1, 2, 4, 8, 16]; // days until an item in box b is due again
const isDue = id => { const x = S.items[id]; return Date.now() - x.t > REST[x.b] * 864e5 * .9; };
const dueItems = kind => known(kind).filter(isDue).sort((a, b) => S.items[a].b - S.items[b].b || S.items[a].t - S.items[b].t);

function mark(id, ok) {
  const x = S.items[id] || { b: 0, n: 0, t: 0 };
  // Beyond box 2 an item only gets stronger once it was due, so one busy evening cannot max it out.
  const up = x.b < 2 || isDue(id) ? 1 : 0;
  S.items[id] = { b: ok ? Math.min(5, x.b + up) : Math.max(0, x.b - 2), n: x.n + 1, t: Date.now() };
}

// Books a finished activity. Returns what is worth celebrating.
function book({ xp, fields, node }) {
  const before = level(), d = today();
  S.started ||= Date.now();
  if (node) S.done[node.id] = (S.done[node.id] || 0) + 1;
  for (const f in fields) if (fields[f]) d[f] = (d[f] || 0) + fields[f];
  d.xp = (d.xp || 0) + xp;
  S.best.streak = Math.max(S.best.streak, streak());
  const medals = ACHIEVEMENTS.filter(a => !S.ach[a.id] && a.val() >= a.of);
  for (const a of medals) S.ach[a.id] = Date.now();
  save();
  return { medals, level: level() > before ? level() : 0 };
}
