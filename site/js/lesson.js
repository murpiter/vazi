// Exercise generation and the lesson player, for words and for letters.
const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- Showing Georgian ----------
const tr = ge => LANG === 'ru' && S.set.alphabet === 'cyr' ? cyrillic(ge) : latin(ge);
const geo = (ge, cls = '') => `<span class="ge ${cls}" lang="ka">${ge}</span>`;
const lat = ge => `<span class="tr" translate="no">${tr(ge)}</span>`;
// The one way a word appears: transliteration and script together. CSS decides which one leads.
const word = (ge, cls = '') => `<span class="word ${cls}">${lat(ge)}${geo(ge)}</span>`;
const say = key => canSpeak() && hasClip(key) ? `<button class="say" data-a="say" data-key="${key}" aria-label="${T('Послушать', 'Listen')}">${ICON.sound}</button>` : '';

// ---------- Building tasks ----------
// Near-synonyms never compete in one task.
const LOOKALIKES = ['კი დიახ', 'გამარჯობა გაგიმარჯოს', 'არა არ', 'ბავშვი შვილი ჩვილი', 'მადლობა გმადლობ', 'ბოდიში უკაცრავად', 'სიცხე სითბო', 'ცხელი თბილი', 'ცივი გრილი', 'კიდევ ისევ', 'საუბარი დიალოგი ლაპარაკი მეტყველება',
  'მაგარი ძლიერი', 'უფსკრული ნაპრალი ხევი', 'მღვიმე გამოქვაბული', 'კლდე ქარაფი', 'ოსტატი ხელოსანი', 'სასახლე ციხესიმაგრე ციხე', 'მოკრძალება პატივისცემა', 'გმირი პერსონაჟი', 'ქარი ქარიშხალი', 'სიყვარული ტრფობა', 'საყვარელი სატრფო', 'მწუხარება ნაღველი სევდა მონატრება',
  'საშინელი საშიში', 'ტაძარი ეკლესია მონასტერი', 'ხალხი მოსახლეობა', 'ბრძენი ჭკვიანი', 'ხმა ბგერა', 'ადვილი მსუბუქი მარტივი', 'წერა წერილი', 'სქელი მსუქანი', 'გამხდარი თხელი', 'სინათლე ნათელი', 'სამუშაო მუშაობა', 'ცხოვრება სიცოცხლე', 'გზა ბილიკი', 'დასვენება შესვენება',
  'მომწონს მიყვარს', 'ვჩქარობ მეჩქარება', 'ნამცხვარი ტორტი', 'ამბავი ისტორია მოთხრობა', 'საშინელება შიში', 'მშვიდი ჩუმი', 'უცებ მაშინვე სწრაფად', 'ვიბან ვრეცხავ', 'სახლი ბინა შენობა', 'მუდამ ყოველთვის', 'ზოგჯერ ხანდახან', 'ზღაპარი იგავი ლეგენდა მითი', 'მოხუცი ხანდაზმული ძველი',
  'დიდი დიადი', 'ბრწყინვალე შესანიშნავი საოცარი', 'მგზავრობა მოგზაურობა', 'ბინდი დაისი საღამო', 'აისი განთიადი', 'ორნამენტი ჩუქურთმა', 'დაცვა თავდაცვა', 'სოფელი ფერმა', 'უცნობი უცხოელი', 'პატიება ბოდიში', 'გონება ტვინი', 'დუმილი სიჩუმე', 'შეცვლა ცვლილება', 'ღობე ჭიშკარი', 'ნაპირი სანაპირო პლაჟი', 'ხანჯალი დანა'].map(g => g.split(' '));
const senses = id => (WORDS[id] ? `${WORDS[id].ru},${WORDS[id].en}` : '').split(/[,(]/).map(x => x.replace(')', '').trim()).filter(Boolean);
const clash = (a, b) => a === b || LOOKALIKES.some(p => p.includes(a) && p.includes(b)) || senses(a).some(x => senses(b).includes(x));
const wordsUpTo = unit => UNITS.slice(0, unit + 1).flatMap(u => u.words);
const sentencesUpTo = unit => SENTENCES.filter(s => s.unit <= unit);
function wordOptions(id, unit) {
  const mine = WORDS[id].unit, all = wordsUpTo(Math.max(unit, mine));
  const near = shuffle(all.filter(x => WORDS[x].unit === mine)), far = shuffle(all.filter(x => WORDS[x].unit !== mine)), out = [id];
  for (const x of [...near.slice(0, 4), ...far, ...near]) { if (out.length === 4) break; if (!out.some(y => clash(x, y))) out.push(x); }
  return shuffle(out);
}
const pick = (id, mode, unit) => ({ t: 'pick', id, mode, opts: wordOptions(id, unit) });
const spellable = id => /^[ა-ჰ]{3,9}$/.test(id);
function spell(id) {
  const own = [...id], extra = shuffle(LETTERS.map(l => l.ge).filter(l => !own.includes(l))).slice(0, 2);
  return { t: 'spell', id, tiles: shuffle([...own, ...extra]) };
}
function pairs(ids) {
  const out = [];
  for (const id of shuffle(ids)) { if (out.length === 5) break; if (!out.some(o => clash(o, id))) out.push(id); }
  return out.length < 3 ? null : { t: 'pairs', ids: out, right: shuffle(out) };
}
const NAMES = /^(Ана|Тбилиси|Грузи[яию]|Батуми|Мцхета|Кахетия|Италия|Колхида|Бог|I|I'm|Ana|Tbilisi|Georgian?|Batumi|Mtskheta|Kakheti|Italy|Colchis|God|Queen)$/;
const geTokens = s => s.ge.split(' ').map(w => w.replace(/[^ა-ჰ]/g, ''));
const meanTokens = s => mean(s).split(' ').map((w, i) => { w = w.replace(/[^а-яёА-ЯЁa-zA-Z'-]/g, ''); return i || NAMES.test(w) ? w : w[0].toLowerCase() + w.slice(1); }).filter(Boolean);
const tokens = (s, dir) => dir === 'ge' ? geTokens(s) : meanTokens(s); // dir 'ru' means "into the player's language"
const ARTICLES = ['a', 'an', 'the']; // as spare tiles they would make a second right answer
function build(si, dir) {
  const s = SENTENCES[si], own = tokens(s, dir);
  const extra = shuffle([...new Set(sentencesUpTo(s.unit).flatMap(x => tokens(x, dir)))].filter(w => !ARTICLES.includes(w) && !own.some(o => clash(o, w))));
  return { t: 'build', s: si, dir, tiles: shuffle([...own, ...extra.slice(0, own.length > 3 ? 2 : 3)]) };
}
function gap(si) {
  const s = SENTENCES[si], own = geTokens(s), at = rnd(own.length);
  const extra = shuffle([...new Set(sentencesUpTo(Math.max(1, s.unit)).flatMap(geTokens))].filter(w => !own.some(o => clash(o, w))));
  return { t: 'gap', s: si, at, opts: shuffle([own[at], ...extra.slice(0, 3)]) };
}
const easy = (id, unit) => pick(id, 'mean', unit);
function hard(id, unit) {
  const kinds = ['find', 'find'];
  if (spellable(id)) kinds.push('spell', 'spell');
  if (canSpeak()) kinds.push('listen', 'listen');
  const k = kinds[rnd(kinds.length)];
  return k === 'spell' ? spell(id) : pick(id, k, unit);
}
const sentenceTask = si => { const r = rnd(3), s = SENTENCES[si]; return r === 0 && geTokens(s).length > 1 ? gap(si) : build(si, r === 1 && meanTokens(s).length > 1 ? 'ru' : 'ge'); };

function newLesson(node) {
  const q = [];
  for (let i = 0; i < node.words.length; i += 2) {
    const two = node.words.slice(i, i + 2);
    two.forEach(id => q.push({ t: 'intro', id }));
    shuffle(two).forEach(id => q.push(easy(id, node.unit)));
  }
  q.push(pairs(node.words));
  shuffle(node.words).slice(0, 6).forEach(id => q.push(hard(id, node.unit)));
  // Early lessons of a unit borrow phrases from the previous one, as revision.
  const own = shuffle(node.sentences), back = node.unit ? shuffle(UNITS[node.unit - 1].sentences) : [];
  [...own, ...back].slice(0, node.unit || own.length ? 3 : 0).forEach(si => q.push(sentenceTask(si)));
  return q.filter(Boolean);
}
function mixed(ids, sentences, unit, size) {
  const some = shuffle(sentences).slice(0, 4);
  const q = shuffle(ids).slice(0, size - some.length).map((id, i) => i % 3 ? hard(id, unit) : easy(id, unit));
  some.forEach(si => q.push(sentenceTask(si)));
  const p = pairs(ids), out = shuffle(q);
  if (p) out.splice(3, 0, p);
  return out;
}

// ---------- Letter tasks ----------
const TWINS = [...'კქ', ...'პფ', ...'ტთ', ...'წც', ...'ჭჩ', ...'ყქ', ...'ყკ', ...'ხჰ', ...'ღხ'].reduce((m, c, i, a) => i % 2 ? [...m, [a[i - 1], c]] : m, []); // hard to tell apart by ear
const twin = (a, b) => TWINS.some(p => p.includes(a) && p.includes(b));
function letterOptions(ge, mode, pool) {
  const rest = shuffle(pool.filter(x => x !== ge)), more = shuffle(LETTERS.map(l => l.ge).filter(x => x !== ge && !pool.includes(x))), out = [ge];
  for (const x of [...rest, ...more]) { if (out.length === 4) break; if (mode !== 'lhear' || !out.some(y => twin(x, y))) out.push(x); }
  return shuffle(out);
}
const letterPick = (ge, mode, pool) => ({ t: 'letter', mode, ge, opts: letterOptions(ge, mode, pool) });
const containing = ge => Object.keys(WORDS).filter(w => w.includes(ge) && !w.includes(' ') && w.length <= 9).sort((a, b) => WORDS[a].unit - WORDS[b].unit);
const readable = pool => Object.keys(WORDS).filter(w => !w.includes(' ') && w.length <= 9 && [...w].every(c => pool.includes(c)));
function readTask(w) {
  const near = shuffle(Object.keys(WORDS).filter(x => x !== w && !x.includes(' ') && Math.abs(x.length - w.length) < 3));
  near.sort((a, b) => (b[0] === w[0]) - (a[0] === w[0]));
  return { t: 'read', id: w, opts: shuffle([w, ...near.slice(0, 3)]) };
}
function letterDrill(focus, pool, size) {
  const modes = ['lsound', 'lfind', 'spot', ...(canSpeak() ? ['lhear'] : [])], q = [];
  shuffle(focus).slice(0, size).forEach((ge, i) => {
    const m = modes[i % modes.length], ws = containing(ge).slice(0, 8);
    q.push(m === 'spot' && ws.length ? { t: 'spot', ge, id: ws[rnd(ws.length)] } : letterPick(ge, m === 'spot' ? 'lfind' : m, pool));
  });
  const words = shuffle(readable(pool)).sort((a, b) => focus.some(l => b.includes(l)) - focus.some(l => a.includes(l)));
  words.slice(0, 3).forEach(w => q.push(readTask(w)));
  words.slice(3, 5).forEach(w => q.push({ ...spell(w), script: true, tiles: shuffle([...w, ...shuffle(pool.filter(l => !w.includes(l))).slice(0, 2)]) }));
  return q;
}
function letterLesson(node) {
  const q = [], mine = node.letters, pool = LETTERS.filter(l => l.group <= node.group).map(l => l.ge);
  for (let i = 0; i < mine.length; i += 2) {
    const two = mine.slice(i, i + 2);
    two.forEach(ge => q.push({ t: 'lintro', ge }));
    shuffle(two).forEach(ge => q.push(letterPick(ge, 'lsound', mine)));
  }
  const five = shuffle(mine).slice(0, 5);
  q.push({ t: 'lpairs', ids: five, right: shuffle(five) });
  return [...q, ...letterDrill(mine, pool, 7)];
}

// ---------- Player ----------
let L = null; // the running lesson, plain JSON so it can survive a page update
const play = document.getElementById('play');
const EXAM_MISTAKES = 3;
const ALL_NODES = [...NODES, ...LETTER_NODES];
const itemOf = e => e.ge ? 'L:' + e.ge : e.t === 'read' || (e.t === 'spell' && e.script) ? null : e.id;

function start(kind, node) {
  let q, title;
  if (kind === 'exam') { q = mixed(node.words, node.sentences, node.unit, 14); title = T('Проверка', 'Quiz'); }
  else if (kind === 'letters') { q = S.done[node.id] ? letterDrill(node.letters, LETTERS.filter(l => l.group <= node.group).map(l => l.ge), 8) : letterLesson(node); title = T(node.title); }
  else if (kind === 'letter-review') { const ids = known('letter').map(i => i.slice(2)); q = letterDrill([...dueItems('letter').map(i => i.slice(2)), ...shuffle(ids)].filter((x, i, a) => a.indexOf(x) === i).slice(0, 9), ids, 9); title = T('Повторение букв', 'Letter review'); }
  else if (kind === 'review') {
    const due = dueItems('word'), rest = shuffle(known('word').filter(id => !due.includes(id))), ids = [...due, ...rest].slice(0, 12);
    q = mixed(ids, [], Math.max(...ids.map(id => WORDS[id].unit)), 12); title = T('Повторение', 'Review');
  } else { q = S.done[node.id] ? mixed(node.words, node.sentences, node.unit, 10) : newLesson(node); title = T(node.title); }
  L = { kind, node: node?.id || null, title, q, i: 0, total: q.length, solved: 0, right: 0, miss: 0, combo: 0, top: 0, phase: 'ask', ui: {} };
  warmUp(q.flatMap(e => [e.id, e.s !== undefined ? SENTENCES[e.s].ge : '', e.ge ? 'letter:' + e.ge : '']).filter(Boolean));
  openPlayer();
}
function openPlayer() { document.getElementById('app').hidden = true; play.hidden = false; document.body.classList.add('busy'); hold(); renderTask(true); }
function closePlayer() { L = null; pathLevel = null; play.hidden = true; play.innerHTML = ''; document.getElementById('app').hidden = false; document.body.classList.remove('busy'); render(); toCurrent(); }

const listenButtons = key => `<button class="listen" data-a="say" data-key="${key}" aria-label="${T('Послушать ещё раз', 'Listen again')}">${ICON.sound}</button><button class="link" data-a="slow" data-key="${key}">${T('Медленнее', 'Slower')}</button>`;
const lit = (w, ge) => [...w].map(c => c === ge ? `<mark>${c}</mark>` : c).join('');
const exampleWords = (ge, n) => containing(ge).slice(0, n).map(w => `<li>${say(w)}<span class="word"><span class="ge" lang="ka">${lit(w, ge)}</span>${lat(w)}</span><span>${mean(WORDS[w])}</span></li>`).join('');
const soundLabel = l => `<b class="tr">${tr(l.ge)}</b>${LANG === 'ru' && S.set.alphabet === 'lat' ? `<small>${l.cyr}</small>` : ''}`;

function optionList(opts, face, right) {
  const done = L.phase === 'done';
  return `<div class="opts">${opts.map((o, i) => `<button data-a="pick" data-i="${i}" ${done ? 'disabled' : ''} class="${done ? o === right ? 'good' : i === L.ui.picked ? 'wrong' : 'dim' : ''}">${face(o)}</button>`).join('')}</div>`;
}
function pairBoard(ids, right, left, face) {
  const u = L.ui; u.gone ||= [];
  const b = (id, side) => `<button data-a="pair" data-side="${side}" data-id="${id}" class="${u.gone.includes(id) ? 'gone' : u[side] === id ? 'on' : ''}" ${u.gone.includes(id) ? 'disabled' : ''}>${side === 'l' ? left(id) : face(id)}</button>`;
  return `<div class="pairs"><div>${ids.map(id => b(id, 'l')).join('')}</div><div>${right.map(id => b(id, 'r')).join('')}</div></div>`;
}
function tileBoard(tiles, face, cls, empty) {
  const u = L.ui, done = L.phase === 'done'; u.built ||= [];
  return `<div class="line ${cls}" data-empty="${empty}">${u.built.map((ti, k) => `<button data-a="untile" data-k="${k}" ${done ? 'disabled' : ''}>${face(tiles[ti])}</button>`).join('')}</div>
    <div class="tiles ${cls}">${tiles.map((t, i) => `<button data-a="tile" data-i="${i}" ${u.built.includes(i) || done ? 'disabled' : ''} class="${u.built.includes(i) ? 'used' : ''}">${face(t)}</button>`).join('')}</div>`;
}
const letterTile = script => ge => script ? geo(ge) : `<span class="word"><span class="tr" translate="no">${tr(ge)}</span>${geo(ge)}</span>`;

function taskBody(e) {
  const done = L.phase === 'done';
  switch (e.t) {
    case 'intro': { const w = WORDS[e.id]; return { ask: T('Новое слово', 'New word'), html: `<div class="card intro">${word(w.ge, 'big')}${say(w.ge)}<p class="mean">${mean(w)}</p>${T(w.note) ? `<p class="note">${T(w.note)}</p>` : ''}</div>` }; }
    case 'pick': {
      const w = WORDS[e.id];
      if (e.mode === 'mean') return { ask: T('Что это значит?', 'What does it mean?'), html: `<div class="card">${word(w.ge, 'big')}${say(w.ge)}</div>${optionList(e.opts, o => mean(WORDS[o]), e.id)}` };
      return { ask: e.mode === 'listen' ? T('Что прозвучало?', 'What did you hear?') : T('Как это по-грузински?', 'How do you say it in Georgian?'), html: `<div class="card">${e.mode === 'listen' ? listenButtons(e.id) : `<p class="prompt">${mean(w)}</p>`}</div>${optionList(e.opts, o => word(o), e.id)}` };
    }
    case 'pairs': return { ask: T('Собери пары', 'Match the pairs'), html: pairBoard(e.ids, e.right, id => mean(WORDS[id]), id => word(id)) };
    case 'lpairs': return { ask: T('Соедини букву и звук', 'Match letters and sounds'), html: pairBoard(e.ids, e.right, id => soundLabel(LETTER[id]), id => geo(id, 'glyph')) };
    case 'spell': { const w = WORDS[e.id]; return { ask: e.script ? T('Напиши грузинскими буквами', 'Write it in Georgian letters') : T('Собери слово', 'Build the word'), check: true, html: `<div class="card"><p class="prompt">${mean(w)}</p>${e.script ? lat(w.ge) : ''}${canSpeak() ? say(w.ge) : ''}</div>${tileBoard(e.tiles, letterTile(e.script), 'letters', T('нажимай на буквы по порядку', 'tap the letters in order'))}` }; }
    case 'gap': { const s = SENTENCES[e.s], own = geTokens(s); return { ask: T('Какое слово пропущено?', 'Which word is missing?'), html: `<div class="card"><p class="phrase">${own.map((w, i) => i === e.at ? `<span class="hole">${done ? word(w) : ''}</span>` : word(w)).join('')}</p><p class="mean">${mean(s)}</p></div>${optionList(e.opts, o => word(o), own[e.at])}${glossLine(s)}` }; }
    case 'build': {
      const s = SENTENCES[e.s];
      return e.dir === 'ge' ? { ask: T('Собери фразу', 'Build the phrase'), check: true, html: `<div class="card"><p class="prompt">${mean(s)}</p></div>${tileBoard(e.tiles, t => word(t), '', T('нажимай на слова', 'tap the words'))}${glossLine(s)}` }
        : { ask: T('Переведи на русский', 'Translate into English'), check: true, html: `<div class="card"><p class="phrase">${geTokens(s).map(w => word(w)).join('')}</p>${say(s.ge)}</div>${tileBoard(e.tiles, t => t, '', T('нажимай на слова', 'tap the words'))}${glossLine(s)}` };
    }
    case 'lintro': { const l = LETTER[e.ge]; return { ask: T('Новая буква', 'New letter'), html: `<div class="card lintro"><canvas class="trace" data-ge="${l.ge}" aria-label="${T(`Буква ${l.name}, её можно обвести`, `Letter ${l.name}, you can trace it`)}"></canvas><div><p class="sound">${soundLabel(l)} ${say('letter:' + l.ge)}</p><p>${T(l.how)}</p><p class="note">${T('Обведи букву пальцем.', 'Trace the letter with your finger.')}</p><ul class="examples">${exampleWords(l.ge, 2)}</ul></div></div>` }; }
    case 'letter': {
      const l = LETTER[e.ge];
      if (e.mode === 'lsound') return { ask: T('Какой это звук?', 'Which sound is this?'), html: `<div class="card">${geo(l.ge, 'huge')}</div>${optionList(e.opts, o => soundLabel(LETTER[o]), e.ge)}` };
      return { ask: e.mode === 'lhear' ? T('Какая буква прозвучала?', 'Which letter did you hear?') : T('Найди букву', 'Find the letter'), html: `<div class="card">${e.mode === 'lhear' ? listenButtons('letter:' + e.ge) : `<p class="sound xl">${soundLabel(l)}</p>`}</div>${optionList(e.opts, o => geo(o, 'glyph'), e.ge)}` };
    }
    case 'spot': { const w = WORDS[e.id]; return { ask: T('Найди букву в слове', 'Find the letter in the word'), html: `<div class="card"><p class="sound xl">${soundLabel(LETTER[e.ge])}</p></div><div class="spot">${[...w.ge].map((c, i) => `<button data-a="spot" data-i="${i}" ${done ? 'disabled' : ''} class="${done ? c === e.ge ? 'good' : i === L.ui.picked ? 'wrong' : 'dim' : ''}">${geo(c, 'glyph')}</button>`).join('')}</div><p class="gloss">${lat(w.ge)}, ${mean(w)}</p>` }; }
    case 'read': return { ask: T('Прочитай слово', 'Read the word'), html: `<div class="card">${geo(e.id, 'huge word-size')}</div>${optionList(e.opts, o => lat(o), e.id)}` };
  }
}
const glossLine = s => s.gloss.length ? `<p class="gloss">${s.gloss.map(([ge, ...m]) => `${lat(ge)} ${geo(ge)} ${T(m)}`).join('<br>')}</p>` : '';
function solution(e) {
  if (e.s !== undefined) { const s = SENTENCES[e.s]; return { ge: s.ge, mean: mean(s), key: s.ge }; }
  if (e.ge) { const l = LETTER[e.ge]; return { ge: l.ge, mean: T(`звук «${l.cyr}»`, `the sound “${l.lat}”`), key: 'letter:' + l.ge }; }
  return WORDS[e.id] ? { ge: e.id, mean: mean(WORDS[e.id]), key: e.id } : null;
}
const PRAISE = [['სწორია', ['верно', 'right']], ['ძალიან კარგი', ['очень хорошо', 'very good']], ['ყოჩაღ', ['молодец', 'well done']], ['შესანიშნავი', ['отлично', 'excellent']]];

function renderTask(fresh) {
  if (L.kind === 'match') return renderMatch();
  const e = L.q[L.i], body = taskBody(e), done = L.phase === 'done', sol = done ? solution(e) : null;
  const berries = Array.from({ length: L.total }, (_, i) => `<i class="${i < L.solved ? 'on' : ''}"></i>`).join('');
  const intro = e.t === 'intro' || e.t === 'lintro';
  play.innerHTML = `<header class="bar"><button class="icon" data-a="quit" aria-label="${T('Выйти из урока', 'Leave the lesson')}">${ICON.close}</button>
      <div class="berries" role="progressbar" aria-valuemin="0" aria-valuemax="${L.total}" aria-valuenow="${Math.min(L.solved, L.total)}" aria-label="${T('Пройдено', 'Progress')}">${berries}</div>
      <b class="combo">${L.kind === 'exam' ? T(`Ошибки: ${L.miss} из ${EXAM_MISTAKES}`, `Mistakes: ${L.miss} of ${EXAM_MISTAKES}`) : L.combo > 2 ? `${L.combo} ${T('подряд', 'in a row')}` : ''}</b></header>
    <section class="task${fresh ? ' in' : ''}"><h1>${body.ask}</h1>${body.html}</section>
    <footer class="${done ? L.ok ? 'ok' : 'no' : ''}"><div>${done ? `<div class="verdict" role="alert"><strong>${L.ok ? `${lat(PRAISE[L.praise][0])} ${geo(PRAISE[L.praise][0])} <small>${T(PRAISE[L.praise][1])}</small>` : T('Пока нет. Вот как правильно:', 'Not yet. Here is the right answer:')}</strong>
        ${sol ? `<p>${L.order ? T('Обычный порядок: ', 'Usual order: ') : ''}${lat(sol.ge)} ${geo(sol.ge)} <span>${sol.mean}</span></p>` : ''}</div>` : e.opts || e.t === 'spot' ? `<button class="ghost" data-a="skip">${T('Не знаю', "I don't know")}</button>` : ''}
      ${done || intro ? `<button class="main" data-a="next">${T('Дальше', 'Continue')}</button>` : body.check ? `<button class="main" data-a="check" ${L.ui.built.length ? '' : 'disabled'}>${T('Проверить', 'Check')}</button>` : ''}</div></footer>`;
  play.querySelectorAll('canvas.trace').forEach(mountTrace);
  if (fresh) { if (e.t === 'intro' || e.mode === 'listen') speak(e.id); else if (e.t === 'lintro' || e.mode === 'lhear') speak('letter:' + e.ge); }
}
function answer(ok) {
  const e = L.q[L.i], id = itemOf(e);
  L.ok = ok; L.phase = 'done'; L.praise = rnd(PRAISE.length);
  if (ok) { L.solved++; L.combo++; L.top = Math.max(L.top, L.combo); if (!e.again) L.right++; sfx.ok(L.combo); buzz(12); }
  else { L.combo = 0; L.miss++; sfx.bad(); buzz([25, 50, 25]); if (L.kind === 'exam') L.solved++; else L.q.push({ ...e, again: true }); }
  if (id && !(ok && e.again)) mark(id, ok);
  if (e.ids) e.ids.forEach(x => mark(e.t === 'lpairs' ? 'L:' + x : x, true));
  const sol = solution(e);
  if (sol) speak(sol.key);
  save(); renderTask();
  play.querySelector('footer .main')?.focus({ preventScroll: true });
}
function next() {
  const e = L.q[L.i], id = itemOf(e);
  if (e.t === 'intro' || e.t === 'lintro') { L.solved++; if (!S.items[id]) mark(id, true); }
  if (L.kind === 'exam' && L.miss > EXAM_MISTAKES) return finish(false);
  L.i++; L.ui = {}; L.phase = 'ask'; L.order = false;
  if (L.i >= L.q.length) return finish(true);
  renderTask(true); play.scrollTop = 0;
}
function finish(ok) {
  const node = ALL_NODES.find(n => n.id === L.node), perfect = ok && L.miss === 0, review = /review/.test(L.kind);
  S.best.combo = Math.max(S.best.combo, L.top);
  const lines = [];
  if (ok) {
    lines.push([L.kind === 'exam' ? T('Проверка сдана', 'Quiz passed') : review ? T('Повторение', 'Review') : T('Урок пройден', 'Lesson finished'), L.kind === 'exam' ? 25 : review ? 12 : S.done[L.node] ? 8 : 15]);
    if (perfect) lines.push([T('Ни одной ошибки', 'No mistakes'), 5]);
    if (L.top >= 10) lines.push([T(`${L.top} верных подряд`, `${L.top} right in a row`), 3]);
    if (L.kind === 'exam') for (const n of NODES.slice(0, NODES.indexOf(node))) { // passing early settles everything above
      S.done[n.id] ||= 1; for (const w of n.words) S.items[w] ||= { b: 2, n: 1, t: Date.now() };
    }
  }
  const xp = lines.reduce((t, l) => t + l[1], 0), was = today().xp || 0;
  const won = ok ? book({ xp, node, fields: { right: L.right, lessons: review ? 0 : 1, perfect: perfect ? 1 : 0, review: review ? 1 : 0 } }) : (save(), { medals: [], level: 0 });
  ok ? sfx.win() : sfx.bad(); if (ok) { buzz([15, 60, 15, 60, 40]); navigator.storage?.persist?.().catch(() => {}); }
  results({ ok, xp, lines, won, was, title: ok ? L.kind === 'exam' ? T('Проверка сдана!', 'Quiz passed!') : perfect ? T('Без единой ошибки!', 'Not a single mistake!') : T('Готово!', 'Done!') : T('Пока не сдано', 'Not passed yet') });
}
function results({ ok, xp, lines, won, was, title }) {
  const now = today().xp || 0, goal = S.set.goal, s = streak();
  L = null;
  play.innerHTML = `<section class="results">${jug(now / goal, was / goal)}<div><h1>${title}</h1>
    ${ok ? `<p class="gain">+${xp} <small>${plural(xp, 'point')}</small></p><ul class="sum">${lines.map(([t, n]) => `<li><span>${t}</span><b>+${n}</b></li>`).join('')}</ul>
      <p>${now >= goal ? T('Кувшин сегодня полон.', "Today's jug is full.") : T(`В кувшине ${now} из ${goal} на сегодня.`, `The jug holds ${now} of ${goal} for today.`)} ${T(`Подряд: ${counted(s, 'day')}.`, `Streak: ${counted(s, 'day')}.`)}</p>` : `<p>${T(`Ошибок больше ${EXAM_MISTAKES}. Повтори уроки раздела и возвращайся, попыток сколько угодно.`, `More than ${EXAM_MISTAKES} mistakes. Repeat the lessons of this unit and come back, you can try as often as you like.`)}</p>`}
    ${won.level ? `<p class="won"><img src="img/node-now.webp" alt=""><span><b>${T('Уровень', 'Level')} ${won.level}: ${levelName(won.level)}</b>${T('Новое звание за накопленные очки', 'A new title for the points you earned')}</span></p>` : ''}
    ${won.medals.map(a => `<p class="won"><img src="img/badge-${a.id}.webp" alt=""><span><b>${T(a.name)}</b>${T(a.text)}</span></p>`).join('')}
    ${ok && !hosted && !installed() && Object.keys(S.done).length === 3 ? `<p class="hint">${T('Чтобы игра была под рукой, добавь её на экран телефона: «Награды», внизу «На экран телефона».', 'To keep the game at hand, add it to your phone: Awards, then “On your home screen” at the bottom.')}</p>` : ''}
    <button class="main" data-a="close">${T('Продолжить', 'Continue')}</button></div></section>`;
  play.scrollTop = 0;
  play.querySelector('.main').focus({ preventScroll: true });
}

function act(a, el) {
  if (a === 'say') return speak(el.dataset.key);
  if (a === 'slow') return speak(el.dataset.key, true);
  if (a === 'close') return closePlayer();
  if (!L) return;
  if (L.kind === 'match') return matchAct(a, el);
  const e = L.q[L.i];
  if (a === 'quit') return openSheet(`<h2>${T('Выйти из урока?', 'Leave the lesson?')}</h2><p>${T('Ответы по словам сохранятся, но сам урок придётся начать заново.', 'Your answers are saved, but the lesson will start over.')}</p><div class="row"><button class="main" data-a="dismiss">${T('Остаться', 'Stay')}</button><button class="ghost" data-a="leave">${T('Выйти', 'Leave')}</button></div>`);
  if (a === 'next') return L.phase === 'done' || /intro$/.test(e.t) ? next() : undefined;
  if (L.phase === 'done') return;
  if (a === 'pick') { L.ui.picked = +el.dataset.i; return answer(e.opts[L.ui.picked] === (e.t === 'gap' ? geTokens(SENTENCES[e.s])[e.at] : e.t === 'letter' ? e.ge : e.id)); }
  if (a === 'spot') { L.ui.picked = +el.dataset.i; return answer(e.id[L.ui.picked] === e.ge); }
  if (a === 'skip') { L.ui.picked = -1; return answer(false); }
  if (a === 'tile') { L.ui.built.push(+el.dataset.i); sfx.tap(); return renderTask(); }
  if (a === 'untile') { L.ui.built.splice(+el.dataset.k, 1); return renderTask(); }
  if (a === 'check') {
    const got = L.ui.built.map(i => e.tiles[i]);
    if (e.t === 'spell') return answer(got.join('') === e.id);
    const want = tokens(SENTENCES[e.s], e.dir), exact = got.join(' ') === want.join(' ');
    // Word order is loose, so a different order counts, with a note on the usual one.
    const same = [...got].sort().join(' ') === [...want].sort().join(' ');
    L.order = same && !exact && (e.dir === 'ge' || LANG === 'en');
    return answer(same);
  }
  if (a === 'pair') {
    const u = L.ui, letters = e.t === 'lpairs', item = x => letters ? 'L:' + x : x;
    u[el.dataset.side] = el.dataset.id;
    if (el.dataset.side === 'r') speak(letters ? 'letter:' + el.dataset.id : el.dataset.id);
    if (u.l && u.r) {
      const [l, r] = [u.l, u.r]; u.l = u.r = null;
      if (l !== r) { sfx.bad(); mark(item(l), false); renderTask(); [['l', l], ['r', r]].forEach(([s, id]) => play.querySelector(`[data-side="${s}"][data-id="${id}"]`)?.classList.add('shake')); return; }
      u.gone.push(l); sfx.ok(u.gone.length);
    }
    if (u.gone.length === e.ids.length) return answer(true);
    renderTask();
  }
}

// ---------- Tracing pad ----------
function mountTrace(canvas) {
  const size = canvas.clientWidth || 220, dpr = Math.min(2, devicePixelRatio || 1), c = canvas.getContext('2d');
  canvas.width = canvas.height = size * dpr; c.scale(dpr, dpr);
  const ghost = () => {
    c.clearRect(0, 0, size, size); c.fillStyle = 'rgba(51,34,42,.26)'; c.textAlign = 'center';
    c.font = `600 ${size * .72}px "Noto Serif Georgian", serif`;
    const m = c.measureText(canvas.dataset.ge);
    c.fillText(canvas.dataset.ge, size / 2, size / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  };
  ghost(); document.fonts?.load(`600 40px "Noto Serif Georgian"`, canvas.dataset.ge).then(() => { if (canvas.isConnected && !drawn) ghost(); }).catch(() => {});
  let last = null, drawn = false;
  const at = ev => { const r = canvas.getBoundingClientRect(); return [(ev.clientX - r.left) * size / r.width, (ev.clientY - r.top) * size / r.height]; };
  const stroke = (a, b) => {
    drawn = true; c.lineCap = 'round';
    for (let k = -3; k <= 3; k++) { c.strokeStyle = ['#b8662c', '#d98a34', '#8c3a30'][(k + 3) % 3]; c.lineWidth = size * .02; c.beginPath(); c.moveTo(a[0] + k * size * .009, a[1] + k * size * .007); c.lineTo(b[0] + k * size * .009, b[1] + k * size * .007); c.stroke(); }
  };
  canvas.onpointerdown = ev => { canvas.setPointerCapture(ev.pointerId); last = at(ev); stroke(last, last); };
  canvas.onpointermove = ev => { if (last) { const p = at(ev); stroke(last, p); last = p; } };
  canvas.onpointerup = canvas.onpointercancel = () => { last = null; };
  canvas.ondblclick = () => { drawn = false; ghost(); };
  canvas.wipe = () => { drawn = false; ghost(); };
}
