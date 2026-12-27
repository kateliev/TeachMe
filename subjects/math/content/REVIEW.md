# Data — points for the owner to check

Everything in `content/` is drafted by the agent and has `verified: false`. Only data the owner verified goes into a
release build (`python subjects/math/tools/build.py`); the app shows a "Чернова" badge on a draft build (`--draft`).

## To verify

1. **nouns.yaml** (56 nouns): singular, plural, the count form (бройна форма: "5 молива", "колко молива") and gender.
   Male persons (ученик, пътник) use the plural after digits ("5 ученици"); with numbers in words the personal forms
   would be needed (двама, трима …), but the app always writes digits. Please confirm.
2. **names.yaml** (20 first names, 10 + 10).
3. **problems.yaml** (75 templates in 22 kinds). Every text and question. The handout asks for at least 15 templates per
   modelling skill; now there are 3–10 per kind, and every kind can take many nouns. Which situations should be added?
4. **Number realism**: a template does not know that "34 банички" is a lot to eat. Should some nouns get a maximum
   (for example sweets and fruit up to 20)?
5. **units.yaml**: names, symbols, the conversions the programmes name, the month lengths. "ден" and "денонощие" are
   two units (седмица = 7 дни, денонощие = 24 ч).
6. **money.yaml**: euro coins and notes; the pictures are simple generic drawings made in code.
7. **mistakes.yaml**: the 14 hint texts.
8. **Числата до 100 и до 1000 без Строител** (`js/games/calc.js`, `js/games/numbers.js`). In grade III the builder now
   asks only "Колко … има в числото?"; it no longer shows whole numbers to count. These are new in its place:
   - Вярно или не: "След 399 идва 400.", "Преди 400 е 399.", "457 е между 400 и 500." (wrong forms: 300, 390, 401);
     "457 < 475" with the same digits in another order (g2 to_100/compare_100, g3 to_1000/compare_1000).
   - Сортировач: "по-малки от 500" / "по-големи от 500" (g2 compare_100, g3 to_1000/compare_1000).
   Are the wordings right, and are these the slips children really make?
9. **Думичка and Сметка-Думичка, "Как се играе"**: the rules, the examples (лодка/кукла, 5+3=8 / 3+2=5) and the
   colour legend (`i18n/bg/ui.json` of each subject).
10. **Винаги или никога** (`js/games/puzzles.js`, `ASN_STATEMENTS`): 29 statements in 11 skills, each with its answer
    and the reason shown after it. Are they right, clear, and at the level of the skill?
11. **The new puzzle texts**: the instructions of the pyramid, triangle and magic square in the lessons
    (`js/games/puzzles.js`), the rules of Судоку, Неравенства, Пирамида на деня and Кой ще стигне? and the sheet
    `logic` (`i18n/bg/ui.json`). The words "кръгче" and "рамка" in the triangle: are they the school's words?
12. **На око**: a place on the line counts as right when it is at most a twentieth of the line away (0–10 and 0–20: 1,
    0–100: 5, 0–1000: 50). Too strict or too loose for the grade?
13. **Кой ще стигне?**: to 20 with steps 1–3 (grade I), to 30 with 1–4 (II), to 50 with 1–5 (III). The computer plays
    the winning move a little more often after each game the child wins.

## Skills with fewer than 40 different items

A small idea or a small closed set (listed in `tests/js/games.test.mjs`, `FEW_ITEMS`): kinds of lines, angles and
triangles, the three shapes, the 12 round hours, the facts within 5, the properties of + and ·, zero, century and second.

## Not built yet (see PLAN.md)

Колонка with carry cells typed digit by digit; Решен пример with fading gaps; the bar model built by dragging (now the
child chooses the right one of three); pictures fading with the level; the written sheets for paper (PLAN.md §4).

## Grade IV (added 2026-12-27)

- **Big-number templates** (`problems.yaml`, ids `big_…`, `minMax: 10000`): a skill whose numbers go above 1000 uses
  only these, so that no story has "45 678 молива". New nouns for them (`nouns.yaml`, tags `big_…`): посетител, зрител,
  билет, вестник, бутилка, тухла, яйце, фиданка. Please read every text.
- **Area problems:** new kinds `area_rect`, `area_square`, `area_side` (in `js/problems.js` and `tools/build.py`);
  the answer unit „кв. м“. The hint `area_perimeter` (`mistakes.yaml`) answers the area–perimeter mix-up.
- **Change from a purchase** (`price_change`): for big numbers the sum paid is one of the three round sums just above
  the price, so that there is always change.
- **Area units** are in `units.yaml` (`quantity: area`, grade 4).
- Few different items (`FEW_ITEMS`): the circle, the six solids, the parts of a cube.
- **Not built for grade IV yet:** a printable sheet; the calculator line of the programme.

## Grade V (added 2026-12-27)

- **Units** are written in Latin letters from grade V (cm, mm, dm, m, km, cm², m², cm³, dm³, km/h, h, min, kg, €), as
  the programme says. The words of grades I–IV stay in Cyrillic.
- **Mixed numbers** are written „2 1/3“ (with a no-break space); improper results are shown as mixed numbers in the
  choices, and typed as the numerator over the reduced denominator.
- **Word problems** of grade V are frames in `js/games/grade5.js` (НОД, НОК, част от число, процент, скорост, лице,
  повърхнина, обем), not templates of `problems.yaml`. Please read them; prices are in euro.
- **Quadrilaterals on squared paper**: the parallelogram is never a rhombus by chance; the triangle's height may lie
  outside it (the explanation says so).
- **Задачи за движение**: walkers up to 6 km/h, cyclists up to 30 km/h, cars and trains above.

## Grade VI (added 2026-12-27)

The grade-VI items are made in `js/games/grade6.js` (no new YAML): word problems for equations (намислено число,
три последователни числа, „k пъти повече“, обиколка на правоъгълник, билети, възрасти), for proportions (ябълки,
бензин, машина, брашно; работници, скорост, тетрадки), situations for negative numbers (температура, морско равнище,
етаж, точки, цена), experiments for probability (зарче, торба с топчета, карти, монета), the bar charts (книжарница,
паралелки, валежи) and the true/false statements on polygons, circles and solids. Please read a few dozen of each in
the app (topic lessons on the Теми screen). Doubts:
- „Отговорът е правдоподобен“: the wrong answers shown are a negative or a fractional count.
- Real objects for the solids: шестостенен молив as a prism, стъклената пирамида пред Лувъра as a regular pyramid.
