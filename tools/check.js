// Plays every lesson, exam and letter lesson in a real browser and reports errors. Usage: check.js URL SHOTS_DIR [shots|play] [PART OF]   (play splits the path into OF parts)
const { chromium } = require('playwright');
const [url, dir, what, part = 0, of = 1] = process.argv.slice(2);
const solve = `(() => { const e = L.q[L.i], click = s => play.querySelector(s).click();
  if (L.kind === 'match') { const k = L.groups.findIndex(g => g.gone.length < g.ids.length); if (k < 0) return endMatch(); const g = L.groups[k], id = g.ids.find(x => !g.gone.includes(x)), other = g.ids.find(x => x !== id && !g.gone.includes(x)); if (other && Math.random() < .1) { click('#group-' + k + ' [data-side="l"][data-id="' + id + '"]'); click('#group-' + k + ' [data-side="r"][data-id="' + other + '"]'); } click('#group-' + k + ' [data-side="l"][data-id="' + id + '"]'); return click('#group-' + k + ' [data-side="r"][data-id="' + id + '"]'); }
  if (L.phase === 'done' || /intro$/.test(e.t)) return onAction('next', play);
  const wrong = window.missRate && Math.random() < window.missRate;
  if (wrong && (e.opts || e.t === 'spot')) return onAction('skip', play);
  if (e.t === 'pick' || e.t === 'read') return click('.opts [data-i="' + e.opts.indexOf(e.id) + '"]');
  if (e.t === 'letter') return click('.opts [data-i="' + e.opts.indexOf(e.ge) + '"]');
  if (e.t === 'gap') return click('.opts [data-i="' + e.opts.indexOf(geTokens(SENTENCES[e.s])[e.at]) + '"]');
  if (e.t === 'spot') return click('.spot [data-i="' + [...e.id].indexOf(e.ge) + '"]');
  if (e.t === 'pairs' || e.t === 'lpairs') { for (const id of e.ids) { click('[data-side="l"][data-id="' + id + '"]'); click('[data-side="r"][data-id="' + id + '"]'); } return; }
  const want = e.t === 'spell' ? [...e.id] : tokens(SENTENCES[e.s], e.dir), used = [];
  for (const w of want) { const i = e.tiles.findIndex((t, k) => t === w && !used.includes(k)); used.push(i); click('[data-a="tile"][data-i="' + i + '"]'); }
  click('[data-a="check"]'); })()`;
(async () => {
  const b = await chromium.launch(), errors = [];
  const open = async o => { const c = await b.newContext({ locale: process.env.UI === 'en' ? 'en-US' : 'ru-RU', ...o }), p = await c.newPage(); p.on('pageerror', e => errors.push(e.stack)); p.on('console', m => m.type() === 'error' && errors.push(m.text() + ' ' + (m.location().url || ''))); await p.goto(url); await p.waitForFunction('typeof voiceIndex !== "undefined" && voiceIndex'); return p; };
  if (what === 'play') {
    const p = await open({ viewport: { width: 390, height: 800 } });
    const r = await p.evaluate(`(() => { window.missRate = .12; const log = {}, wide = [];
      const run = (kind, node) => { kind === 'match' ? startMatch() : start(kind, node); let n = 0; while (L && n++ < (kind === 'match' ? 2500 : 400)) { const e = L.q[L.i] || { t: 'match' }; if (!/intro$/.test(e.t)) log[e.t + (e.mode ? ':' + e.mode : '')] = (log[e.t + (e.mode ? ':' + e.mode : '')] || 0) + 1;
          if (play.scrollWidth > innerWidth) wide.push(e.t + ' ' + (e.id || e.s || e.ge));
          if (e.opts && (e.opts.length < 4 || new Set(e.opts).size !== e.opts.length)) wide.push('options ' + JSON.stringify(e)); ${solve} }
        if (L) wide.push('stuck ' + kind + ' ' + (node && node.id)); if (!play.querySelector('.results')) wide.push('no results'); closePlayer(); };
      const until = (kind, node) => { for (let k = 0; k < 12 && !S.done[node.id]; k++) { window.missRate = kind === 'exam' ? .05 : .12; run(kind, node); } if (!S.done[node.id]) wide.push('never passed ' + node.id); };
      const a = Math.floor(NODES.length * ${part} / ${of}), b = Math.floor(NODES.length * (${+part + 1}) / ${of}); if (a) { S.items['გამარჯობა'] = { b: 1, n: 1, t: 1 }; NODES.slice(0, a).forEach(n => { S.done[n.id] = 1; }); }
      for (const n of NODES.slice(a, b)) until(n.kind, n); if (!a) for (const n of LETTER_NODES) until('letters', n);
      run('review'); const met = known('word').length; S.set.voice = false; run('match'); S.set.voice = true; /* muted: no person taps thousands of words a second. One step per word and one to finish */ log.match === met + 1 || wide.push('match ' + log.match + ' of ' + met); if (known('letter').length >= 5) run('letter-review'); run('lesson', NODES[5]); run('letters', LETTER_NODES[2]);
      return { log, wide: [...new Set(wide)], xp: totalXp(), level: level(), words: known('word').length, letters: known('letter').length, medals: Object.keys(S.ach), saved: !!localStorage.getItem(KEY) }; })()`);
    console.log(JSON.stringify(r, null, 1));
    const q = await p.evaluate(`speak(NODES[Math.floor(NODES.length * (${part} + .5) / ${of})].words[0]).then(() => !!playing && playing.buffer.duration)`); console.log('sprite seconds', q);
  } else {
    const jobs = [['m', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }], ['d', { viewport: { width: 1280, height: 850 } }]];
    await Promise.all(jobs.map(async ([k, o]) => { const p = await open(o), shot = n => p.waitForTimeout(500).then(() => p.screenshot({ path: `${dir}/${k}-${n}.png` }));
      await p.waitForTimeout(700); await shot('start');
      await p.evaluate(`NODES.slice(0, 9).forEach((n, i) => { S.done[n.id] = 1; n.words.forEach((w, j) => mark(w, true)); }); ['ა','ე','ი','ო','უ','ბ'].forEach(l => mark('L:' + l, true)); S.days[dayKey()] = { xp: 21, perfect: 2 }; S.days[shiftDay(dayKey(), -1)] = { xp: 44 }; S.best.streak = 2; save(); ['first','grape','bird','letter-a','church'].forEach(a => S.ach[a] = 1); render(); toCurrent()`); await p.waitForTimeout(600); await shot('path');
      if (k === 'm') for (let n = 0; n < 8; n++) { await p.evaluate(`pathLevel = ${n}; render(); scrollTo(0, 0)`); await shot('level' + (n + 1)); } else { await p.evaluate('pathLevel = 3; render(); scrollTo(0, 0)'); await shot('level4'); await p.evaluate('scrollTo(0, 1300)'); await shot('level4b'); }
      await p.evaluate('pathLevel = null');
      for (const t of ['letters', 'words', 'awards']) { await p.evaluate(`location.hash = '${t}'`); await shot(t); } if (k === 'm') { await p.evaluate(`document.querySelector('.badges').scrollIntoView()`); await shot('badges'); await p.reload(); await p.waitForTimeout(500); console.log('after reload', await p.evaluate('totalXp() + " xp, " + known("word").length + " words, tab " + tab')); }
      await p.evaluate(`letterSheet('ყ')`); await shot('sheet'); await p.evaluate(`$('sheet').close()`);
      const task = async (n, e) => { await p.evaluate(`L = { kind: 'lesson', node: 'u3-l1', title: '', q: [${e}], i: 0, total: 14, solved: 5, right: 0, miss: 0, combo: 4, top: 4, phase: 'ask', ui: {} }; openPlayer()`); await shot(n); };
      await task('t-intro', `{ t: 'intro', id: 'გამარჯობა' }`); await task('t-find', `pick('წყალი', 'find', 3)`); await task('t-build', `build(24, 'ge')`); await task('t-spell', `spell('ყველი')`); await task('t-lintro', `{ t: 'lintro', ge: 'წ' }`); await task('t-pairs', `pairs(NODES[8].words)`);
      await p.evaluate(`L.phase='ask'; L.q=[pick('დედა','mean',2)]; renderTask(true); answer(true)`); await shot('t-ok');
      await p.evaluate(`const w = book({ xp: 23, fields: { lessons: 1 } }); results({ ok: true, xp: 23, lines: [['Урок пройден', 15], ['Ни одной ошибки', 5], ['12 верных подряд', 3]], won: { medals: ACHIEVEMENTS.slice(1, 2), level: 2 }, was: 21, title: 'Без единой ошибки!' })`); await p.waitForTimeout(900); await shot('results');
      const over = await p.evaluate(`(() => { closePlayer(); return ['path','letters','words','awards'].map(t => { tab = t; render(); return t + ':' + (document.documentElement.scrollWidth - innerWidth); }); })()`); console.log(k, over.join(' '));
    }));
  }
  console.log('errors:', [...new Set(errors)].slice(0, 8)); await b.close();
})();
