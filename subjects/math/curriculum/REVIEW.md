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

## Grade IV (added 2026-12-27)

1. **Topics:** the summary on page 1 says "шест теми" but names seven; all seven are in `grade-4.yaml` (`g4.t1`–`g4.t7`).
2. **Skills (24)** from the expected results (p. 2) and the content table (pp. 3–5). Left out, with the reason under
   `excluded:`: drawing with compasses and protractor, composing word problems, explaining results, collecting data,
   the electronic calculator. The new term **калкулатор** is therefore not defined.
3. **Terms not in "Нови понятия"**, marked `official: false`: римска цифра, център на окръжност, радиус (the programme
   names центъра и радиуса as elements of the circle, but not as new terms).
4. **Ranges:** numbers to 1 000 000; × and ÷ by one-digit numbers 2–9 for 3- to 5-digit numbers, by two-digit numbers
   11–99; no remainders. Unknown subtrahend and divisor to 100 000. Roman numerals only 1–20, 50 and 100 (as the
   programme says). Are remainders in ÷ part of grade IV in the textbooks?
5. **Numbers in words** (`numberWords` in `js/games/grade4.js`): abstract numbers are read in the neuter (двадесет и
   едно), thousands in the feminine (двадесет и една хиляди), millions in the masculine (два милиона); "и" stands
   before the last part of each group and before the last group when it is one word (двадесет и пет хиляди и
   триста). Please check a few dozen items in the game "Строител".
6. **Area units:** the conversions shown are between neighbours only (кв. см ↔ кв. мм, кв. дм ↔ кв. см, кв. м ↔ кв. дм,
   дка ↔ кв. м, кв. км ↔ дка). Is 1 кв. км = 1000 дка at the right level, or only up to the декар?
7. **Solids:** the drawings are simple oblique views with dashed hidden edges. Hard-to-see parts (the back edges) count
   in "Колко ръба има кубът?" (12). The game "търкаля се / не се търкаля" sorts by curved surface.
8. **The protractor** in the games has one scale (0 on the right). The hint for the classic mistake (reading the other
   scale: 180° − x) appears when the child types that value.
9. **Prerequisites added because of the items' words:** `g4.geo.circle` needs `g1.meas.measure_segment` (сантиметър).

## Grade V (added 2026-12-27)

Source: `up_v_math.pdf` (mon.bg, nfs/2023/11). 39 skills in the five topics; every quote checked by the tool.
- **Logic and statistics** have no topic of their own in the programme (only expected results on pages 1–2): the
  logic skill is under topic 1 (statements about divisibility), the tables and charts under topic 3 (where the
  programme lists them). Please confirm.
- **„просто и съставно число“** is quoted from the column of new terms (page 3) — there is no sentence of its own.
- **Areas of figures** are split in two skills (успоредник и ромб; триъгълник и трапец) with the same quote.
- **Terms moved from grade VI**: съждение, отрицание на съждение, степен, просто число, прост множител, десетична
  дроб, процент, обикновена дроб, диаграма, развивка, лице на повърхнина, обем. The grade-VI definitions of обем and
  лице на повърхнина (with prisms and cylinders) were replaced by the simpler grade-V ones.
- `excluded`: interpreting a model result in words, „следва“ and „еквивалентност“, open everyday cases.

## Grade VI (added 2026-12-27)

The app has no grade V yet; grade VI follows grade IV.

1. **Source:** `up_vi_math.pdf` (mon.bg, nfs/2023/11). Topics `g6.t1`–`g6.t6` as in the content table: Рационални
   числа, Степенуване, Уравнения, Пропорции, Елементи от вероятности и статистика, Геометрични фигури и тела.
2. **Areas:** grade VI names its areas differently (Числа. Алгебра; Фигури и тела; Функции. Измерване; Логически знания;
   Елементи от вероятности и статистика; Моделиране). `tools/build.py` has them as `AREAS_6`.
3. **Skills (33)** from the content table (pp. 3–6) and the expected results (pp. 1–2). Left out, under `excluded:`:
   explaining a result in words, collecting data, "ако…, то…", "следва", "еквивалентност" (no game yet).
4. **Grade-V words** the items use are defined with `official: false` and "(V клас)": дроб, десетична дроб, процент,
   просто число, обем; and words the programme uses without listing them (уравнение, корен, хипотенуза, катет,
   множество, сечение, обединение, вероятност, средноаритметично, призма, развивка …). Please read the definitions.
5. **Prerequisites:** `g6.rat.numbers` requires 19 skills of grades I–IV. Together with what they require they name
   every term of grades I–IV, so the grade-VI items may use any earlier word (произведение, обиколка, градус …). For a
   child in grade VI these skills are known anyway. `g6.geo.polygon` requires `g6.rat.numbers` (the topics come in
   order). Is this the right way, or should grade VI get a "base terms" list instead?
6. **Ranges** (`params`): integers mostly −30…30; decimals with one digit in ±; fractions only in comparing and powers.
   Powers up to 100 000. Pythagorean triples up to 60. Circle and solids with π as a coefficient ("10π см"), and the
   circumference also with π ≈ 3,14.
7. **The number pad** has a ± key (and a decimal comma where the answer may be a decimal) for every grade-VI number
   item, also where the answer is positive, so that the pad does not give the sign away.
8. **Quadrants** are numbered I–IV anticlockwise from the upper right. **Symmetric points:** spoken of as "спрямо
   абсцисната ос / ординатната ос / координатното начало".
9. **Probability** is written as a reduced fraction ("1/2"), 0 for impossible and 1 for certain events.
