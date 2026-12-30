// Draws the link-preview picture from the game's own paintings. Usage: share.js URL OUT.jpg
const { chromium } = require('playwright');
(async () => {
  const [url, out] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto(url); await p.waitForTimeout(600);
  await p.evaluate(() => { document.body.innerHTML = `<div style="position:fixed;inset:0;background:#7a2236;display:flex;overflow:hidden"><div style="flex:1;padding:74px 0 0 70px"><div style="font:800 118px/1 var(--head);color:var(--ochre)">Вази</div><div class="ge" lang="ka" style="font-size:52px;color:#e6cdbf;margin:6px 0 40px">ვაზი</div><div style="font:800 46px/1.18 var(--head)">Грузинский язык<br>с нуля</div><div style="font-size:31px;color:#f0dccb;margin-top:26px;line-height:1.35">Больше 2000 слов с транслитом<br>и озвучкой. Бесплатно.</div></div><div style="width:540px;position:relative"><img src="img/clocktower.webp" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%;-webkit-mask:linear-gradient(90deg,transparent,#000 90px)"></div></div>`; });
  await p.waitForTimeout(700); await p.screenshot({ path: out, type: 'jpeg', quality: 84 }); await b.close();
})();
