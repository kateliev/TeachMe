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

## Skills with fewer than 40 different items

A small idea or a small closed set (listed in `tests/js/games.test.mjs`, `FEW_ITEMS`): kinds of lines, angles and
triangles, the three shapes, the 12 round hours, the facts within 5, the properties of + and ·, zero, century and second.

## Not built yet (see PLAN.md)

Колонка with carry cells typed digit by digit; Решен пример with fading gaps; the bar model built by dragging (now the
child chooses the right one of three); pictures fading with the level; the written sheets for paper (PLAN.md §4).
