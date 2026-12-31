// Real taps on a phone: a whole lesson, the Back button, offline play, installing data, and moving progress. Usage: touch.js URL
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path');
const url = process.argv[2]; let bad = 0;
const ok = (name, v, more = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', name, more); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ locale: process.env.UI === 'en' ? 'en-US' : 'ru-RU', viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true, acceptDownloads: true }), p = await c.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto('about:blank'); await p.goto(url); await p.waitForFunction('typeof voiceIndex !== "undefined" && voiceIndex'); await p.evaluate('navigator.serviceWorker.ready.then(() => 1)');
  const wait = ms => p.waitForTimeout(ms), state = () => p.evaluate(`({ playing: !document.getElementById('play').hidden, sheet: $('sheet').open, text: $('sheet').textContent.slice(0, 20), tab })`);
  // The Back button
  await p.tap('.node.now'); await wait(300); ok('tap opens a lesson', (await state()).playing);
  await p.goBack(); await wait(300); let s = await state(); ok('Back asks before leaving a lesson', s.playing && s.sheet && /Выйти|Leave/.test(s.text), JSON.stringify(s));
  await p.goBack(); await wait(300); s = await state(); ok('Back again closes the question', s.playing && !s.sheet, JSON.stringify(s));
  await p.tap('[data-a=quit]'); await wait(300); await p.tap('[data-a=leave]'); await wait(300); ok('leaving works', !(await state()).playing);
  await p.tap('.tipbtn'); await wait(300); await p.goBack(); await wait(300); s = await state(); ok('Back closes a sheet and stays in the game', !s.sheet && p.url().startsWith(url), p.url());
  await p.tap('#nav a[href="#letters"]'); await wait(300); ok('tabs work after that', (await state()).tab === 'letters'); await p.goBack(); await wait(400); ok('Back returns to the path', (await state()).tab === 'path');
  // A whole lesson by finger; every target must be reachable without help
  await p.tap('.node.now'); await wait(300); let steps = 0, covered = 0;
  const tap = async sel => { const el = await p.waitForSelector(sel, { timeout: 3000 }); await el.scrollIntoViewIfNeeded(); await el.tap({ timeout: 3000 }).catch(() => { covered++; }); };
  while (await p.evaluate('!!L') && steps++ < 80) {
    const e = await p.evaluate(`(() => { const e = L.q[L.i]; return { t: e.t, done: L.phase === 'done', i: e.opts ? e.opts.indexOf(e.t === 'gap' ? geTokens(SENTENCES[e.s])[e.at] : e.id) : -1, ids: e.ids, want: e.t === 'spell' ? [...e.id] : e.t === 'build' ? tokens(SENTENCES[e.s], e.dir) : null, tiles: e.tiles }; })()`);
    if (e.done || /intro$/.test(e.t)) await tap('footer [data-a=next]');
    else if (e.ids) for (const id of e.ids) { await tap(`[data-side=l][data-id="${id}"]`); await tap(`[data-side=r][data-id="${id}"]`); }
    else if (e.want) { const used = []; for (const w of e.want) { const i = e.tiles.findIndex((t, k) => t === w && !used.includes(k)); used.push(i); await tap(`[data-a=tile][data-i="${i}"]`); } await tap('[data-a=check]'); }
    else await tap(`.opts [data-i="${e.i}"]`);
    await wait(30);
  }
  ok('a lesson played by finger', await p.evaluate('S.done["u1-l1"] >= 1'), `${steps} steps, ${covered} covered targets`); ok('nothing covered a target', !covered);
  ok('sound runs after a touch', await p.evaluate('ctx && ctx.state') === 'running'); ok('no focus ring after taps', !(await p.evaluate(`play.querySelector('.main').matches(':focus-visible')`)));
  await p.goBack(); await wait(400); ok('Back leaves the results', !(await state()).playing);
  // Matching every known word
  await p.tap('#nav a[href="#words"]'); await wait(300); await p.tap('[data-a=match]'); await wait(300); const all = await p.evaluate('L.groups.map(g => g.ids)'), before = await p.evaluate('totalXp()');
  ok('matching holds every known word', await p.evaluate(`L.total === known('word').length`) && all.flat().length === await p.evaluate('L.total'), all.map(g => g.length).join(' + '));
  await tap(`#group-0 [data-side=l][data-id="${all[0][0]}"]`); await tap(`#group-0 [data-side=r][data-id="${all[0][1]}"]`); await wait(500); ok('a wrong pair stays open', await p.evaluate('L.solved === 0 && L.miss === 1') && !(await p.$('.match .on')));
  for (const id of all[0]) { await tap(`#group-0 [data-side=l][data-id="${id}"]`); await tap(`#group-0 [data-side=r][data-id="${id}"]`); }
  ok('a finished group brings points', await p.evaluate('totalXp()') === before + 3); ok('nothing covered a pair', !covered);
  if (await p.evaluate(`L?.kind === 'match'`)) await p.goBack(); await wait(1100); ok('Back shows the results', !!(await p.$('.results'))); await p.goBack(); await wait(400); s = await state(); ok('Back returns to the words', !s.playing && s.tab === 'words');
  // Moving progress
  await p.tap('#nav a[href="#awards"]'); await wait(300); const xp = await p.evaluate('totalXp()');
  const [d] = await Promise.all([p.waitForEvent('download'), p.tap('[data-a=export]')]), save = path.join(os.tmpdir(), 'vazi-save.json'); await d.saveAs(save);
  await p.evaluate('S = emptyState(); save(); render()'); const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.tap('[data-a=import]')]); await fc.setFiles(save); await wait(400);
  ok('progress moves through a file', xp > 0 && await p.evaluate('totalXp()') === xp, `${xp} xp`); await p.tap('#sheet .main');
  // Offline
  await p.reload(); await wait(600); await p.evaluate(`location.hash = 'awards'`); await wait(300); await p.tap('[data-a=offline]'); await p.waitForFunction(`offline !== 'loading'`, null, { timeout: 60000 }); ok('everything downloads', await p.evaluate('offline') === 'ready');
  await c.setOffline(true); await p.goto(url + '#path'); await p.reload(); await wait(900);
  ok('opens offline', await p.evaluate('NODES.length') === 424); ok('voice works offline', await p.evaluate(`speak(NODES[400].words[0]).then(() => playing.buffer.duration > 1)`));
  ok('pictures work offline', await p.evaluate(`Promise.all(UNITS.map(u => fetch('img/' + u.img + '.webp').then(r => r.ok))).then(a => a.every(Boolean))`)); ok('fonts work offline', await p.evaluate(`document.fonts.load('700 20px "Noto Serif Georgian"', 'ა').then(f => f.length > 0)`));
  ok('no page errors', !errors.length, errors.slice(0, 3).join(' | ')); await b.close(); process.exit(bad ? 1 : 0);
})();
