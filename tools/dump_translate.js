// Prints the whole course for proofreading: Georgian (in Latin letters) = Russian = English. Usage: dump_translate.js [first unit index] [last]
const fs = require('fs'), path = require('path'), vm = require('vm'), js = f => fs.readFileSync(path.join(__dirname, '../site/js', f), 'utf8');
const c = vm.createContext({ console }); vm.runInContext(js('course.js') + js('english.js') + js('content.js') + `
;globalThis.out = UNITS.map(u => [ '@' + [u.id, ...u.title, ...u.place].join(' | '), ...u.tip,
  ...u.nodes.filter(n => n.kind !== 'exam').map(n => '- ' + n.title.join(' = ') + ': ' + n.words.map(w => [latin(w), WORDS[w].ru, WORDS[w].en].join('=') + (WORDS[w].note[0] ? ' # ' + WORDS[w].note.join(' = ') : '')).join('; ')),
  ...u.sentences.map(i => SENTENCES[i]).map(s => '> ' + [latin(s.ge), s.ru, s.en, ...s.gloss.map(g => [latin(g[0]), g[1], g[2]].join('='))].join(' | '))].join('\\n'));`, c);
const [a = 0, b = c.out.length] = process.argv.slice(2).map(Number); console.log(c.out.slice(a, b).join('\n'));
