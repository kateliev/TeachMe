# TeachMe — notes for Claude and other agents

Exercises for school children on the official МОН curricula. First subject: Български език, grades I–IV
(`subjects/bel/`, plan in `subjects/bel/PLAN.md`). Second: Математика, grades I–VI: the app and printable sheets
(`subjects/math/`, plan in `subjects/math/PLAN.md`). Third: Български език for grades V–XII, grades V, VI and VIII so far
(`subjects/bel-high/`, plan in `subjects/bel-high/PLAN.md`): lessons per topic and exercises from sentence banks.
Fourth: Състезателна математика, grades III and IV (`subjects/math-contest/`, plan in `subjects/math-contest/PLAN.md`):
methods for contest problems. **Not tied to the МОН programme**: its own list of methods, no quotes; and no trace of
where a problem idea came from (no contest names, years or problem numbers anywhere).
More grades and subjects will follow:
keep everything that is not about one subject in `shared/`.

## Conventions

- Static site, **no build step, no bundler**. Plain ES modules. Data pipeline and validation in Python.
- Test through a server (`python shared/tools/serve.py`, no-cache headers), never `file://`.
- **Shared vs subject.** `shared/` holds the engine, the app shell, the renderers, the CSS and the tools
  that work for any subject. A subject folder holds only its own curriculum, data, games, texts and theme.
  A subject never edits `shared/` to change its own look: it overrides M3 colour roles in its `css/theme.css`.
- **Styling:** Material Design 3. Raw colours only in `shared/css/m3.css`; everything else uses the
  `--md-*` roles. All CSS in external files.
- **All visible text in JSON:** `shared/i18n/<lang>/app.json` and `subjects/<id>/i18n/<lang>/ui.json`
  (each with a `_license` key). Item texts are made by the generators.
- **Curriculum:** (all subjects but Състезателна математика) every skill has the exact quote and page from the official programme and names its `topic`
  (the programme's own topics, `topics:` at the top of each grade file, also with quote and page); the checker
  must pass (`python shared/tools/curriculum.py subjects/<id>`).
- **Data is drafted by the agent and verified by the owner.** Never set `verified: true` yourself. List
  doubts in the subject's `REVIEW.md` files. Only verified data goes into a release build.
- **The term rule:** an item may only use terms of skills the child has unlocked; the generator tests check it.
  When the test flags a term, add the real prerequisite to `requires` or reword the text; do not widen the patterns.
- **Математика:** number ranges come from each skill's `params` in the curriculum, never from the code
  (`js/arith.js`). The problem kinds and the template rule exist twice, in `js/problems.js` (`KINDS`,
  `templateFits`) and in `tools/build.py` (`KINDS`, `template_fits`): change both. Figures are SVG made in
  `js/draw.js` from numbers only, never from data text.
- Every first-party JS file starts with a `/*! TeachMe — … · PolyForm Noncommercial 1.0.0 */` header.
- Licence: code PolyForm Noncommercial 1.0.0, content CC BY-NC-SA 4.0, plus the teaching permission in LICENSE.
- Commit or push only when the owner asks.

## Tests

```
python subjects/bel/tools/build.py --draft
python subjects/math/tools/build.py --draft
python subjects/bel-high/tools/build.py --draft
python subjects/math-contest/tools/build.py --draft
python -m pytest subjects/bel/tests subjects/math/tests subjects/bel-high/tests subjects/math-contest/tests
node --test shared/tests/*.test.mjs subjects/bel/tests/js/*.test.mjs subjects/math/tests/js/*.test.mjs subjects/bel-high/tests/js/*.test.mjs subjects/math-contest/tests/js/*.test.mjs
```
