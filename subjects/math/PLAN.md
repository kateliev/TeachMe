# Математика — plan

Adapted from `handouts/MATH-game-plan-grades-1-3.md` to what the project already has. The BEL plan
(`subjects/bel/PLAN.md`) holds the shared rules: unlock rule, mastery, lesson composer, profiles, "extend by data".
This file holds only what is specific to mathematics, and what changed against the handout.

Owner: Vassil (final reviewer). App: plain JS ES modules. Pipeline and checks: Python. No docs or release notes unless asked.

## 0. Goal

- Train the mathematics of grades I, II, III and IV, and now VI, as the official МОН programmes define it.
- Player: a child in grade 1–4, weekly practice, short lessons.
- No memorising answers (every item is generated) and not boring (many game types over the same skills).
- Exception: **number facts** (± within 20, the multiplication table) are meant to become automatic. They are tracked
  one by one with their own spaced repetition, never as a fixed sequence.

## 1. Sources

| Source | File in `sources/` | URL |
|---|---|---|
| Математика, I клас, **changed by Заповед № РД09-367/29.01.2026** (euro) | `up_i_math.pdf` | https://www.mon.bg/nfs/2026/02/up_i_math_izm-zap-rd09-367-2026.pdf |
| Математика, II клас (2023) | `up_ii_math.pdf` | https://www.mon.bg/nfs/2023/11/up_ii_math.pdf |
| Математика, III клас (2023) | `up_iii_math.pdf` | https://www.mon.bg/nfs/2023/11/up_iii_math.pdf |
| Математика, IV клас (2023) | `up_iv_math.pdf` | https://www.mon.bg/nfs/2023/11/up_iv_math.pdf |
| Математика, VI клас | `up_vi_math.pdf` | https://www.mon.bg/nfs/2023/11/up_vi_math.pdf |
| Математика, V клас (for later) | `up_v_math.pdf` | https://www.mon.bg/nfs/2023/11/up_v_math.pdf |

Checked on mon.bg on 2026-12-10: grades II–IV are still the 2023 versions; grade I was changed in January 2026 and now
speaks of **евро и евроцент/цент** instead of лев and стотинка. The PDFs are not committed; their text dumps
(`sources/*.txt`) are. Areas (`area`): **Числа**, **Геометрични фигури и тела**, **Измерване**, **Моделиране**.

## 2. What changed against the handout

| Handout | Here |
|---|---|
| `curriculum/math/grade-N.yaml`, ids `m2.num.…` | `subjects/math/curriculum/grade-N.yaml`, ids `g2.num.…` (the shared checker's format; ids are per subject) |
| `data/math/*.yaml` | hand-made data in `subjects/math/content/*.yaml`; `tools/build.py` checks it and writes `data/*.json` |
| Currency: ask the owner, EUR or BGN | Answered by МОН: the changed grade-I programme uses euro. `content/money.yaml` has `currency: EUR`; BGN can be added as data |
| "връч" in grade I terms | the PDF says **връх** |
| Grade I new terms include "число" | they do not; "число" is a base word (`js/terms.js`) |
| Per-fact tracking in the math engine | generic in `shared/js/core/progress.js` (`facts`): any subject can track sub-items |
| Number pad, answer hints | new shared item kinds: `number` (on-screen pad + keyboard, optional unit, hints for known wrong answers) and `grid` (draw on squared paper); items may carry a `figure` (SVG made in code) |
| Area (S) on the grade-III sheet | not in grades I–III (it is in grade IV). The sheet keeps it, marked as an extension (owner decides) |

## 3. Phases and state

### Phase 1 — curriculum ✅ draft
`curriculum/grade-1.yaml` … `grade-3.yaml`: every skill with exact quote and page, `area`, `params` (number ranges the
generators read), `facts: true` for fact skills, `mistakes:` (rules for specific hints). Lines that the app does not
train are listed under `excluded:` with the reason. Doubts: `curriculum/REVIEW.md`.
Check: `python shared/tools/curriculum.py subjects/math`.

### Phase 2 — small data sets ✅ draft (`verified: false` everywhere)
`content/`: `nouns.yaml` (sg, pl, count form, gender, person), `names.yaml`, `problems.yaml` (word-problem templates),
`units.yaml`, `money.yaml`, `mistakes.yaml` (hint texts). Doubts: `content/REVIEW.md`. Shapes are drawn in code.
Build: `python subjects/math/tools/build.py --draft`.

### Phase 3 — engine additions ✅
- `js/arith.js`: operand samplers per skill `params` with predicates (crossing a ten/hundred, table cases, ranges),
  an evaluator with range checks, mistake hints.
- Per-fact tracking (shared), fact families shown together sometimes.
- Answer input: number pad and keyboard; multi-step items (`steps` mixes choice and number steps).
- No timer.

### Phase 4 — game types: MVP ✅, the rest next
Implemented (each skill ≥3 game types; the exceptions are listed in the tests with the reason):
Числова линия, Сравни, Строител, Бързи сметки, Скритото число, Ред на действията, Ловец на грешки, Текстова задача,
С повече или пъти повече, Фигури, Чертожна дъска (draw on a grid), Линийка, Обиколка, Часовник и календар, Пари,
Мерни единици, Части от цялото, Таблица, Сортировач (even/odd, one/two-digit …), Подреди (numbers, solution lines),
Вярно или не, Колонка (written column, answer typed), Числова пирамида, Сметков триъгълник, Магически квадрат
(at most one of each per lesson, `max: 1`), На око (a number line with only its two ends), Винаги или никога.
Daily extras: **Сметка-Думичка** (Nerdle-style, shared `wordle.js`), **Числото на деня**, **Пирамида на деня**
(pyramid or triangle), **Судоку** (4 × 4 and 6 × 6), **Неравенства** (4 × 4 with < and >), **Кой ще стигне?** (a race
to the target against the computer). The cell puzzles are in `js/puzzles.js` and drawn by the shared `cells.js`;
every puzzle has exactly one answer (tests). The extras do not count for the skills. Weekly challenge: shared.
Printable sheet for every grade: `logic` (pyramids, triangles, magic squares, sudoku, inequalities).

Where the formats come from: the pyramid, the triangle and the magic square are the German "productive exercises"
(Wittmann & Müller, *Handbuch produktiver Rechenübungen*); the line with only its ends follows the number-line studies
of Siegler and Ramani; "always, sometimes or never" is from NRICH; the race to the target is the game of Nim.

### Phase 7 — grade V ✅ draft
`curriculum/grade-5.yaml`: 39 skills in the programme's five topics (делимост, обикновени дроби, десетични дроби,
основни геометрични фигури, геометрични тела), the logic and statistics results of the programme under topics 1 and 3.
The modes are in `js/games/grade5.js` (`G5`, added to the games with the same id); values are numbers or fractions
[numerator, denominator] (shown reduced, improper ones as mixed numbers), and fraction answers are chosen or typed as a
numerator. Units in Latin letters (cm, m², cm³, km/h), as the programme asks from grade V. Params: `max`, `dens`,
`digits` (digits after the decimal comma). Grade VI now builds on grade V: `g6.rat.numbers` requires the last grade-V
skills, and the grade-V words (дроб, процент, просто число, степен, обем …) moved from `grade-6.yaml` to `grade-5.yaml`.
No new figures yet (a labelled box and the nets of the cube and the box would help). Doubts: `curriculum/REVIEW.md`
and `content/REVIEW.md`, section "Grade V".

### Phase 6 — grade IV ✅ draft
`curriculum/grade-4.yaml`: 24 skills in the programme's seven topics (числата до милион, римски цифри, окръжност,
градус и транспортир, геометрични тела, лице и мерни единици за лице, × и : с едно- и двуцифрено число, неизвестен
умалител и делител, задачи с големи числа). The modes are in `js/games/grade4.js` (`G4`, added to the games with the
same id) with new figures in `js/draw.js` (окръжност, транспортир, тела). Word problems with numbers above 1000 use only
templates with `minMax: 10000`; new kinds `area_rect`, `area_square`, `area_side`. Doubts: `curriculum/REVIEW.md` and
`content/REVIEW.md`, section "Grade IV". Next: a printable grade-IV sheet.

### Phase 7 — grade VI ✅ draft
There is no grade V yet. `curriculum/grade-6.yaml`: 33 skills in the six topics of `up_vi_math.pdf` (рационални
числа, степенуване, уравнения, пропорции, вероятности и статистика, геометрични фигури и тела), with the programme's
own areas (`AREAS_6` in `tools/build.py`). Modes in `js/games/grade6.js` (`G6`, added to the games with the same id,
like `G4`): most skills have one "core" (expression, value, typical wrong values) shown as a number item, true/false,
a mistake hunt and a choice. New figures in `js/draw.js`: coordinate plane, regular polygon, right triangle, bar chart,
triangular prism. The shared number pad got a ± key and a decimal comma (`signed`, `decimal` on a number item).
Doubts: `curriculum/REVIEW.md` and `content/REVIEW.md`, section "Grade VI". Next: grade V; sheets for grade VI.

### Състезателна математика → its own subject
Built as `subjects/math-contest/` (see its `PLAN.md`): methods for contest problems, grade III first, not tied to the
МОН programme.

Next (not built yet): Колонка with carry cells typed digit by digit; Решен пример with fading gaps; bar model built by
dragging (now: choose the right bar model); pictures fading with the child's level.

### Phase 5 — UI
- `index.html` is the app; the printable sheets moved to `sheets.html` (a tile on the home screen links to them).
- Manipulatives as SVG in code (`js/draw.js`): blocks, number line, clock, coins and notes (generic, not the official
  designs), ruler, grid, shapes, angles. Right angles are exact; labelled lengths match the drawing on the grid.

## 4. Written work (paper first) — after the owner checks the app

Kept from the handout §2a without change: written sheet types (`written`) next to the current `fluency` sheets, the
standard layout (Задача / Дадено / Търсим / Схема / Решение / Проверка / Отговор, headings approved by the owner first),
max 3 written problems per A4, a separate parent key with a layout checklist, the weekly sheet from weak skills, the
parent entering the result. Notes on the current sheets:
- `g3-calc` limits all values to 0..100 and × ÷ to the table: these are grade-II ranges. Grade III goes to 1000 and has
  two- and three-digit × ÷ one-digit. Move the sheet to the curriculum `params` (`js/arith.js`).
- `g3-geo` has area (S): grade IV. Ask the owner whether to keep it as an extension.
- "Измери с линийка": print at 100 %; add a note and a 5 cm control line.

## 5. Tests

`node --test subjects/math/tests/js/*.test.mjs` (`games.test.mjs`, `puzzles.test.mjs`, `sheets.test.mjs`) and
`python -m pytest subjects/math/tests` (`test_math_data.py`):
every skill's sampler respects its `params` over 10,000 draws; integer, non-negative, in-range answers; one correct
answer per item, distinct options; noun forms and agreement in every template over 1,000 parameter sets; generated
triangles match their declared type; the fact scheduler favours weak facts and starves none; the term rule.

## 6. Ask the owner, do not decide alone

- every noun form, name and template wording (`verified`);
- whether "без/с преминаване" are visible levels for the child or internal only (now: separate skills in the map);
- the child-level definitions of terms (`definition_bg`);
- the written-work headings and abbreviations;
- area on the grade-III geometry sheet.
