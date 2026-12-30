// Screens and navigation.
const $ = id => document.getElementById(id);
const plural = (n, one, few, many) => { const a = n % 100, b = n % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many; };
const days = n => `${n} ${plural(n, 'день', 'дня', 'дней')}`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const TABS = [['path', 'Путь'], ['letters', 'Буквы'], ['words', 'Слова'], ['awards', 'Награды']];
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
    <header><div class="plate"><h3>${ui + 1}. ${u.title}</h3><p><i class="pen">${u.place}</i>Пройдено ${done} из ${n}</p></div><button class="tipbtn" data-a="tip" data-u="${ui}" aria-label="Подсказка к разделу">${ICON.tip}</button></header>
    ${u.nodes.map((x, i) => {
      const k = first + i, state = S.done[x.id] ? 'done' : k === cur ? 'now' : isOpen(k) ? 'now' : 'lock', px = SWAY[i % 5], exam = x.kind === 'exam';
      return `<button class="node ${state} ${exam ? 'exam' : ''} ${px < 50 ? 'right' : 'left'}" data-a="node" data-k="${k}" style="left:${px}%;top:${HEAD + ROW * i + ROW / 2}px" ${k === cur ? 'id="current"' : ''}>
        <img src="img/${exam ? 'jug' : 'node'}-${state}.webp" alt="" width="130" height="130"><span class="mark">${state === 'done' ? ICON.check : state === 'lock' ? ICON.lock : ''}</span>
        <span class="label"><b>${x.title}</b><small>${state === 'now' ? exam ? 'Сдать раздел' : 'Начать' : state === 'done' ? 'Повторить' : exam ? 'Уже знаю это' : `${x.words.length} ${plural(x.words.length, 'слово', 'слова', 'слов')}`}</small></span></button>`;
    }).join('')}
  </section>`;
}
const levelNodes = n => NODES.filter(x => UNITS[x.unit].level === n);
const levelShare = n => { const all = levelNodes(n); return all.filter(x => S.done[x.id]).length / all.length; };
const shownLevel = () => pathLevel ?? UNITS[NODES[currentIndex()]?.unit ?? UNITS.length - 1].level;
const levelBar = (action, on) => `<div class="levels">${LEVELS.map((l, i) => `<button data-a="${action}" data-id="${i}" aria-pressed="${on === i}" aria-label="Уровень ${i + 1}. ${l.name}" title="${l.name}" style="--s:${levelShare(i) * 100}%">${i + 1}</button>`).join('')}</div>`;
function pathView() {
  const n = shownLevel(), l = LEVELS[n], units = UNITS.map((u, i) => [u, i]).filter(([u]) => u.level === n), count = units.reduce((t, [u]) => t + u.words.length, 0), next = LEVELS[n + 1], all = Object.keys(WORDS).length, finished = currentIndex() < 0;
  return `<div class="path"><div class="gate"><img class="sign" src="img/sign-${n + 1}.webp" alt="" width="315" height="360"><h2>Уровень ${n + 1}. ${l.name}</h2><p class="pen">${l.text}</p>
      <p>${count} ${plural(count, 'слово', 'слова', 'слов')}, пройдено ${Math.floor(levelShare(n) * 100)}%</p>${levelBar('level', n)}</div>
    ${units.map(([u, i]) => landHtml(u, i)).join('')}
    <div class="gate end">${next ? `<h2>Дальше: ${next.name}</h2><p class="pen">${next.text}</p><button class="main" data-a="level" data-id="${n + 1}">Уровень ${n + 2}</button>`
      : `<h2>${finished ? 'Путь пройден. Гаумарджос!' : 'Здесь путь кончается'}</h2><p>${finished ? 'Возвращайся повторять слова, чтобы они не забылись.' : `Всего ${all} ${plural(all, 'слово', 'слова', 'слов')}: от «привет» до «остроконечный».`}</p>`}</div></div>`;
}

// ---------- Side panel ----------
function reviewButton(cls = '') {
  const due = dueItems('word').length;
  return known('word').length < 5 ? '' : `<button class="main ${cls}" data-a="review">${due ? `Повторить: ${due} ${plural(due, 'слово', 'слова', 'слов')}` : 'Повторить слова'}</button>`;
}
function sideHtml() {
  const xp = today().xp || 0, goal = S.set.goal;
  return `<div class="sidebox"><div class="goal">${jug(xp / goal)}<div><h2>${xp} из ${goal}</h2><p>${xp >= goal ? 'Кувшин полон, цель дня выполнена' : 'очков сегодня'}</p></div></div>
    ${reviewButton() || '<p>После первого урока здесь появится повторение слов.</p>'}</div>`;
}
function topHtml() {
  const s = streak(), xp = totalXp();
  return `<b class="brand">Вази <span class="ge" lang="ka">ვაზი</span></b><span class="stats"><span title="Дней подряд">${ICON.sun}<b>${s}</b><small>${plural(s, 'день', 'дня', 'дней')}</small></span><span title="Очки"><i class="berry"></i><b>${xp}</b><small>${plural(xp, 'очко', 'очка', 'очков')}</small></span></span>`;
}

// ---------- Letters ----------
function lettersView() {
  const have = known('letter').length, due = dueItems('letter').length;
  return `<div class="page"><h1>Буквы</h1><p class="lead">В грузинском 33 буквы, и каждая всегда читается одинаково. Заглавных в обычном письме нет. Буквы можно учить отдельно от пути, в любом порядке.</p>
    ${have >= 5 ? `<button class="main" data-a="letter-review">${due ? `Повторить буквы: ${due}` : 'Потренировать буквы'}</button>` : ''}
    ${LETTER_NODES.map((n, i) => { const g = LETTER_GROUPS[i]; return `<section class="group"><header><div><h2>${g.name}</h2><p>${g.text}</p></div><button class="main ${S.done[n.id] ? 'again' : ''}" data-a="letters" data-i="${i}">${S.done[n.id] ? 'Повторить' : 'Учить'}</button></header>
      <div class="abc">${n.letters.map(ge => { const x = S.items['L:' + ge]; return `<button data-a="letter" data-ge="${ge}" class="${x ? 'seen' : ''}"><span class="ge" lang="ka">${ge}</span><span class="tr">${tr(ge)}</span><i style="--s:${x ? Math.max(1, x.b) * 20 : 0}%"></i></button>`; }).join('')}</div></section>`; }).join('')}</div>`;
}
function letterSheet(ge) {
  const l = LETTER[ge], i = LETTERS.indexOf(l), at = d => LETTERS[(i + d + 33) % 33].ge;
  openSheet(`<div class="lintro"><div><canvas class="trace" data-ge="${ge}" aria-label="Буква ${l.name}, её можно обвести"></canvas><button class="link" data-a="wipe">Стереть</button></div><div><h2>${tr(ge)} <small>«${l.name}»</small> ${say('letter:' + ge)}</h2><p>${l.how}</p><ul class="examples">${exampleWords(ge, 4)}</ul></div></div>
    <div class="row"><button class="ghost" data-a="letter" data-ge="${at(-1)}">Предыдущая</button><button class="ghost" data-a="letter" data-ge="${at(1)}">Следующая</button><button class="main" data-a="dismiss">Готово</button></div>`);
  $('sheet').querySelectorAll('canvas.trace').forEach(mountTrace);
}

// ---------- Dictionary ----------
function wordRows() {
  const q = query.trim().toLowerCase().replace(/ё/g, 'е');
  const list = Object.values(WORDS).filter(w => (levelFilter === 'all' || (levelFilter === 'known' ? !!S.items[w.ge] : w.level === +levelFilter))
    && (!q || [w.ge, latin(w.ge), latin(w.ge).replace(/'/g, ''), cyrillic(w.ge), w.ru.replace(/ё/g, 'е')].some(t => t.toLowerCase().includes(q))));
  if (!list.length) return `<p class="empty">${levelFilter === 'known' && !q ? 'Пока пусто. Пройди первый урок, и слова появятся здесь.' : 'Ничего не нашлось. Попробуй по-русски или транслитом.'}</p>`;
  const more = list.length - rows, title = LEVELS[levelFilter]?.name;
  return `<p class="count">${title ? `${title}: ` : ''}${list.length} ${plural(list.length, 'слово', 'слова', 'слов')}</p><ul class="dict">${list.slice(0, rows).map(w => { const b = S.items[w.ge]?.b; return `<li>${say(w.ge) || '<span></span>'}${word(w.ge)}<span class="ru">${w.ru}</span><span class="dots" title="${b === undefined ? 'ещё не встречалось' : `прочность ${b} из 5`}">${b === undefined ? '' : [1, 2, 3, 4, 5].map(i => `<i class="${i <= b ? 'on' : ''}"></i>`).join('')}</span></li>`; }).join('')}</ul>${more > 0 ? `<button class="ghost more" data-a="more">Показать ещё ${Math.min(more, PAGE)}</button>` : ''}`;
}
const PAGE = 80;
const freshRows = () => { rows = PAGE; $('rows').innerHTML = wordRows(); };
const wordsView = () => (rows ||= PAGE, `<div class="page"><h1>Слова</h1><p class="lead">Весь словарь игры. Точки показывают, насколько прочно слово запомнилось.</p>${reviewButton('narrow')}
  <input id="search" type="search" enterkeyhint="search" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Искать: вода, ts'q'ali, წყალი" aria-label="Поиск по словам" value="${esc(query)}" autocomplete="off">
  <div class="chips">${[['all', 'Все'], ['known', 'Знакомые']].map(([id, t]) => `<button data-a="filter" data-id="${id}" aria-pressed="${levelFilter === id}">${t}</button>`).join('')}</div>${levelBar('filter', +levelFilter)}<div id="rows">${wordRows()}</div></div>`);

// ---------- Awards and settings ----------
function awardsView() {
  const xp = totalXp(), n = level(xp), a = levelStart(n), b = levelStart(n + 1), got = ACHIEVEMENTS.filter(x => S.ach[x.id]).length;
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(dayKey(), i - 6)), max = Math.max(S.set.goal, ...week.map(k => S.days[k]?.xp || 0));
  const choice = (key, opts) => `<div class="chips">${opts.map(([v, t]) => `<button data-a="set" data-key="${key}" data-v="${v}" aria-pressed="${String(S.set[key]) === String(v)}">${t}</button>`).join('')}</div>`;
  const saved = { synced: 'Прогресс сохраняется в твоём аккаунте.', saving: 'Сохраняю…', error: 'Аккаунт сейчас не отвечает, прогресс хранится в этом браузере.', local: 'Прогресс хранится в этом браузере.' }[cloudStatus];
  return `<div class="hero"><img src="img/marani.webp" alt="" width="840" height="1180"><div><h1>${levelName(n)}</h1><p>Уровень ${n}. ${xp} ${plural(xp, 'очко', 'очка', 'очков')}, до следующего ещё ${b - xp}</p><div class="meter"><i style="width:${(xp - a) / (b - a) * 100}%"></i></div></div></div>
  <div class="page"><div class="narrow">${sideHtml()}</div><dl class="facts">${[[known('word').length, plural(known('word').length, 'слово', 'слова', 'слов') + ` из ${Object.keys(WORDS).length}`], [known('letter').length, plural(known('letter').length, 'буква', 'буквы', 'букв') + ' из 33'], [streak(), plural(streak(), 'день', 'дня', 'дней') + ' подряд'], [total('perfect'), plural(total('perfect'), 'урок', 'урока', 'уроков') + ' без ошибок']].map(([v, t]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <h2>Неделя</h2><div class="week">${week.map(k => { const v = S.days[k]?.xp || 0, [y, m, d] = k.split('-').map(Number); return `<div><b>${v || ''}</b><i class="${v >= S.set.goal ? 'full' : ''}" style="height:${v / max * 84}px"></i><span>${['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][new Date(y, m - 1, d).getDay()]}</span></div>`; }).join('')}</div>
    <h2>Значки: ${got} из ${ACHIEVEMENTS.length}</h2><ul class="badges">${ACHIEVEMENTS.map(x => { const v = Math.min(x.of, x.val()), has = !!S.ach[x.id]; return `<li class="${has ? 'has' : ''}"><img src="img/badge-${x.id}.webp" alt="" width="110" height="110" loading="lazy"><b>${x.name}</b><span>${x.text}</span>${has ? '' : `<small>${v} из ${x.of}</small>`}</li>`; }).join('')}</ul>
    <h2>Настройки</h2><div class="settings">
      <div><h3>Транслит</h3>${choice('alphabet', [['lat', 'gamarjoba'], ['cyr', 'гамарджоба']])}</div>
      <div><h3>Что крупнее</h3>${choice('lead', [['tr', 'Транслит'], ['ge', 'Грузинские буквы']])}</div>
      <div><h3>Цель на день</h3>${choice('goal', [[15, '15'], [30, '30'], [50, '50'], [80, '80']])}</div>
      <div><h3>Голос</h3>${choice('voice', [[true, 'Включён'], [false, 'Выключен']])}</div>
      <div><h3>Звуки</h3>${choice('sound', [[true, 'Включены'], [false, 'Выключены']])}</div>
      ${deviceSettings()}
      <div><h3>Начать заново</h3><button class="ghost" data-a="reset">Стереть прогресс</button></div></div>
    <p class="small">${saved} Голос синтезированный: Natia из проекта RHVoice (Бека Гозалишвили, Ольга Яковлева, Владимер Урдулашвили), для личного некоммерческого использования.</p></div>`;
}

// ---------- Shell ----------
const VIEWS = { path: pathView, letters: lettersView, words: wordsView, awards: awardsView };
function render() {
  document.body.classList.toggle('lead-ge', S.set.lead === 'ge');
  $('nav').innerHTML = TABS.map(([id, t]) => `<a href="#${id}" ${tab === id ? 'aria-current="page"' : ''}>${ICON[id]}<span>${t}</span></a>`).join('');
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
    return openSheet(`<h2>${node.kind === 'exam' ? 'Сдать досрочно?' : 'Этот урок ещё закрыт'}</h2><p>${node.kind === 'exam' ? '' : 'Уроки открываются по порядку, сверху вниз. '}Если раздел «${UNITS[node.unit].title}» уже знаком, сдай проверку: 15 вопросов, до ${EXAM_MISTAKES} ошибок. Всё, что выше, тоже засчитается.</p><div class="row"><button class="main" data-a="jump" data-id="${exam.id}">Сдать проверку</button><button class="ghost" data-a="dismiss">Закрыть</button></div>`);
  }
  if (a === 'jump') { $('sheet').close(); return start('exam', NODES.find(n => n.id === el.dataset.id)); }
  if (a === 'tip') { const u = UNITS[+el.dataset.u]; return openSheet(`<h2>${u.title}</h2><p>${u.tip}</p><ul class="examples">${u.sentences.slice(0, 4).map(i => SENTENCES[i]).map(s => `<li>${say(s.ge)}${word(s.ge)}<span>${s.ru}</span></li>`).join('')}</ul><div class="row"><button class="main" data-a="dismiss">Понятно</button></div>`); }
  if (a === 'review') return start('review');
  if (a === 'letter-review') return start('letter-review');
  if (a === 'letters') return start('letters', LETTER_NODES[+el.dataset.i]);
  if (a === 'letter') { letterSheet(el.dataset.ge); return speak('letter:' + el.dataset.ge); }
  if (a === 'filter') { levelFilter = el.dataset.id; document.querySelectorAll('[data-a="filter"]').forEach(b => b.setAttribute('aria-pressed', b === el)); return freshRows(); }
  if (a === 'more') { rows += PAGE; $('rows').innerHTML = wordRows(); return; }
  if (a === 'level') { pathLevel = +el.dataset.id; render(); return scrollTo(0, 0); }
  if (a === 'set') { const v = el.dataset.v; S.set[el.dataset.key] = v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; S.setAt = Date.now(); save(); const y = scrollY; render(); scrollTo(0, y); return; }
  if (a === 'reset') return openSheet('<h2>Стереть весь прогресс?</h2><p>Очки, слова и значки исчезнут на всех устройствах. Вернуть их нельзя.</p><div class="row"><button class="main" data-a="dismiss">Оставить</button><button class="ghost" data-a="wipe-all">Стереть</button></div>');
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
