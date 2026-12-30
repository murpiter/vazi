// Phone matters: the Back button, installing to the home screen, offline use, vibration, and moving progress between devices.
const hosted = !!window.claude || /claude/.test(location.hostname); // inside a Claude artifact the host keeps progress, and there is nothing to install
const buzz = pattern => { if (S.set.sound) try { navigator.vibrate?.(pattern); } catch { /* not allowed here */ } };

// ---------- Back button ----------
// A lesson or sheet adds one history entry, so Back closes it instead of leaving the game.
let onGuard = false;
function hold() {
  try { if (!history.state?.vazi) history.pushState({ vazi: 1 }, ''); onGuard = true; } catch { /* history is locked: Back works as usual */ }
}
addEventListener('popstate', () => {
  const left = onGuard, sheet = document.getElementById('sheet');
  onGuard = !!history.state?.vazi;
  if (!left || onGuard) return;
  if (sheet.open) { sheet.close(); if (!play.hidden) hold(); return; }
  if (L) { hold(); return onAction('quit', play); }
  if (!play.hidden) return closePlayer();
  history.back(); // nothing was open, so this press was meant for the page before
});
document.addEventListener('click', ev => { if (ev.target.closest('#nav a')) onGuard = false; }, true);

// ---------- Installing and offline ----------
let installPrompt = null, offline = 'idle'; // idle | loading | ready | error
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isApple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); installPrompt = ev; if (!L && tab === 'awards') render(); });
addEventListener('appinstalled', () => { installPrompt = null; if (!L) render(); });
if (!hosted && 'serviceWorker' in navigator && isSecureContext) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

const installHow = () => installPrompt ? `<button class="ghost" data-a="install">${T('Установить', 'Install')}</button>`
  : isApple ? `<p>${T('В Safari нажми «Поделиться», затем «На экран „Домой“». Так игра откроется как приложение, а прогресс не сотрётся.', 'In Safari tap Share, then “Add to Home Screen”. The game will open like an app, and your progress will be safe.')}</p>`
    : `<p>${T('В меню браузера выбери «Установить приложение» или «Добавить на главный экран».', 'In the browser menu choose “Install app” or “Add to Home screen”.')}</p>`;
function deviceSettings() {
  if (hosted) return '';
  const load = { idle: `<button class="ghost" data-a="offline">${T('Скачать всё, 21 МБ', 'Download all, 21 MB')}</button>`, loading: `<p id="offline-state">${T('Скачиваю…', 'Downloading…')}</p>`, ready: `<p>${T('Всё скачано, можно играть без интернета.', 'Everything is downloaded, you can play offline.')}</p>`, error: `<p>${T('Скачалось не всё. Проверь интернет и попробуй ещё раз.', 'Some files did not download. Check your connection and try again.')}</p><button class="ghost" data-a="offline">${T('Попробовать ещё раз', 'Try again')}</button>` }[offline];
  return `${installed() ? '' : `<div class="install"><h3>${T('На экран телефона', 'On your home screen')}</h3>${installHow()}</div>`}
    ${'caches' in window ? `<div class="install"><h3>${T('Без интернета', 'Offline')}</h3>${load}</div>` : ''}
    <div class="install"><h3>${T('Перенести прогресс', 'Move your progress')}</h3><p>${T('Сохрани файл на одном устройстве и открой его здесь же на другом.', 'Save a file on one device and open it here on the other.')}</p><button class="ghost" data-a="export">${T('Сохранить файл', 'Save a file')}</button><button class="ghost" data-a="import">${T('Открыть файл', 'Open a file')}</button></div>`;
}
async function saveOffline() {
  offline = 'loading'; render();
  try {
    const files = await (await fetch('files.json')).json(), cache = await caches.open('vazi-media');
    let left = files.length;
    const worker = async () => { for (let f; (f = files.pop());) { if (!await cache.match(f)) { const r = await fetch(f); if (!r.ok) throw new Error(f); await cache.put(f, r); } left--; const el = $('offline-state'); if (el) el.textContent = `${T('Осталось файлов', 'Files left')}: ${left}`; } };
    await Promise.all([worker(), worker(), worker(), worker()]);
    offline = 'ready';
  } catch { offline = 'error'; }
  if (!L && tab === 'awards') { const y = scrollY; render(); scrollTo(0, y); }
}

// ---------- Moving progress ----------
async function exportProgress() {
  const file = new File([JSON.stringify(S)], `vazi-${dayKey()}.json`, { type: 'application/json' });
  if (isApple && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function importProgress() {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  input.onchange = async () => {
    const note = (h, t) => openSheet(`<h2>${h}</h2><p>${t}</p><div class="row"><button class="main" data-a="dismiss">${T('Понятно', 'Got it')}</button></div>`);
    try {
      const raw = JSON.parse(await input.files[0].text());
      if (!raw?.items || !raw?.done) throw new Error('not a save');
      S = merge(S, clean(raw)); save(); render(); note(T('Прогресс добавлен', 'Progress added'), `${T('Знакомых слов теперь', 'Words you know now')}: ${known('word').length}.`);
    } catch { note(T('Не получилось', 'That did not work'), T('Это не похоже на файл с прогрессом «Вази».', 'This does not look like a Vazi progress file.')); }
  };
  input.click();
}
function deviceAction(a) {
  if (a === 'install') { installPrompt?.prompt(); installPrompt = null; return true; }
  if (a === 'offline') { saveOffline(); return true; }
  if (a === 'export') { exportProgress(); return true; }
  if (a === 'import') { importProgress(); return true; }
  return false;
}
