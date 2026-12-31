// Matching: every word met so far, in groups of about five, on one long page. Leave at any time, finished groups count.
const GROUP = 5, GROUP_XP = 3, STEP = 6; // STEP: how many groups are drawn at once

// Even groups in the given order. Words that could be mistaken for each other never share a group.
function matchGroups(ids) {
  const n = Math.ceil(ids.length / GROUP), size = i => Math.floor(ids.length / n) + (i < ids.length % n ? 1 : 0), groups = Array.from({ length: n }, () => []);
  for (const id of ids) {
    const fits = g => !g.some(o => clash(o, id));
    (groups.find((g, i) => g.length < size(i) && fits(g)) || groups.filter(fits).sort((a, b) => a.length - b.length)[0] || groups[groups.push([]) - 1]).push(id);
  }
  return groups.filter(g => g.length).map(ids => ({ ids: shuffle(ids), right: shuffle(ids), gone: [] }));
}
// Shuffled, but words recorded in one sprite stay close: otherwise every tap would load and unpack another minute of sound.
function mixNearby(ids) {
  const sprites = {};
  for (const id of shuffle(ids)) (sprites[voiceIndex?.[id]?.[0]] ||= []).push(id);
  return shuffle(Object.values(sprites)).flat();
}
function startMatch() {
  const isLate = new Set(dueItems('word')), due = mixNearby([...isLate]).sort((a, b) => S.items[a].b - S.items[b].b), rest = mixNearby(known('word').filter(id => !isLate.has(id)));
  const groups = matchGroups([...due, ...rest]);
  L = { kind: 'match', q: [], groups, shown: STEP, total: due.length + rest.length, solved: 0, miss: 0, missed: [], closed: 0, xp: 0, was: today().xp || 0, medals: [], level: 0, phase: 'ask', ui: {} };
  warmUp(groups[0].ids);
  openPlayer();
  play.scrollTop = 0;
}

const isClosed = g => g.gone.length === g.ids.length;
function groupHtml(g, k) {
  const b = (id, side) => { const gone = g.gone.includes(id); return `<button data-a="match-pick" data-k="${k}" data-side="${side}" data-id="${id}" class="${gone ? 'gone' : g[side] === id ? 'on' : ''}" ${gone ? 'disabled' : ''}>${side === 'l' ? word(id) : mean(WORDS[id])}</button>`; };
  // A finished group lines up, so it can be read through once more.
  return `<div class="pairs ${isClosed(g) ? 'closed' : ''}" id="group-${k}" style="--n:${g.ids.length}"><div>${g.ids.map(id => b(id, 'l')).join('')}</div><div>${(isClosed(g) ? g.ids : g.right).map(id => b(id, 'r')).join('')}</div></div>`;
}
const matchCount = () => `${L.solved} ${T('из', 'of')} ${L.total}`;
function renderMatch() {
  play.innerHTML = `<header class="bar"><button class="icon" data-a="quit" aria-label="${T('Закончить', 'Finish')}">${ICON.close}</button></header>
    <section class="task match"><h1>${T('Соедини слово с переводом', 'Match each word with its meaning')}</h1>
      <p class="lead">${T('Здесь все слова, которые ты уже знаешь. Закончить можно в любой момент.', 'These are all the words you have met. You can finish at any time.')}</p>
      ${L.groups.slice(0, L.shown).map(groupHtml).join('')}</section>
    <footer><div class="match-foot"><b id="match-count" class="combo" role="status">${matchCount()}</b><button class="ghost" data-a="quit">${T('Закончить', 'Finish')}</button></div></footer>`;
}
function showMore() {
  if (L.shown >= L.groups.length) return;
  play.querySelector('.match').insertAdjacentHTML('beforeend', L.groups.slice(L.shown, L.shown + STEP).map((g, i) => groupHtml(g, L.shown + i)).join(''));
  L.shown += STEP;
}
play.addEventListener('scroll', () => { if (L?.kind === 'match' && play.scrollHeight - play.scrollTop < play.clientHeight * 2) showMore(); }, { passive: true });

function matchPick(el) {
  const k = +el.dataset.k, g = L.groups[k], side = el.dataset.side, id = el.dataset.id, at = (s, x) => play.querySelector(`#group-${k} [data-side="${s}"][data-id="${x}"]`);
  // One choice at a time on the whole page
  play.querySelectorAll('.match .on').forEach(b => { if (b.dataset.k !== el.dataset.k || b.dataset.side === side) b.classList.remove('on'); });
  L.groups.forEach(o => { if (o !== g) delete o.l, delete o.r; });
  if (side === 'l') speak(id);
  g[side] = id; el.classList.add('on');
  if (!g.l || !g.r) return sfx.tap();
  const { l, r } = g, pair = [at('l', l), at('r', r)];
  delete g.l; delete g.r;
  pair.forEach(b => b.classList.remove('on', 'shake'));
  if (l !== r) {
    L.miss++; sfx.bad(); buzz([25, 50, 25]);
    if (!L.missed.includes(l)) { L.missed.push(l); mark(l, false); save(); }
    void el.offsetWidth; // restarts the shake
    return pair.forEach(b => { b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); });
  }
  g.gone.push(l); L.solved++; sfx.ok(g.gone.length); buzz(12);
  if (!L.missed.includes(l)) mark(l, true);
  pair.forEach(b => { b.classList.add('gone'); b.disabled = true; });
  document.getElementById('match-count').textContent = matchCount();
  if (!isClosed(g)) return save();
  // Points are booked group by group, so closing the browser loses nothing.
  const won = book({ xp: GROUP_XP, fields: { review: L.closed ? 0 : 1 } });
  L.closed++; L.xp += GROUP_XP; L.medals.push(...won.medals.map(a => a.id)); L.level = won.level || L.level;
  document.getElementById('group-' + k).outerHTML = groupHtml(g, k);
  if (L.solved === L.total) return void setTimeout(() => { if (L?.kind === 'match') endMatch(); }, 900);
  let to = L.groups.findIndex((x, i) => i > k && !isClosed(x)); if (to < 0) to = L.groups.findIndex(x => !isClosed(x));
  while (to >= L.shown) showMore();
  warmUp(L.groups[to].ids);
  document.getElementById('group-' + to).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function endMatch() {
  save();
  if (!L.closed) return closePlayer();
  sfx.win();
  results({ ok: true, xp: L.xp, was: L.was, lines: [[`${T('Собрано групп', 'Groups matched')}: ${L.closed}`, L.xp]], won: { medals: ACHIEVEMENTS.filter(a => L.medals.includes(a.id)), level: L.level }, title: L.miss ? T('Готово!', 'Done!') : T('Без единой ошибки!', 'Not a single mistake!') });
}
function matchAct(a, el) {
  if (a === 'quit') return endMatch();
  if (a === 'match-pick') return matchPick(el);
}
