// Screens and navigation.
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TABS = [['path', ['Путь', 'Path']], ['letters', ['Буквы', 'Letters']], ['words', ['Слова', 'Words']], ['awards', ['Награды', 'Awards']]];
let tab = 'path', query = '', levelFilter = 'all', rows = 0;
let pathLevel = null; // the level on screen; null follows the player

// ---------- Path ----------
const SWAY = [34, 63, 41, 66, 37];
const ROW = 126, HEAD = 250;
function branchPath(n) {
  const pts = [[50, 0], ...Array.from({ length: n }, (_, i) => [SWAY[i % 5], HEAD + ROW * i + ROW / 2]), [50, HEAD + ROW * n + 90]];
  return pts.slice(1).reduce((d, [x, y], i) => { const [a, b] = pts[i], m = (b + y) / 2; return `${d}C${a} ${m} ${x} ${m} ${x} ${y}`; }, 'M50 0');
}
function landHtml(u, ui) {
  const n = u.nodes.length, first = NODES.indexOf(u.nodes[0]), cur = currentIndex(), done = u.nodes.filter(x => S.done[x.id]).length;
  return `<section class="land" id="unit-${ui + 1}" style="height:${HEAD + ROW * n + 90}px">
    <img class="scene" src="img/${u.img}.webp" alt="" loading="lazy" width="840" height="1180">
    <svg class="branch" viewBox="0 0 100 ${HEAD + ROW * n + 90}" preserveAspectRatio="none" aria-hidden="true"><path d="${branchPath(n)}"/><path class="thin" d="${branchPath(n)}"/></svg>
    <header><div class="plate"><h3>${ui + 1}. ${T(u.title)}</h3><p><i class="pen">${T(u.place)}</i>${T(`Пройдено ${done} из ${n}`, `Done ${done} of ${n}`)}</p></div><button class="tipbtn" data-a="tip" data-u="${ui}" aria-label="${T('Подсказка к разделу', 'About this unit')}">${ICON.tip}</button></header>
    ${u.nodes.map((x, i) => {
      const k = first + i, state = S.done[x.id] ? 'done' : k === cur ? 'now' : isOpen(k) ? 'now' : 'lock', px = SWAY[i % 5], exam = x.kind === 'exam';
      return `<button class="node ${state} ${exam ? 'exam' : ''} ${px < 50 ? 'right' : 'left'}" data-a="node" data-k="${k}" style="left:${px}%;top:${HEAD + ROW * i + ROW / 2}px" ${k === cur ? 'id="current"' : ''}>
        <img src="img/${exam ? 'jug' : 'node'}-${state}.webp" alt="" width="130" height="130"><span class="mark">${state === 'done' ? ICON.check : state === 'lock' ? ICON.lock : ''}</span>
        <span class="label"><b>${T(x.title)}</b><small>${state === 'now' ? exam ? T('Сдать раздел', 'Pass the unit') : T('Начать', 'Start') : state === 'done' ? T('Повторить', 'Repeat') : exam ? T('Уже знаю это', 'I know this') : counted(x.words.length, 'word')}</small></span></button>`;
    }).join('')}
  </section>`;
}
const levelNodes = n => NODES.filter(x => UNITS[x.unit].level === n);
const levelShare = n => { const all = levelNodes(n); return all.filter(x => S.done[x.id]).length / all.length; };
const shownLevel = () => pathLevel ?? UNITS[NODES[currentIndex()]?.unit ?? UNITS.length - 1].level;
const levelBar = (action, on) => `<div class="levels">${LEVELS.map((l, i) => `<button data-a="${action}" data-id="${i}" aria-pressed="${on === i}" aria-label="${T('Уровень', 'Level')} ${i + 1}. ${T(l.name)}" title="${T(l.name)}" style="--s:${levelShare(i) * 100}%">${i + 1}</button>`).join('')}</div>`;
function pathView() {
  const n = shownLevel(), l = LEVELS[n], units = UNITS.map((u, i) => [u, i]).filter(([u]) => u.level === n), count = units.reduce((t, [u]) => t + u.words.length, 0), next = LEVELS[n + 1], all = Object.keys(WORDS).length, finished = currentIndex() < 0;
  return `<div class="path"><div class="gate"><img class="sign" src="img/sign-${n + 1}.webp" alt="" width="315" height="360"><h2>${T('Уровень', 'Level')} ${n + 1}. ${T(l.name)}</h2><p class="pen">${T(l.text)}</p>
      <p>${counted(count, 'word')}, ${T('пройдено', 'done')} ${Math.floor(levelShare(n) * 100)}%</p>${levelBar('level', n)}</div>
    ${units.map(([u, i]) => landHtml(u, i)).join('')}
    <div class="gate end">${next ? `<h2>${T('Дальше', 'Next')}: ${T(next.name)}</h2><p class="pen">${T(next.text)}</p><button class="main" data-a="level" data-id="${n + 1}">${T('Уровень', 'Level')} ${n + 2}</button>`
      : `<h2>${finished ? T('Путь пройден. Гаумарджос!', 'The path is done. Gaumarjos!') : T('Здесь путь кончается', 'The path ends here')}</h2><p>${finished ? T('Возвращайся повторять слова, чтобы они не забылись.', 'Come back to review the words, so that they stay with you.') : T(`Всего ${counted(all, 'word')}: от «привет» до «остроконечный».`, `${counted(all, 'word')} in all, from “hello” to “pointed”.`)}</p>`}</div></div>`;
}

// ---------- Side panel ----------
function reviewButton() {
  const due = dueItems('word').length;
  return known('word').length < 5 ? '' : `<button class="main" data-a="review">${due ? `${T('Повторить', 'Review')}: ${counted(due, 'word')}` : T('Повторить слова', 'Review words')}</button>`;
}
// The Words tab offers both ways to review: plain pairs, or mixed tasks.
const practiceButtons = () => known('word').length < 5 ? '' : `<div class="row practice"><button class="main" data-a="match">${T('Повторять парами', 'Match pairs')}</button><button class="ghost" data-a="review">${T('Повторять в заданиях', 'Review in tasks')}</button></div>`;
function sideHtml() {
  const xp = today().xp || 0, goal = S.set.goal;
  return `<div class="sidebox"><div class="goal">${jug(xp / goal)}<div><h2>${xp} ${T('из', 'of')} ${goal}</h2><p>${xp >= goal ? T('Кувшин полон, цель дня выполнена', "The jug is full, today's goal is met") : T('очков сегодня', 'points today')}</p></div></div>
    ${reviewButton() || `<p>${T('После первого урока здесь появится повторение слов.', 'After your first lesson you can review words here.')}</p>`}</div>`;
}
function topHtml() {
  const s = streak(), xp = totalXp();
  return `<b class="brand">${T('Вази', 'Vazi')} <span class="ge" lang="ka">ვაზი</span></b><button class="lang" data-a="set" data-key="lang" data-v="${T('en', 'ru')}" lang="${T('en', 'ru')}" aria-label="${T('Switch to English', 'Перейти на русский')}">${T('EN', 'РУ')}</button><span class="stats"><span title="${T('Дней подряд', 'Days in a row')}">${ICON.sun}<b>${s}</b><small>${plural(s, 'day')}</small></span><span title="${T('Очки', 'Points')}"><i class="berry"></i><b>${xp}</b><small>${plural(xp, 'point')}</small></span></span>`;
}

// ---------- Letters ----------
function lettersView() {
  const have = known('letter').length, due = dueItems('letter').length;
  return `<div class="page"><h1>${T('Буквы', 'Letters')}</h1><p class="lead">${T('В грузинском 33 буквы, и каждая всегда читается одинаково. Заглавных в обычном письме нет. Буквы можно учить отдельно от пути, в любом порядке.', 'Georgian has 33 letters, and each is always read the same way. Everyday writing has no capitals. You can learn the letters apart from the path, in any order.')}</p>
    ${have >= 5 ? `<button class="main" data-a="letter-review">${due ? `${T('Повторить буквы', 'Review letters')}: ${due}` : T('Потренировать буквы', 'Practice letters')}</button>` : ''}
    ${LETTER_NODES.map((n, i) => { const g = LETTER_GROUPS[i]; return `<section class="group"><header><div><h2>${T(g.name)}</h2><p>${T(g.text)}</p></div><button class="main ${S.done[n.id] ? 'again' : ''}" data-a="letters" data-i="${i}">${S.done[n.id] ? T('Повторить', 'Repeat') : T('Учить', 'Learn')}</button></header>
      <div class="abc">${n.letters.map(ge => { const x = S.items['L:' + ge]; return `<button data-a="letter" data-ge="${ge}" class="${x ? 'seen' : ''}"><span class="ge" lang="ka">${ge}</span><span class="tr">${tr(ge)}</span><i style="--s:${x ? Math.max(1, x.b) * 20 : 0}%"></i></button>`; }).join('')}</div></section>`; }).join('')}</div>`;
}
function letterSheet(ge) {
  const l = LETTER[ge], i = LETTERS.indexOf(l), at = d => LETTERS[(i + d + 33) % 33].ge;
  openSheet(`<div class="lintro"><div><canvas class="trace" data-ge="${ge}" aria-label="${T(`Буква ${l.name}, её можно обвести`, `Letter ${l.name}, you can trace it`)}"></canvas><button class="link" data-a="wipe">${T('Стереть', 'Clear')}</button></div><div><h2>${tr(ge)} <small>${T(`«${l.name}»`, `“${l.name}”`)}</small> ${say('letter:' + ge)}</h2><p>${T(l.how)}</p><ul class="examples">${exampleWords(ge, 4)}</ul></div></div>
    <div class="row"><button class="ghost" data-a="letter" data-ge="${at(-1)}">${T('Предыдущая', 'Previous')}</button><button class="ghost" data-a="letter" data-ge="${at(1)}">${T('Следующая', 'Next')}</button><button class="main" data-a="dismiss">${T('Готово', 'Done')}</button></div>`);
  $('sheet').querySelectorAll('canvas.trace').forEach(mountTrace);
}

// ---------- Dictionary ----------
function wordRows() {
  const q = query.trim().toLowerCase().replace(/ё/g, 'е');
  const list = Object.values(WORDS).filter(w => (levelFilter === 'all' || (levelFilter === 'known' ? !!S.items[w.ge] : w.level === +levelFilter))
    && (!q || [w.ge, latin(w.ge), latin(w.ge).replace(/'/g, ''), cyrillic(w.ge), w.ru.replace(/ё/g, 'е'), w.en].some(t => t.toLowerCase().includes(q))));
  if (!list.length) return `<p class="empty">${levelFilter === 'known' && !q ? T('Пока пусто. Пройди первый урок, и слова появятся здесь.', 'Nothing yet. Finish your first lesson, and words will appear here.') : T('Ничего не нашлось. Попробуй по-русски или транслитом.', 'Nothing found. Try English or the transliteration.')}</p>`;
  const more = list.length - rows, title = LEVELS[levelFilter] && T(LEVELS[levelFilter].name);
  return `<p class="count">${title ? `${title}: ` : ''}${counted(list.length, 'word')}</p><ul class="dict">${list.slice(0, rows).map(w => { const b = S.items[w.ge]?.b; return `<li>${say(w.ge) || '<span></span>'}${word(w.ge)}<span class="ru">${mean(w)}</span><span class="dots" title="${b === undefined ? T('ещё не встречалось', 'not met yet') : T(`прочность ${b} из 5`, `strength ${b} of 5`)}">${b === undefined ? '' : [1, 2, 3, 4, 5].map(i => `<i class="${i <= b ? 'on' : ''}"></i>`).join('')}</span></li>`; }).join('')}</ul>${more > 0 ? `<button class="ghost more" data-a="more">${T('Показать ещё', 'Show')} ${Math.min(more, PAGE)}${T('', ' more')}</button>` : ''}`;
}
const PAGE = 80;
const freshRows = () => { rows = PAGE; $('rows').innerHTML = wordRows(); };
const wordsView = () => (rows ||= PAGE, `<div class="page"><h1>${T('Слова', 'Words')}</h1><p class="lead">${T('Весь словарь игры. Точки показывают, насколько прочно слово запомнилось.', 'Every word in the game. The dots show how well you remember it.')}</p>${practiceButtons()}
  <input id="search" type="search" enterkeyhint="search" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${T('Искать: вода', 'Search: water')}, ts'q'ali, წყალი" aria-label="${T('Поиск по словам', 'Search words')}" value="${esc(query)}" autocomplete="off">
  <div class="chips">${[['all', T('Все', 'All')], ['known', T('Знакомые', 'Met')]].map(([id, t]) => `<button data-a="filter" data-id="${id}" aria-pressed="${levelFilter === id}">${t}</button>`).join('')}</div>${levelBar('filter', +levelFilter)}<div id="rows">${wordRows()}</div></div>`);

// ---------- Awards and settings ----------
function awardsView() {
  const xp = totalXp(), n = level(xp), a = levelStart(n), b = levelStart(n + 1), got = ACHIEVEMENTS.filter(x => S.ach[x.id]).length;
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(dayKey(), i - 6)), max = Math.max(S.set.goal, ...week.map(k => S.days[k]?.xp || 0));
  const choice = (key, opts) => `<div class="chips">${opts.map(([v, t]) => `<button data-a="set" data-key="${key}" data-v="${v}" aria-pressed="${String(S.set[key]) === String(v)}">${t}</button>`).join('')}</div>`;
  const saved = { synced: T('Прогресс сохраняется в твоём аккаунте.', 'Your progress is saved to your account.'), saving: T('Сохраняю…', 'Saving…'), error: T('Аккаунт сейчас не отвечает, прогресс хранится в этом браузере.', 'Your account is not answering right now, progress is kept in this browser.'), local: T('Прогресс хранится в этом браузере.', 'Progress is kept in this browser.') }[cloudStatus];
  return `<div class="hero"><img src="img/marani.webp" alt="" width="840" height="1180"><div><h1>${levelName(n)}</h1><p>${T('Уровень', 'Level')} ${n}. ${counted(xp, 'point')}, ${T(`до следующего ещё ${b - xp}`, `${b - xp} to the next`)}</p><div class="meter"><i style="width:${(xp - a) / (b - a) * 100}%"></i></div></div></div>
  <div class="page"><div class="narrow">${sideHtml()}</div><dl class="facts">${[[known('word').length, `${plural(known('word').length, 'word')} ${T('из', 'of')} ${Object.keys(WORDS).length}`], [known('letter').length, `${plural(known('letter').length, 'letter')} ${T('из', 'of')} 33`], [streak(), `${plural(streak(), 'day')} ${T('подряд', 'in a row')}`], [total('perfect'), `${plural(total('perfect'), 'lesson')} ${T('без ошибок', 'with no mistakes')}`]].map(([v, t]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <h2>${T('Неделя', 'This week')}</h2><div class="week">${week.map(k => { const v = S.days[k]?.xp || 0, [y, m, d] = k.split('-').map(Number); return `<div><b>${v || ''}</b><i class="${v >= S.set.goal ? 'full' : ''}" style="height:${v / max * 84}px"></i><span>${T('вс пн вт ср чт пт сб', 'Su Mo Tu We Th Fr Sa').split(' ')[new Date(y, m - 1, d).getDay()]}</span></div>`; }).join('')}</div>
    <h2>${T('Значки', 'Badges')}: ${got} ${T('из', 'of')} ${ACHIEVEMENTS.length}</h2><ul class="badges">${ACHIEVEMENTS.map(x => { const v = Math.min(x.of, x.val()), has = !!S.ach[x.id]; return `<li class="${has ? 'has' : ''}"><img src="img/badge-${x.id}.webp" alt="" width="110" height="110" loading="lazy"><b>${T(x.name)}</b><span>${T(x.text)}</span>${has ? '' : `<small>${v} ${T('из', 'of')} ${x.of}</small>`}</li>`; }).join('')}</ul>
    <h2>${T('Настройки', 'Settings')}</h2><div class="settings">
      <div><h3>Язык / Language</h3>${choice('lang', [['ru', 'Русский'], ['en', 'English']])}</div>
      ${LANG === 'ru' ? `<div><h3>Транслит</h3>${choice('alphabet', [['lat', 'gamarjoba'], ['cyr', 'гамарджоба']])}</div>` : ''}
      <div><h3>${T('Что крупнее', 'Show larger')}</h3>${choice('lead', [['tr', T('Транслит', 'Transliteration')], ['ge', T('Грузинские буквы', 'Georgian letters')]])}</div>
      <div><h3>${T('Цель на день', 'Daily goal')}</h3>${choice('goal', [[15, '15'], [30, '30'], [50, '50'], [80, '80']])}</div>
      <div><h3>${T('Голос', 'Voice')}</h3>${choice('voice', [[true, T('Включён', 'On')], [false, T('Выключен', 'Off')]])}</div>
      <div><h3>${T('Звуки', 'Sounds')}</h3>${choice('sound', [[true, T('Включены', 'On')], [false, T('Выключены', 'Off')]])}</div>
      ${deviceSettings()}
      <div><h3>${T('Начать заново', 'Start over')}</h3><button class="ghost" data-a="reset">${T('Стереть прогресс', 'Erase progress')}</button></div></div>
    <p class="small">${saved} ${T('Голос синтезированный: Natia из проекта RHVoice (Бека Гозалишвили, Ольга Яковлева, Владимер Урдулашвили), бесплатно для частных лиц и личного использования.', 'The voice is synthesized: Natia from the RHVoice project (Beka Gozalishvili, Olga Yakovleva, Vladimer Urdulashvili), free for individuals and personal use.')}</p></div>`;
}

// ---------- Shell ----------
const VIEWS = { path: pathView, letters: lettersView, words: wordsView, awards: awardsView };
function render() {
  useLang(S.set.lang);
  document.body.classList.toggle('lead-ge', S.set.lead === 'ge');
  $('nav').innerHTML = TABS.map(([id, t]) => `<a href="#${id}" ${tab === id ? 'aria-current="page"' : ''}>${ICON[id]}<span>${T(t)}</span></a>`).join('');
  $('top').innerHTML = topHtml();
  $('main').innerHTML = VIEWS[tab]();
  $('side').innerHTML = sideHtml();
}
function toCurrent() { if (tab === 'path') { const n = $('current'); if (n && currentIndex() > 0) n.scrollIntoView({ block: 'center' }); else scrollTo(0, 0); } }
function route() {
  const id = location.hash.slice(1), old = tab;
  tab = VIEWS[id] ? id : 'path';
  render();
  if (tab === 'path') { if (old !== tab && pathLevel !== null) { pathLevel = null; render(); } toCurrent(); } else if (old !== tab) scrollTo(0, 0);
}
function openSheet(html) { const d = $('sheet'); d.innerHTML = html; d.scrollTop = 0; if (!d.open) { d.showModal(); d.focus({ preventScroll: true }); hold(); } document.body.classList.add('busy'); }

function onAction(a, el) {
  if (a === 'dismiss') return $('sheet').close();
  if (a === 'leave') { $('sheet').close(); return closePlayer(); }
  if (a === 'wipe') return $('sheet').querySelector('canvas.trace')?.wipe();
  if (a === 'node') {
    const k = +el.dataset.k, node = NODES[k];
    if (isOpen(k)) return start(node.kind, node);
    const exam = UNITS[node.unit].nodes.at(-1);
    return openSheet(`<h2>${node.kind === 'exam' ? T('Сдать досрочно?', 'Skip ahead?') : T('Этот урок ещё закрыт', 'This lesson is still closed')}</h2><p>${node.kind === 'exam' ? '' : T('Уроки открываются по порядку, сверху вниз. ', 'Lessons open in order, from top to bottom. ')}${T(`Если раздел «${UNITS[node.unit].title[0]}» уже знаком, сдай проверку: 15 вопросов, до ${EXAM_MISTAKES} ошибок. Всё, что выше, тоже засчитается.`, `If you already know “${UNITS[node.unit].title[1]}”, take the quiz: 15 questions, up to ${EXAM_MISTAKES} mistakes. Everything above will count as done too.`)}</p><div class="row"><button class="main" data-a="jump" data-id="${exam.id}">${T('Сдать проверку', 'Take the quiz')}</button><button class="ghost" data-a="dismiss">${T('Закрыть', 'Close')}</button></div>`);
  }
  if (a === 'jump') { $('sheet').close(); return start('exam', NODES.find(n => n.id === el.dataset.id)); }
  if (a === 'tip') { const u = UNITS[+el.dataset.u]; return openSheet(`<h2>${T(u.title)}</h2><p>${T(u.tip)}</p><ul class="examples">${u.sentences.slice(0, 4).map(i => SENTENCES[i]).map(s => `<li>${say(s.ge)}${word(s.ge)}<span>${mean(s)}</span></li>`).join('')}</ul><div class="row"><button class="main" data-a="dismiss">${T('Понятно', 'Got it')}</button></div>`); }
  if (a === 'review') return start('review');
  if (a === 'match') return startMatch();
  if (a === 'letter-review') return start('letter-review');
  if (a === 'letters') return start('letters', LETTER_NODES[+el.dataset.i]);
  if (a === 'letter') { letterSheet(el.dataset.ge); return speak('letter:' + el.dataset.ge); }
  if (a === 'filter') { levelFilter = el.dataset.id; document.querySelectorAll('[data-a="filter"]').forEach(b => b.setAttribute('aria-pressed', b === el)); return freshRows(); }
  if (a === 'more') { rows += PAGE; $('rows').innerHTML = wordRows(); return; }
  if (a === 'level') { pathLevel = +el.dataset.id; render(); return scrollTo(0, 0); }
  if (a === 'set') { const v = el.dataset.v; S.set[el.dataset.key] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; S.setAt = Date.now(); save(); const y = scrollY; render(); scrollTo(0, y); return; }
  if (a === 'reset') return openSheet(`<h2>${T('Стереть весь прогресс?', 'Erase all progress?')}</h2><p>${T('Очки, слова и значки исчезнут на всех устройствах. Вернуть их нельзя.', 'Points, words and badges will disappear on all your devices. This cannot be undone.')}</p><div class="row"><button class="main" data-a="dismiss">${T('Оставить', 'Keep it')}</button><button class="ghost" data-a="wipe-all">${T('Стереть', 'Erase')}</button></div>`);
  if (a === 'wipe-all') { const set = S.set; S = emptyState(); S.set = set; S.reset = S.setAt = S.started = Date.now(); save(); $('sheet').close(); return render(); }
  if (deviceAction(a)) return;
  act(a, el);
}
$('sheet').addEventListener('close', () => document.body.classList.toggle('busy', !play.hidden));
document.addEventListener('click', ev => {
  const el = ev.target.closest('[data-a]');
  if (el && !el.disabled) return onAction(el.dataset.a, el);
  if (ev.target === $('sheet')) $('sheet').close();
});
document.addEventListener('input', ev => { if (ev.target.id === 'search') { query = ev.target.value; freshRows(); } });
document.addEventListener('keydown', ev => {
  if (!L || $('sheet').open || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  if (/^[1-9]$/.test(ev.key)) { const b = play.querySelectorAll('.opts button, .spot button')[+ev.key - 1]; if (b && !b.disabled) b.click(); }
  else if (ev.key === 'Enter' && !/BUTTON|A/.test(document.activeElement?.tagName)) play.querySelector('footer .main:not([disabled])')?.click();
  else if (ev.key === 'Escape') onAction('quit', play);
});
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'search') ev.target.blur(); }); // lets the phone keyboard go
addEventListener('hashchange', route);
onRemote = changed => { if (changed && !L) { render(); toCurrent(); } };
onVoice = () => { if (!L) render(); else if (L.phase === 'ask') renderTask(); };

function boot(kept) {
  route();
  if (kept?.L?.q) { L = kept.L; openPlayer(); }
  connectCloud();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ L }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
