# Състезателна математика — plan

Owner: Vassil (final reviewer). Same conventions as `CLAUDE.md`. This file holds what is different here.

## 0. Goal and scope

- **This section is not tied to the МОН programme.** It teaches the *methods* that contest and olympiad problems need
  and school lessons do not teach. Every screen that could be read as "the programme" says so (the start-page tile, the
  methods page, the parent page).
- **Why:** after grade IV a child can enter a maths high school through good results in the year's olympiads. The real
  contest year is grade IV; grade III is the preparation. The aim is maths culture and solving methods for life, not
  raising a prodigy: no fixed expectations.
- **Now:** grade III, 12 methods, two levels each.
- **Later:** grade IV methods and problems when the child gets there (check that year's admission rules then, not before).
- **Never:** no trace of where a problem idea came from. No contest names, years or problem numbers in the data,
  lessons, comments or commits (the owner's decision). `tools/build.py` refuses texts that name a contest or a year.

## 1. The "programme": our list of methods (`programme/grade-3.yaml`)

There is no official document, so `shared/tools/curriculum.py` (quotes and pages) does not apply. The subject's own
`tools/build.py` checks the form instead and writes the same JSON shape as the other subjects, so the shared shell shows
it (topics = methods, skills = levels). `curriculum.json` has `"official": false` and no `grades` sources.

| # | Method | First steps (easy) | Harder (hard) |
|---|---|---|---|
| 1 | Обратен ход | 2 operations | 3 operations; money stories with "половината" |
| 2 | Чертеж с отсечки | sum and difference | k times more (with the total or the difference), three children |
| 3 | Предположение | hens and rabbits, bikes and tricycles (≤ 12) | up to 30; cars, coins 1/2 €, coins and notes 2/5 € |
| 4 | Таблица | 3 children, crosses only, empty table given | 4 children, one tick allowed, no table |
| 5 | Изброяване | numbers from 3 digits, outfits, digit sums, games | with 0, two-digit from 4 digits, 3 kinds of clothes |
| 6 | Броене | triangles in a fan, segments, rectangles in a strip | fan with a cross line, squares in a grid, rectangles 2 × n, paths |
| 7 | Закономерности | +d, −d, alternating, doubling | growing differences, sum of the two before, two series in one, the N-th term |
| 8 | Везни | chain of swaps, one swap with a weight | compare two scales, add two scales, three shapes |
| 9 | Цифри и числа | digits on pages to 99, how often a digit is written | pages to 300, largest/smallest number with a digit sum |
| 10 | Възраст и календар | sum of ages later, the difference stays, day of the week | parent k times older, after n days, across months |
| 11 | Най-лошият случай | two colours: a pair, one of a colour, one of each | three colours: r of a colour, three the same |
| 12 | Четност | sum of odd numbers, count of even numbers | "can it be?" questions, ± between 1…n, splitting coins |

Order: the method that most other methods use (отсечки, таблица) comes early; the "proof" methods (най-лошият случай,
четност) come last. A method opens when the one before is practised (level 2), or a parent opens it.

## 2. Problems

- **Generated** (`js/games/story.js`, `logic.js`, `counting.js`): new numbers each time, the worked solution and a
  hint for the second try made from the same numbers. Every answer is checked a second way in the tests (`item.meta`):
  forward from the answer, brute force over all cases (logic tables, worst case, ± signs), or a formula.
- **Bank** (`content/problems.yaml`): our own problems in a contest style, with options (5 numbers in order), a hint and
  a worked solution. Every method has some. Figures are named by type and numbers only (`fan`, `points`, `grid`, `streets`).
- **Guided** („Стъпка по стъпка“): the first steps of обратен ход, отсечки, предположение, броене, везни as small
  questions one after another.
- The game names say the *form* (Стъпка по стъпка, Реши задачата, Състезателна задача), never the method: the mixed
  lesson of the day must not tell the child which method to use. In a method's own practice the method is shown.
- After every problem, right or wrong, the worked solution shows (`explainAlways`): a lucky guess teaches nothing.
- **Term rule:** the texts use only Математика terms of grades I–III (the tests use `subjects/math/js/terms.js`).
- **Numbers:** grade III ranges (to 1000, × and : with a one-digit number).

## 3. Shared changes made for this section

- `shared/js/ui/items.js`: `tryHint` on a choice or number item (or step): after the first wrong answer the hint shows
  and the child tries once more.
- `shared/js/app/shell.js`: `explainAlways` shows the explanation after a right answer too; lines become paragraphs.
- `shared/css/app.css`: the feedback sheet scrolls when a solution is long.

## 4. Next

- The owner checks the lessons and the bank (`REVIEW.md`), then sets `verified: true` problem by problem.
- More bank problems per method (now 3–4 each); problems that mix two methods.
- A timed "test" mode with points like a contest (needs a design talk first).
- Printable contest sheets.
- Grade IV.
