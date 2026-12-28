# Състезателна математика — for the owner to check

Everything here is drafted by the agent. The bank problems have `verified: false`; only verified problems go into a
release build (`python subjects/math-contest/tools/build.py` without `--draft`). The generated problems need no flag,
but please try each method a few times (Методи → a method → Упражнявай) and say what reads badly.

## Decisions to confirm
- A subject of its own (`subjects/math-contest/`, tile „Състезателна математика“ on the start page), not a section
  inside Математика: it makes clear that it has nothing to do with the МОН programme.
- Grades III and IV. A child in grade IV has the grade-III methods as „Вече го знае“ (the shell assumes earlier
  grades) and starts with the grade-IV methods; a parent can still open any grade-III method. Is that right for a child
  who comes to this section only in grade IV?
- The 12 methods and their order (`programme/grade-3.yaml`, table in `PLAN.md`). Missing on purpose for now:
  клечки и рязане на фигури (they need drawn figures per problem), задачи с движение (more grade IV).
- After every problem the full solution shows, also after a right answer.
- One second try with a hint on every problem; a right second try counts as right (as with the other subjects' hints).

## Lessons (`lessons/*.md`)
- Written for a parent and child reading together, with one worked example each and a „За родителя“ note.
- `g3-time.md` uses the clock (8:45 + 30 minutes); minutes are grade II.

## Bank (`content/problems.yaml`) — things to look at
- `logic-3`: „кооперация“ — maybe „блок“ is more natural for a child.
- `time-1` (train time) is in the easy level of „Възраст и календар“: it is the clock, not the calendar.
- `worst-3` (months and children) is in the hard level: it is the pigeonhole idea with 3 per box.
- `parity-1` has a third option „не може да се каже“ on purpose.
- `list-4` (cards: 6 · 5 = 30) is next to the handshake idea to show when not to divide by 2.

## Generated problems — choices made
- Names: 10 girls' and 10 boys' names in `js/games/util.js`. Past tense in the aorist („купи“, „намислих“), which has
  the same form for girls and boys.
- Things to count: топчета, картички, марки… (feminine and neuter only, so no counting forms are needed).
- Logic tables: pets, sports, shirt colours. The easy level shows an empty table; the hard level does not (on a contest
  the child must think of drawing one).
- Worst case: the question says „за да е сигурно, че…“ (impersonal), so no gender agreement is needed.
- Ages: „майка му / майка ѝ … ще бъде 3 пъти по-голяма от него / нея“.

## Grade IV — for the owner to check

Everything for grade IV is new and drafted by the agent: `programme/grade-4.yaml`, `lessons/g4-*.md`, the bank problems
`g4-*` in `content/problems.yaml` (`verified: false`) and the makers in `js/games/g4-numbers.js` and `js/games/g4-logic.js`.

### Decisions to confirm
- The 12 methods and their order (table in `PLAN.md`). Left out on purpose: работа (two taps filling a pool needs
  дроби), средно аритметично (a grade-VI term), делимост (признаците are grade V), клечки и рязане на фигури (need
  drawn figures per problem). Should any of these come in, worded around the terms?
- Term rule for grade IV: „изминава по 60 км за час“ instead of „скорост“, „остават“ instead of „остатък“, „линиите
  от ъгъл до ъгъл“ instead of „диагонали“ (all three are grade-V terms in Математика). Do they read well enough?
- „Половината“ in texts instead of „половинка“ (the term): „Иво даде половината на сестра си“ is what people say.

### Generated problems — choices made
- Movers: кола, камион, автобус, влак (10–120 км за час, in tens), and two children on bikes (10–20 км за час).
- Letter sums (`g4.rebus.hard`): random sums with exactly one solution (checked by a full search). The worked solution
  says that the first digit of a longer sum is 1, then shows the solution column by column; it does not show how to
  find the digits without trying. Is that enough, or should the hard level have only the АБ + БА kinds?
- Магически квадрати: made from the 1–9 square (turned, mirrored, times 1–5, plus 0–30). The easy level gives the sum,
  the hard level makes the child find it from a full line.
- „Истина и лъжа“: the easy level is „кой го направи“ with exactly one liar (or exactly one truthful child); the hard
  level is three children who always tell the truth or always lie, with „X лъже“, „X казва истината“, „Точно един от нас
  лъже“. The solution goes through all 8 cases: long, but it shows the method.
- Претегляния: the answer for n coins is the least k with 3^k ≥ n; the solution shows one weighing plan and why fewer
  is not enough.
- Чекмеджета: months, days of the week, marks 2–6 and socks.

### Bank — things to look at
- `g4-move-4` (the dog that runs between two children): a classic idea; the solution never follows the dog.
- `g4-weigh-3` (9 кг out of 24 кг with no weights): the proof that 2 weighings are not enough uses only halving. Are
  there other ways a child could pour, so that 2 would be enough? (We think not, but please check.)
- `g4-rebus-3` (АА + ББ + ВВ = АБВ): the solution tries the multiples of 11 from 110 to 198.
- `g4-truth-2`, `g4-truth-3` use the island of рицари and лъжци; the generated problems use children instead.
- `g4-period-1` has six letter options (М, А, Т, Е, И, К).
