# Curriculum — points for the owner to check

Sources: the МОН programmes for I, II and III grade, downloaded from mon.bg on 2026-12-10 into `sources/`
(PDFs are not committed; `sources/*.txt` are their text dumps). `python shared/tools/curriculum.py subjects/math`
checks that every quote is on the page it names.

Result: 98 skills (I: 34, II: 33, III: 31), 82 terms. Each skill has an exact quote and page, an `area` and, where
numbers matter, `params`. Lines the app does not train are under `excluded:` with the reason.

## Found on mon.bg

1. **Grade I was changed by Заповед № РД09-367/29.01.2026** (published 04.02.2026). The new text speaks of
   **евро и евроцент/цент** instead of лев and стотинка (topic 2: coins 1, 2, 5, 10 cents, 1 and 2 euro, notes 5 and
   10 euro; topic 6: notes 20, 50, 100 euro and coins 20 and 50 cents). The new file is
   `up_i_math_izm-zap-rd09-367-2026.pdf`; the old address `up_i_math.pdf` gives 404.
   Grades II, III and IV are still the 2023 files. So the currency question of the handout is answered: **EUR**.
2. The handout's "връч" (grade I terms) is **връх** in the PDF.
3. "число" is not a new term of grade I; the app treats it as a base word (`js/terms.js`).
4. Grade III uses "ред на стотици" in "Нови понятия"; the app says "ред на стотиците". Please confirm.
5. **Area (лице, S)** is in grade IV, not in I–III. The grade-III geometry sheet has it: keep it as an extension?

## Decisions to confirm

1. **One programme line → several skills**, for example "без/с преминаване" are separate skills with a checkable
   rule (`cross`), as the handout asks. They are visible as separate lines in the skill map. Keep them visible, or
   show them to the child as one skill?
2. **Skills from expected results that the content table does not repeat** were put at a sensible place in the year:
   `g1.model.info` (order 34), `g2.model.info` (33), `g3.model.relations` (18), `g3.model.shop` (30), `g3.model.info` (31).
3. **Terms not in "Нови понятия" but needed by the items**, marked `official: false`: денонощие, седмица, месец,
   година (II, named in the expected results), таблица (II), половинка, третинка, четвъртинка, десетинка (III, named in
   the expected results).
4. **Number ranges** (`params`): each skill has a `max` (5, 10, 20, 100, 1000). A skill trains only its own range:
   for example "до 10" draws only items whose biggest number is 6–10, because 0–5 belong to the earlier skill.
   The multiplication table uses factors 1–10. Grade-III × and ÷ use one-digit numbers 2–9 (and 0 for ×), no remainders.
5. **Prerequisites** are my judgement. Some were added because the items name things from another area, for example
   `g1.model.units` needs `g1.meas.money_10` and `g1.meas.kilogram`; `g3.model.shop` needs perimeter, metres and euro;
   `g3.geo.angle` needs `g1.geo.rect_elements` (vertex).
6. **Mistake rules** (`mistakes:`) per skill: which typical mistakes get a specific hint. Texts in `content/mistakes.yaml`.
7. **Definitions** (`definition_bg`) of all 82 terms are mine, at child level. Please read them all.
8. **Topics** (`topics:` in each grade file): the topics the programme names on its first page (6 in grade I, 4 in II,
   5 in III), with the exact names. Each skill belongs to the topic it was listed under before. `g1.t6` is written
   "Числата 10, 20, 30,… 100" as in the PDF. A parent chooses the topic to practise on the Теми screen.
