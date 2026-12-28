# Състезателна математика — plan

Owner: Vassil (final reviewer). Same conventions as `CLAUDE.md`. This file holds what is different here.

## 0. Goal and scope

- **This section is not tied to the МОН programme.** It teaches the *methods* that contest and olympiad problems need
  and school lessons do not teach. Every screen that could be read as "the programme" says so (the start-page tile, the
  methods page, the parent page).
- **Why:** after grade IV a child can enter a maths high school through good results in the year's olympiads. The real
  contest year is grade IV; grade III is the preparation. The aim is maths culture and solving methods for life, not
  raising a prodigy: no fixed expectations.
- **Now:** grade III and grade IV, 12 methods each, two levels each. The grade-IV methods are new ones: a child in
  grade IV has the grade-III methods as "known" (the shell assumes earlier grades) and can open them for revision.
- **Later:** check that year's admission rules for the maths high schools when the child is in grade IV, not before.
- **Never:** no trace of where a problem idea came from. No contest names, years or problem numbers in the data,
  lessons, comments or commits (the owner's decision). `tools/build.py` refuses texts that name a contest or a year.

## 1. The "programme": our list of methods (`programme/grade-3.yaml`, `programme/grade-4.yaml`)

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

Grade IV (`programme/grade-4.yaml`):

| # | Method | First steps (easy) | Harder (hard) |
|---|---|---|---|
| 1 | Части от цялото | a part of a number, the number from its part | a part of the rest (обратен ход), a third of A = a half of B, two parts of one number |
| 2 | Задачи с движение | the same way in other hours, towards each other (when, how far) | catching up after a late start, opposite ways, a late start towards each other, where they meet |
| 3 | Сбор по двойки | 1 + 2 + … + n, a + … + b | steps of 2–5, odd numbers, how many numbers, 3 or 5 consecutive numbers |
| 4 | Лице и обиколка | square: side, area, perimeter; rectangle from area or perimeter | squares in a row, a staircase, the largest/smallest perimeter, a square cut in two |
| 5 | Повторение | the N-th bead or digit, how many of a colour | the last digit of b · b · … · b, a clock, 123456789101112…, counts to 999 |
| 6 | Кръгове за две групи | none, both, only one, all | three groups (from the middle out), the least number in both |
| 7 | Магически квадрати | the sum is given, a line with one gap | the sum must be found from a full line, two or more steps |
| 8 | Ребуси | hidden digits in a column sum or difference | АБ + БА, АБ − БА, АБВ − ВБА, letter sums with one solution |
| 9 | Кубчета | how many, inside, in the corners, the next bigger cube | two / one / some painted faces, boxes a × b × c |
| 10 | Истина и лъжа | who did it (exactly one lies / one tells the truth) | three children, each always true or always lying |
| 11 | Претегляния | the odd coin among up to 27 | up to 81 coins, the most coins for k weighings, the heaviest of n |
| 12 | Принцип на чекмеджетата | at least two: months, days, marks, socks; „сигурно ли е?“ | at least 3–6, the fullest box, „сигурно ли е?“ |

The grade-IV texts use the terms of Математика grades I–IV only (the tests check it): „изминава по 60 км за час“, not
„скорост“ (grade V); „остават“, not „остатък“ (grade V); „линиите от ъгъл до ъгъл“, not „диагонал“ (grade V).

## 2. Problems

- **Generated** (`js/games/story.js`, `logic.js`, `counting.js`): new numbers each time, the worked solution and a
  hint for the second try made from the same numbers. Every answer is checked a second way in the tests (`item.meta`):
  forward from the answer, brute force over all cases (logic tables, worst case, ± signs), or a formula.
- **Bank** (`content/problems.yaml`): our own problems in a contest style, with options (5 numbers in order), a hint and
  a worked solution. Every method has some. Figures are named by type and numbers only (`fan`, `points`, `grid`, `streets`, `cube`, `stairs`).
- **Guided** („Стъпка по стъпка“): the first steps of обратен ход, отсечки, предположение, броене, везни (grade III) and
  of части, движение, сбор по двойки, лице, кръгове (grade IV) as small questions one after another.
- The game names say the *form* (Стъпка по стъпка, Реши задачата, Състезателна задача), never the method: the mixed
  lesson of the day must not tell the child which method to use. In a method's own practice the method is shown.
- After every problem, right or wrong, the worked solution shows (`explainAlways`): a lucky guess teaches nothing.
- **Term rule:** the texts use only Математика terms up to the method's grade: I–III or I–IV (the tests use
  `subjects/math/js/terms.js`).
- **Numbers:** grade III ranges (to 1000, × and : with a one-digit number); grade IV up to about 10 000 in the answers,
  × and : with a two-digit number.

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
