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

## Skills with fewer than 40 different items

A small idea or a small closed set (listed in `tests/js/games.test.mjs`, `FEW_ITEMS`): kinds of lines, angles and
triangles, the three shapes, the 12 round hours, the facts within 5, the properties of + and ·, zero, century and second.

## Not built yet (see PLAN.md)

Колонка with carry cells typed digit by digit; Решен пример with fading gaps; the bar model built by dragging (now the
child chooses the right one of three); pictures fading with the level; the written sheets for paper (PLAN.md §4).
