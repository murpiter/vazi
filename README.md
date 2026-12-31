# Vazi (ვაზი, "grapevine")

A free game for learning Georgian from zero, made for the people who come to live in Georgia. In Russian and English. Short lessons hang like painted suns on a branch that runs down through Georgian landscapes and puppet-theatre scenes.

**[Играть на русском](https://murpiter.github.io/vazi/)** · **[Play in English](https://murpiter.github.io/vazi/?lang=en)**

![Vazi: a clock tower with an angel above an old town](site/img/share.jpg)

- 2096 words and 404 sentences in 8 levels, from everyday words to rare ones
- A transliteration (Latin or Cyrillic) next to every Georgian word, always computed from the spelling
- A separate alphabet tab: 33 letters with tracing, sounds and example words
- Points, day streaks, 26 badges and spaced review
- Works on phones, installs to the home screen and plays offline
- No accounts, ads or tracking: progress stays in the browser and moves between devices as a file

The language follows the browser on the first visit and switches with one tap in the top bar. A link ending in `?lang=en` opens in English. Progress is the same in both languages.

## Run it

The site is plain HTML, CSS and JavaScript with no build dependencies.

```bash
npm start
```

Then open http://localhost:8123. Any static host can serve the `site/` folder as it is.

After changing anything in `site/`, `tools/course/` or `tools/english/`, refresh the generated files (`course.js`, `english.js`, `files.json`, `sw.js`):

```bash
npm run build
```

Set `SITE_URL` to the public address to write the link-preview tags.

## Publishing

Every push to `main` checks the course and publishes `site/` to https://murpiter.github.io/vazi/ (`.github/workflows/pages.yml`). It needs one switch in the repository: Settings > Pages > Source: GitHub Actions.

## Layout

| Path | What it holds |
| --- | --- |
| `site/js/content.js` | Letters, transliteration rules, units `u1`-`u12`, the order of levels |
| `tools/course/*.txt` | Source text of units `w01`-`w62`, compiled into `site/js/course.js` |
| `tools/english/*.txt` | The English side of every unit, compiled into `site/js/english.js` |
| `site/js/i18n.js` | Interface language: `T('Слова', 'Words')` holds both texts in place |
| `site/js/lesson.js` | Task types and the lesson player |
| `site/js/match.js` | Matching pairs: all the words met so far, in groups |
| `site/js/store.js` | Progress, streaks, badges, merging of two saves |
| `site/js/device.js` | Back button, installing, offline download, moving progress |
| `site/js/audio.js` | Voice sprites and sound effects |
| `site/js/app.js` | Screens and navigation |
| `tools/oil.py`, `scenes*.py`, `puppets.py`, `signs.py`, `sprites.py`, `icon.py` | The painter: every picture is drawn by this code |
| `tools/make_audio.py` | Renders the voice sprites |

## Adding or correcting words

Edit `tools/course/*.txt`:

```
@w01 | Unit title | Place name | picture | Tip shown before the unit
- Lesson title: ქართული=перевод # optional note; ...
> ქართული წინადადება. | Перевод. | word: gloss · word: gloss
```

`tools/english/*.txt` holds the same units line by line, in the same order, without the Georgian:

```
@w01 | Unit title | Place name | Tip
- Lesson title: meaning # optional note; ...
> Translation | gloss · gloss
```

`npm run check:content` reports any line where the two languages differ in length, and `node tools/dump_translate.js` prints all three side by side for proofreading.

Use commas, not semicolons, inside a translation. **Never rename unit ids** (`u1`, `w01`, ...): saved progress refers to them. The same goes for the spelling of a word, whose progress starts over if it changes. New words also need a new voice render.

## Checks

With the site running (`npm start`) and Playwright installed (`npm install`, then `npx playwright install chromium`):

```bash
npm run check:content
```

```bash
npm run check:touch
```

```bash
npm run check:phones
```

Set `UI=en` to run the browser checks in English. `check:play` plays the entire course. To run it in parallel parts, call `node tools/check.js URL shots play PART OF`.

## Known limits

- Neither the Georgian nor the translations have been proofread by a native speaker yet. Most were checked against a Georgian word list, the rest by hand.
- The order from common to rare is an editorial judgement, not a corpus count.
- Tested in Chromium at phone sizes, not yet on a real iPhone.

## Credits and rights

- **Voice.** Natia from [RHVoice](https://github.com/RHVoice/RHVoice/blob/master/doc/en/License.md), © 2013-2018 Beqa Gozalishvili, Olga Yakovleva, Vladimer Urdulashvili, in its Piper version. It is free for individuals for personal use and may be shared between individuals. Organizations, and anyone including it in a product, must agree with the copyright holders first. Files in `site/audio/` are covered by these terms, not by any licence of this repository.
- **Fonts.** Alegreya Sans, Piazzolla, Bad Script and Noto Serif Georgian, under the SIL Open Font License 1.1.
- **Pictures.** Drawn for this game by the code in `tools/`, inspired by Georgian painting and puppet theatre. They are not copies of anyone's works.
