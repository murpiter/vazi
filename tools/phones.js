// Opens every screen and task type on several phone sizes, reports layout faults and makes one contact sheet per phone.
// Usage: phones.js URL OUT_DIR [device ...]
const { chromium } = require('playwright');
const [url, dir, ...only] = process.argv.slice(2);
const PHONES = { tiny: [320, 568], small: [360, 640], iphone: [390, 664], big: [430, 800], side: [780, 340] };
const SCREENS = [
  ['start', `S = emptyState(); location.hash = ''; render(); scrollTo(0, 0)`],
  ['path', `NODES.slice(0, 9).forEach(n => { S.done[n.id] = 1; n.words.forEach(w => mark(w, true)); }); ['ა','ე','ი','ო','უ','ბ'].forEach(l => mark('L:' + l, true)); S.days[dayKey()] = { xp: 1264, perfect: 2 }; S.best.streak = 12; render(); toCurrent()`],
  ['letters', `location.hash = 'letters'`], ['words', `location.hash = 'words'`], ['awards', `location.hash = 'awards'`],
  ['settings', `document.querySelector('.settings').scrollIntoView()`],
  ['tip', `tab = 'path'; render(); onAction('tip', { dataset: { u: 5 } })`], ['letter', `$('sheet').close(); letterSheet('ყ')`],
  ...Object.entries({
    intro: `{ t: 'intro', id: 'გამარჯობა' }`, mean: `{ t: 'pick', mode: 'mean', id: 'ეროვნება', opts: ['ეროვნება', 'ესპანელი', 'თურქული', 'სტუმართმოყვარეობა'].filter(w => WORDS[w]).concat(Object.keys(WORDS).slice(300, 304)).slice(0, 4) }`,
    listen: `{ t: 'pick', mode: 'listen', id: 'წყალი', opts: ['წყალი', 'ყველი', 'მადლობა', 'გამარჯობა'] }`, build: `build(LONG, 'ge')`, buildru: `build(LONG, 'ru')`, spell: `spell(LONGWORD)`,
    pairs: `pairs(NODES.find(n => n.id === 'w41-l1').words)`, gap: `{ t: 'gap', s: LONG, at: 0, opts: [geTokens(SENTENCES[LONG])[0], 'წყალი', 'ყველი', 'მადლობა'] }`, lintro: `{ t: 'lintro', ge: 'წ' }`, spot: `{ t: 'spot', id: LONGWORD, ge: LONGWORD[1] }`
  }).map(([n, e]) => ['t-' + n, `window.LONG = SENTENCES.map((s, i) => [geTokens(s).length * 100 + s.ge.length, i]).sort((a, b) => b[0] - a[0])[0][1]; window.LONGWORD = Object.keys(WORDS).filter(w => /^[ა-ჰ]+$/.test(w)).sort((a, b) => b.length - a.length)[0]; if ($('sheet').open) $('sheet').close(); L = { kind: 'exam', node: 'u3-x', title: '', q: [${e}], i: 0, total: 14, solved: 5, right: 0, miss: 1, combo: 4, top: 4, phase: 'ask', ui: {} }; openPlayer()`]),
  ['t-verdict', `answer(false)`], ['t-right', `L.phase = 'ask'; answer(true)`],
  ['match', `closePlayer(); startMatch(); matchPick(play.querySelector('[data-side=l]'))`],
  ['results', `results({ ok: true, xp: 23, lines: [['Урок пройден', 15], ['Ни одной ошибки', 5], ['12 верных подряд', 3]], won: { medals: ACHIEVEMENTS.slice(1, 2), level: 2 }, was: 21, title: 'Без единой ошибки!' })`]
];
const FAULTS = `(() => { const out = [], W = innerWidth, root = $('sheet').open ? $('sheet') : play.hidden ? $('app') : play;
  const wide = root === play ? play.scrollWidth - play.clientWidth : document.documentElement.scrollWidth - W; if (wide > 0) out.push('wide ' + wide);
  for (const b of root.querySelectorAll('button, a, input')) { const r = b.getBoundingClientRect(); if (!r.width) continue; if (Math.min(r.width, r.height) < 43.5) out.push('small ' + (b.dataset.a || b.id || b.className) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); if (r.left < -1 || r.right > W + 1) out.push('off ' + (b.dataset.a || b.id)); }
  for (const e of root.querySelectorAll('.label, .plate, h1, h2, h3, .brand, .combo, .opts button, .tiles button, .pairs button')) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && !(e.matches('.brand,.combo') && getComputedStyle(e).display === 'inline')) out.push('clipped ' + e.className + ' ' + e.textContent.trim().slice(0, 24));
  if (root === play) { const over = play.scrollHeight - play.clientHeight; if (over > 0) out.push('scrolls ' + over); }
  return [...new Set(out)]; })()`;
(async () => {
  const b = await chromium.launch();
  await Promise.all(Object.entries(PHONES).filter(([n]) => !only.length || only.includes(n)).map(async ([name, [width, height]]) => {
    const c = await b.newContext({ locale: process.env.UI === 'en' ? 'en-US' : 'ru-RU', viewport: { width, height }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' }), p = await c.newPage(), shots = [];
    p.on('pageerror', e => console.log(name, 'ERROR', e.message));
    await p.goto(url); await p.waitForFunction('typeof voiceIndex !== "undefined" && voiceIndex');
    for (const [s, code] of SCREENS) { await p.evaluate(`(() => { ${code} })()`); await p.waitForTimeout(350); const f = await p.evaluate(FAULTS); if (f.length) console.log(name.padEnd(7), s.padEnd(10), f.slice(0, 5).join(' | ')); shots.push([s, (await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')]); }
    const w = width > height ? 390 : 240, per = width > height ? 4 : 7, sheet = await b.newPage({ viewport: { width: per * (w + 8), height: 400 } });
    await sheet.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;gap:8px;background:#888;font:12px sans-serif">${shots.map(([s, d]) => `<div style="width:${w}px">${s}<br><img width="${w}" src="data:image/jpeg;base64,${d}"></div>`).join('')}`);
    await sheet.screenshot({ path: `${dir}/phone-${name}.png`, fullPage: true });
  }));
  await b.close();
})();
