// Interface language. Every text sits in the code in both languages: T('Слова', 'Words'), or T(['Слова', 'Words']) for stored pairs.
const LANGS = ['ru', 'en'];
// First visit: ?lang=en in the link wins, then the browser. After that the choice lives with the player's settings.
const firstLang = () => {
  const asked = new URLSearchParams(location.search).get('lang');
  return LANGS.includes(asked) ? asked : (navigator.languages || [navigator.language]).some(l => /^ru\b/i.test(l)) ? 'ru' : 'en';
};
let LANG = firstLang();
const T = (ru, en) => Array.isArray(ru) ? T(...ru) : LANG === 'en' ? en : ru;
const mean = x => T(x.ru, x.en); // meaning of a word or sentence

const COUNTED = {
  word: ['слово', 'слова', 'слов', 'word', 'words'], day: ['день', 'дня', 'дней', 'day', 'days'], point: ['очко', 'очка', 'очков', 'point', 'points'],
  letter: ['буква', 'буквы', 'букв', 'letter', 'letters'], lesson: ['урок', 'урока', 'уроков', 'lesson', 'lessons']
};
const plural = (n, key) => { const f = COUNTED[key], a = n % 100, b = n % 10; return LANG === 'en' ? f[n === 1 ? 3 : 4] : a > 10 && a < 20 ? f[2] : b === 1 ? f[0] : b > 1 && b < 5 ? f[1] : f[2]; };
const counted = (n, key) => `${n} ${plural(n, key)}`;

function useLang(lang) {
  LANG = lang;
  document.documentElement.lang = lang;
  document.title = T('Вази: грузинский язык', 'Vazi: learn Georgian');
  document.getElementById('nav').setAttribute('aria-label', T('Разделы', 'Sections'));
  document.getElementById('side').setAttribute('aria-label', T('Сегодня', 'Today'));
  document.querySelector('link[rel=manifest]')?.setAttribute('href', T('manifest.json', 'manifest.en.json'));
  document.querySelector('meta[name=apple-mobile-web-app-title]')?.setAttribute('content', T('Вази', 'Vazi'));
}
