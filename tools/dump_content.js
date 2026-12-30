// Prints the course as JSON for the asset scripts, and checks the material.
const fs = require('fs'), vm = require('vm');
const read = f => fs.readFileSync(__dirname + '/../site/js/' + f, 'utf8');
const src = read('course.js') + read('content.js') + '\n;globalThis.out={WORDS,SENTENCES,NODES,LETTERS,UNITS,latin,cyrillic};';
const box = { console }; vm.createContext(box); vm.runInContext(src, box);
const { WORDS, SENTENCES, NODES, LETTERS, UNITS, latin } = box.out;
const words = Object.values(WORDS), problems = [];
for (const t of [...words, ...SENTENCES]) if (/[^ა-ჰ ,.?!]/.test(t.ge)) problems.push('bad characters: ' + t.ge);
const raw = UNITS.flatMap(u => u.lessons.flatMap(l => l[1].map(w => w[0])));
raw.forEach((w, i) => { if (raw.indexOf(w) !== i) problems.push('duplicate: ' + w); });
const byRu = {}; for (const w of words) { if (byRu[w.ru]) problems.push('same meaning: ' + w.ru); byRu[w.ru] = 1; }
const glossed = s => s.gloss.split('·').map(x => x.split(':')[0].trim());
for (const s of SENTENCES) for (const t of s.ge.split(/[^ა-ჰ]+/).filter(Boolean)) {
  const ok = words.some(w => w.unit <= s.unit && w.ge.split(' ').some(p => p === t || p + 'ა' === t)) || glossed(s).includes(t)
    || SENTENCES.some(x => x.i < s.i && glossed(x).includes(t));
  if (!ok) problems.push(`unseen form "${t}" (${latin(t)}) in: ${s.ge}`);
}
const same = new Set(); for (const l of [...new Set(UNITS.map(u => u.level))]) UNITS.filter(u => u.level === l).reduce((seen, u) => { if (seen.has(u.img)) same.add(`level ${l + 1} repeats ${u.img}: ${u.id}`); return seen.add(u.img); }, new Set());
problems.push(...same);
if (process.argv[2] === "check") { console.log(words.length, 'words', SENTENCES.length, 'sentences', NODES.length, 'nodes'); console.log(problems.join('\n')); NODES.filter(n=>n.kind==='lesson').forEach(n=>console.log(n.id,n.title,n.sentences.map(i=>SENTENCES[i].ge).join(' | '))); }
else console.log(JSON.stringify({ words: words.map(w => w.ge), sentences: SENTENCES.map(s => s.ge), letters: LETTERS.map(l => l.ge), units: UNITS.map(u => ({ words: u.words, sentences: u.sentences.map(i => SENTENCES[i].ge) })) }));
