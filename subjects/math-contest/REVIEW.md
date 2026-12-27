# Състезателна математика — for the owner to check

Everything here is drafted by the agent. The bank problems have `verified: false`; only verified problems go into a
release build (`python subjects/math-contest/tools/build.py` without `--draft`). The generated problems need no flag,
but please try each method a few times (Методи → a method → Упражнявай) and say what reads badly.

## Decisions to confirm
- A subject of its own (`subjects/math-contest/`, tile „Състезателна математика“ on the start page), not a section
  inside Математика: it makes clear that it has nothing to do with the МОН programme.
- Grade III only (the profile grade picker shows only 3). A child in grade IV sees all methods open.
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
