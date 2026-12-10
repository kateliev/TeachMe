# Математика — plan

## Now: printable sheets for grade III

Two sheet generators, brought in from the owner's stand-alone pages (`Documents/Math/zadachi_3klas.html`,
`geometriya_3klas.html`) and moved onto the shared sheet engine (`shared/js/sheets/`) and the M3 styles:

| Sheet | Module | Kinds of tasks |
|---|---|---|
| Смятане · 3 клас (`g3-calc`) | `js/sheets/g3-calc.js` | ± to 100 in a line and in a column, ± with regrouping, the multiplication table, one-digit · two-digit, order of operations, brackets, equations |
| Геометрия · 3 клас (`g3-geo`) | `js/sheets/g3-geo.js` | perimeter, missing side, P and S on squared paper, rectangle and L-shape, line / ray / segment, counting segments, kinds of angles and triangles, units of length, one perimeter with many areas, measuring with a ruler |

The task kinds, number ranges and wording are the owner's. Changes made in the move:
- the texts of the page (kinds, instructions, buttons) are in `i18n/bg/ui.json` and `shared/i18n/bg/app.json`;
- squared paper: the answer for S shows only the number (with the unit it did not fit the cell);
- the long triangle line in "Намери периметъра." is set 1.5 pt smaller, so that it fits half a page.

A new sheet: a module that exports `sheet` (see the comment at the top of `shared/js/sheets/sheet.js`), an entry in
`js/sheets/index.js`, its texts in `i18n/bg/ui.json`, and its checks in `tests/js/`.

## Next

1. Put the official programme for grade III (МОН, Математика, III клас) into `sources/` and write
   `curriculum/grade-3.yaml` in the format of `subjects/bel/curriculum/`: every skill with the exact quote and page.
   Check it with `python shared/tools/curriculum.py subjects/math`.
2. Map every sheet section to the skills it trains; list the skills of the year that no sheet covers yet.
3. Add sheets for the missing skills (for example: numbers to 1000, word problems, division with remainder, time
   and money, if the programme has them), then the same for the other grades.
4. Later: the interactive app (`js/subject.js`, games), using the same generators where an item fits on screen.
