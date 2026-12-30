// Georgian speech from pre-rendered sprites, plus small synthesised effects.
let ctx = null, voiceIndex = null, playing = null;
const sprites = {}; // number -> Promise<AudioBuffer>
let onVoice = () => {};
function audio() {
  if (!ctx) { ctx = new AudioContext(); try { navigator.audioSession.type = 'playback'; } catch { /* only Safari: speak even with the silent switch on */ } }
  if (ctx.state !== 'running') ctx.resume().catch(() => {}); // iPhones also use "interrupted" after a call
  return ctx;
}
// Phones allow sound only from a touch, and only if the context wakes inside it.
document.addEventListener('click', () => { if (S.set.voice || S.set.sound) try { audio(); } catch { /* no audio here */ } }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) try { playing?.stop(); } catch { /* already ended */ } });

fetch('audio/ka.json').then(r => r.ok ? r.json() : null).then(v => { voiceIndex = v; onVoice(); }).catch(() => {});

const hasClip = key => !!voiceIndex?.[key];
const canSpeak = () => S.set.voice && !!voiceIndex && 'AudioContext' in window;
const KEEP = 5; // decoded sprites are large, so only the latest few stay in memory
const recent = [];
function loadSprite(n) {
  recent.splice(0, recent.length, ...recent.filter(x => x !== n), n);
  while (recent.length > KEEP) delete sprites[recent.shift()];
  return sprites[n] ||= fetch(`audio/ka-${n}.mp3`).then(r => { if (!r.ok) throw new Error('voice'); return r.arrayBuffer(); }).then(b => audio().decodeAudioData(b)).catch(e => { delete sprites[n]; throw e; });
}
const warmUp = keys => { if (canSpeak()) for (const n of new Set(keys.map(k => voiceIndex[k]?.[0]))) if (n !== undefined) loadSprite(n).catch(() => {}); };

let wanted = 0; // only the latest request may start
async function speak(key, slow = false) {
  if (!canSpeak() || !hasClip(key)) return;
  const turn = ++wanted, [n, at, len] = voiceIndex[key];
  try {
    const buffer = await loadSprite(n);
    if (turn !== wanted) return;
    try { playing?.stop(); } catch { /* already ended */ }
    const c = audio(), src = c.createBufferSource(), g = c.createGain();
    src.buffer = buffer; src.playbackRate.value = slow ? .72 : 1; g.gain.value = 1.1;
    src.connect(g).connect(c.destination); src.start(0, Math.max(0, at - .02), len + .1); playing = src;
  } catch { /* offline or blocked: the text stays on screen */ }
}
function tone(notes, type = 'triangle', gain = .1) {
  if (!S.set.sound) return;
  try {
    const c = audio();
    notes.forEach(([freq, at, len]) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + len);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + .02);
    });
  } catch { /* no audio output */ }
}
const sfx = {
  ok: combo => { const f = 392 * 2 ** (Math.min(combo, 9) / 12); tone([[f, 0, .16], [f * 1.5, .08, .26]], 'triangle', .07); },
  bad: () => tone([[196, 0, .2], [147, .11, .3]], 'sine', .12),
  tap: () => tone([[560, 0, .05]], 'sine', .04),
  // Three voices closing on a fifth, as Georgian table songs do.
  win: () => tone([[262, 0, .9], [349, .16, .8], [392, .32, .7], [294, .7, 1.1], [440, .7, 1.1], [587, .86, 1]], 'triangle', .08)
};
