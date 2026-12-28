# TeachMe

Short, varied exercises for school children, built on the official curricula of the Bulgarian
Ministry of Education (МОН). A child practises about 10 minutes a week. The exercises are made anew
each time from data, so they cannot be learnt by heart.

- No account, no server, no tracking. Progress stays in the browser and can be exported to a file.
- Works with mouse and touch, on a phone (360 px) and on a desktop. Light and dark mode (the system's by
  default, one button to swap) and four colour palettes: autumn (the default), teal, berry and sky.
- Interface in Bulgarian.

## Subjects

| Subject | Grades | State |
|---|---|---|
| [Български език](subjects/bel/) (the language part of БЕЛ) | I–IV | playable; the word bank and the grade-IV data are a draft waiting for review |
| [Математика](subjects/math/) | I–VI | playable; the word problems and nouns are a draft waiting for review; printable sheets for grade III |
| [Български език · V–XII клас](subjects/bel-high/) | V, VI, VIII | playable draft; lessons per topic and exercises from sentence banks (grades V and VI: all topics; grade VIII: the complex sentence and punctuation) |
| [Състезателна математика](subjects/math-contest/) | III, IV | playable draft; methods for contest problems, **not** tied to the МОН programme |

**Български език** trains the language part of the programme: sounds and letters, syllables, spelling,
parts of speech, sentences. The exercises come from an annotated word bank.

**Математика** trains numbers and calculation, shapes, measuring, money and word problems. The numbers are drawn
for each skill within the ranges of the programme (to 5, 10, 20, 100, 1000; with or without crossing a ten), and
the word problems come from templates with correct Bulgarian number forms ("1 молив", "5 молива", "5 ябълки").
The child answers on an on-screen number pad, draws on squared paper, reads clocks, coins and tables, and gets a
specific hint for a typical mistake ("Провери преминаването през десетицата"). The number facts (7 + 5, 6 · 8 …)
come back one by one, the weak ones more often. Money is in euro, as in the grade-I programme changed in
January 2026.

**Състезателна математика** teaches the methods that contest and olympiad problems need. Grade III: обратен ход, чертеж
с отсечки, предположение, таблица, изброяване, броене на фигури, закономерности, везни, цифри, възраст и календар,
най-лошият случай, четност. Grade IV: части от цялото, движение, сбор по двойки, лице и обиколка, повторение, кръгове за
две групи, магически квадрати, ребуси, кубчета, истина и лъжа, претегляния, принцип на чекмеджетата. Each method has a lesson, guided problems, problems made new each time and a bank of our
own problems in a contest style. After every problem the child sees the whole solution. This section is not part of
any МОН programme.

## Printable sheets

Besides the app, a subject can offer **sheets for print** (Математика, grade III: calculation and geometry; for all
grades: number puzzles; opened
from the "Листове за печат" tile on the home screen): one A4 page of tasks, made anew each time. The
buttons give new numbers or a new mix of task kinds, the chips choose the kinds, and the page fills itself to
the bottom. The answers can be shown on screen; they are never printed. The sheet number in the footer and the
link in the address bar open the same sheet again. Printing always uses the light colours.

## How it works

Each subject has a **curriculum** file per grade: the skills of the official programme, each with the
exact quote and page it comes from, the terms it introduces, and the skills it needs first. The
item **generators** make exercises for a skill from the subject's data (for Български език, an annotated
word bank; for Математика, the number ranges of each skill and word-problem templates). A rule checked by the
tests: an exercise uses only terms the child has already met.

The **engine** is shared by all subjects:
- the skills are grouped in the programme's own **topics** (Математика: the topics of the МОН programme, for
  example "Събиране и изваждане на числата до 100 без преминаване"; Български език: the topics of its content table);
- a skill opens when the skills it needs are practised well (level 2), in the order of the school year, so a child
  can go through several topics a day; a parent can also open any topic at once from the **Теми** screen;
- a parent chooses the topic to practise: a lesson of 10 items from that topic alone, then "Още веднъж" or
  "Следваща тема"; the chosen topic stays on the home screen next to the mixed lesson of the day;
- mastery needs success in at least 3 different game types on 3 different days;
- reviews come back after 1, 3, 7, 14 and 30 days;
- a lesson has 10–12 items: about half reviews, a third the current skills, the rest surprises,
  at least 3 game types, never the same game twice in a row, and a final mixed item;
- a wrong item comes back once at the end, with the rule and the way to check it;
- small facts (7 + 5, 6 · 8) can be tracked one by one with their own repetition: weak and due facts first;
- extras per subject (Думичка and Групи for Български език; Сметка-Думичка, Числото на деня, Пирамида на деня,
  Судоку, Неравенства and Кой ще стигне? for Математика) and a weekly challenge of 15 items;
- the grades a subject has no exercises for yet are shown greyed out when a child's grade is chosen.

## Run it

It is a static site with no build step. Serve the folder and open it in a browser:

```
python shared/tools/serve.py
```

Then open http://127.0.0.1:8150/. Opening the files directly (`file://`) does not work, because browsers
block module scripts and data loading there.

## Folders

```
index.html, subjects.json     start page and the list of subjects
shared/                       used by every subject
  css/m3.css                  Material Design 3 tokens and components (colour roles, type, shape, motion)
  css/app.css                 the app screens and the exercise pieces
  css/sheet.css               printable A4 sheets: the page, the controls and the task pieces
  js/core/                    engine: skills and unlocking, progress and spaced repetition, lesson composer,
                              game registry, seeded random numbers
  js/ui/                      DOM helpers, the renderers for every exercise kind (also the number pad and the
                              drawing grid), the word puzzle
  js/app/                     the app shell (profiles, home, lesson player, skill map, parent view), start page,
                              light/dark mode and palettes
  js/sheets/                  printable sheets: seeded task generation (gen.js) and the sheet page (sheet.js)
  i18n/bg/app.json            interface texts
  tools/                      dev server, curriculum checker, PDF quote check
  tests/                      engine tests with a made-up subject
subjects/<id>/                one folder per subject
  index.html, js/main.js      the subject's page
  js/subject.js               the subject module the shell needs (data, skills, games, extra games)
  js/games/                   the subject's game types
  sheets.html, sheet.html,    the subject's printable sheets, if it has any (see subjects/math/)
  js/sheets/
  css/theme.css               the subject's colours (overrides the M3 colour roles only)
  curriculum/, data/, i18n/   curriculum per grade, built JSON, subject texts
  lexicon/ or content/        the hand-made data the subject's tools check and build (word bank; nouns, names,
                              word-problem templates, units, money)
  sources/                    the official programmes (PDFs are not committed, their text is)
  tools/, tests/              the subject's data pipeline and tests
```

## Add a subject

1. Put the official programmes into `subjects/<id>/sources/` and write `curriculum/grade-N.yaml`
   (see `subjects/bel/curriculum/` for the format). Check it with
   `python shared/tools/curriculum.py subjects/<id>`.
2. Write the subject's data (in `lexicon/` or `content/`, checked and built by `tools/build.py`) and its games. A game is `{id, title, icon, modes: {skillId: ctx => item}}`;
   the item kinds (choice, steps, number, sort, tap, borders, cut, order, groups, grid) are drawn by `shared/js/ui/items.js`.
3. Write `js/subject.js` (see the comment at the top of `shared/js/app/shell.js`), a page and a theme.
4. Add the subject to `subjects.json`.

Children's profiles are shared by all subjects; each subject keeps its own progress in the profile.

## Develop

```
python subjects/bel/tools/build.py --draft      # check the data and write data/*.json (--draft: also unverified entries)
python subjects/math/tools/build.py --draft
python subjects/math-contest/tools/build.py --draft
python -m pytest subjects/bel/tests subjects/math/tests subjects/math-contest/tests   # data tests
node --test shared/tests/*.test.mjs subjects/bel/tests/js/*.test.mjs subjects/math/tests/js/*.test.mjs subjects/math-contest/tests/js/*.test.mjs
python subjects/bel/tools/review.py              # review page for the word bank
```

Only data that a person has reviewed (`verified: true`) goes into a release build.

## License

TeachMe is free for children, parents, teachers and schools. Teachers and course organisers, also paid
ones, may use it with their learners. **Selling TeachMe, or a copy or a changed version of it, is not
allowed**, and neither is charging for access to it or putting it into a product that is sold.

- Software (code, CSS, tools): [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0)
- Content (curricula, word lists, sentences, texts): [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- plus an additional permission for use in teaching. The full terms are in [LICENSE](LICENSE) and [LICENSE-CONTENT](LICENSE-CONTENT).

The curricula of МОН are official documents; TeachMe quotes them and links to them.

Fonts: Sofia Sans (SIL Open Font License) and Material Symbols (Apache 2.0), both loaded from Google Fonts.

© 2026 Vassil Kateliev
