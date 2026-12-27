# Български език, V–XII клас — plan (grades V, VI and VIII so far)

Owner: Vassil (final reviewer). Same rules as `subjects/bel/PLAN.md` (generated items, unlock rule, mastery, lesson
composer, "extend by data") and `CLAUDE.md`. This file holds only what is different for the high-school grades.

## Grade V (added 2026-12-27) ✅ draft

All 16 topics of `up_v_bge.pdf` (curriculum `grade-5.yaml`, 25 skills) plus the plan of a text from the communication
hours; 8 lessons (`lessons/g5-*.md`, topics 1–2, 3–4, 5–6, 7–8, 9 and 14, 10–11, 12–13, 15–16). Content in
`content/g5_*.yaml` (общуване, текстове, лексика, морфеми и правопис, части на речта, местоимения, глаголи, части на
изречението); the text kinds reuse the fragments of `science.yaml`. Games in `js/games/grade5.js` (Речева ситуация,
Речев етикет, Логическо ударение, Тема и план, Подреди плана, Значение на думата, Граматично значение, Морфеми, Част на
речта, Какво е местоимението, Лице и число, Спрежение, Част на изречението, Пълен или кратък член) and grade-V modes in
the grade-VI games with the same id (Намери думите, Подреди, Как се пише, Вярно или не, Грешната дума, Правилната форма,
Глаголни форми, Глаголно време, Кое време подхожда, Вид текст); `games/index.js` merges games with the same id. Every
grade-V skill has ≥ 3 games. Grade VI now builds on grade V (its first skills require grade-V skills; описание,
повествование, разсъждение moved to grade V). Not done: dialogue, introducing oneself and the answer to a life question —
they need a teacher. Doubts: REVIEW.md, section "Grade V".

## Grade VI (added 2026-12-27) ✅ draft

All 15 topics of `up_vi_bge.pdf` (curriculum `grade-6.yaml`, 19 skills), 8 lessons (`lessons/g6-*.md`), content in
`pronouns.yaml`, `ya.yaml`, `verbs.yaml`, `wordclass.yaml`, `science.yaml` and new sentences in `simple.yaml`
(междуметия, еднородни части with `hom`). Games in `js/games/grade6.js` (Теза, аргумент, извод; Вид текст; Урочна
статия; Заглавие и теза; За какво е; Род и число; Правилната форма; Я или е; Глаголни форми; Глаголно време; Кое
време подхожда; Каква е думата; Със съюз или без; Намери думите; Подреди; Как се пише; Вярно или не; Грешната дума)
plus the comma games for еднородни части, междуметия and the compound sentence. Every grade-VI skill has ≥ 3 games.
Not done: the communication topics (отговор на научен въпрос, обява и покана) — they need a teacher. Doubts: REVIEW.md.

## 0. Goal and scope (grade VIII)

- **Now:** the language component ("компонент Български език") of grade VIII, **first term** (първи срок), plus the
  complex sentence and its punctuation, which the owner asked for now (in the programme it is topic 9, usually taught
  in the second term).
- **Not now:** literature (a later phase, its own programme `up_viii_lit.pdf`); the second-term topics 7 (залог) and
  8 (вид и време); speaking and writing tasks that need a teacher (публично изказване, есе) beyond their language rules.
- **Later:** grade VIII second term, then IX–X (and XI–XII), each as a data change plus new games only when needed.
- **Player:** a 14-year-old who reads the lesson on a topic, then practises; or a parent who picks a topic before a test.

Why a subject of its own (`subjects/bel-high/`) and not grade 8 inside `subjects/bel/`:
the grades I–III subject is built on a word bank of child vocabulary and on child games; grade VIII is built on
sentences, short texts and rules, and its player is a teenager. The shell, the engine and the item kinds stay shared.
The landing page shows it as its own tile. (Owner may decide otherwise; moving the folder is cheap.)

## 1. Sources

| Source | File | URL |
|---|---|---|
| Учебна програма по БЕЛ за VIII клас, компонент Български език (2023) | `subjects/bel/sources/up_viii_bge.pdf` → here `sources/` | https://www.mon.bg/nfs/2023/11/up_viii_bge.pdf |
| Примерно годишно разпределение (a school's, БГ Учебник) — only to see what falls in the first term | not stored | portfolio.contipso.com (search "Razpredelenie-BEL-8klas") |
| БАН, ИБЕ: „Принципи и правила на правописа и пунктуацията“ (the rules part of the Нов/Официален правописен речник) | not stored (copyrighted) | the owner checks against his own copy of the Официален правописен речник |

What the programme gives: 9 topics with expected results and new terms, no term split. Sample year plans put
topics 1–6 in the first term (with a review of grade VII at the start), topics 7–9 in the second.
Our rule texts in the lessons are **our own wording** of the БАН rules, not copies.

## 2. Phases and state

### Phase 1 — curriculum ✅ draft
`curriculum/grade-8.yaml`: topics t1–t6 and t9 (programme numbering kept), every skill with exact quote and page.
Grade-VII terms the skills need (подчинено изречение, обособена част …) are listed with `official: false` and
"VII клас" in the definition. Check: `python shared/tools/curriculum.py subjects/bel-high`.

### State (2026-12-14)
Done: curriculum; topic 9 (сложно изречение и пунктуация) end to end — 162 + 35 sentences, 27 comma rules, lesson,
9 games, tests; per-skill practice (one textbook lesson at a time); the shared lesson reader. Next: content, games and
lessons for topics 1–6 (their lesson files are placeholders now). Doubts: `REVIEW.md`.

### Phase 2 — content (draft, `verified: false` everywhere; topics 1–6 not written yet)
Hand-made data in `content/*.yaml`, checked by `tools/build.py`:
- `sentences.yaml` — complex sentences: kind (съчинено / съставно / смесено), clauses (type, subtype, conjunction),
  and **every comma decision** (`gaps`: the word after the gap, comma yes/no, rule id). The build checks that the text
  has a comma before that word exactly when `comma: true`.
- `punctuation.yaml` — the rules (id, short text, example), used by the lessons' wording and the feedback.
- `simple.yaml` — simple sentences for the review of grade VII punctuation (обръщение, еднородни, обособени,
  вметнати, въвеждащи думи) with the same `gaps` format.
- `norms.yaml` — right/wrong pairs with the norm they break (правописна, граматична, лексикална, пунктуационна,
  правоговорна); and non-literary words with their literary form.
- `styles.yaml` — the five functional styles (sphere, function, genres, features) and short texts written for us.
- `figures.yaml` — sentences with a figure of speech (художествен стил).
- `lexis.yaml` — genus/species trees (родово/видово понятие) and cause/effect pairs with connectors.
- `phrases.yaml` — phraseological units: meaning, origin, example, and a free combination with the same words.
- `etiquette.yaml` — e-mail formulas by register, netiquette statements, e-mails with mistakes.

### Phase 3 — lessons (theory): topic 9 drafted, topics 1–6 placeholders
One Markdown lesson per topic in `lessons/` (named in the topic: `lesson:`), read in the app before practising and
printable. Each lesson: what to know, rules with examples, typical mistakes, a short self-check. Front matter
`verified: false` until the owner reads it.
Shared change: topics may carry `lesson`; the topic card gets a "Урок" button and the shell a lesson reader
(`#/lesson/<topic>`), using the shared Markdown reader (which learns simple tables).

### Phase 4 — games: topic 9 done (Запетаите, Запетая или не, Къде е грешката, Колко запетаи, На кои места, Вид изречение, Подчиненото, Съюзите, Подреди)
New shared item kind **`commas`**: a sentence without commas, the child taps the gaps where a comma goes.
Games (each skill ≥ 3 where the data allows; exceptions listed in the tests):

| Game | What the student does | Skills |
|---|---|---|
| Запетаите | put all commas in a sentence | punctuation of simple, compound, complex, mixed sentences |
| Запетая или не | one marked gap: comma or not, then the rule | same |
| Вид изречение | съчинено / съставно / смесено; type of the coordinating link | t9 |
| Подчиненото | type of the subordinate clause (and of the adverbial one) | t9 |
| Свържи | pick the conjunction for a given meaning (cause, purpose, concession …) | t9, t5 cause/effect |
| Норми | which sentence is right; which norm is broken; literary form of a word | t1 |
| Стилове | which style a text/genre belongs to; features of a style; sort genres | t2–t4 |
| Ловец | tap the colloquial words in a dialogue; tap the error | t1, t3 |
| Фигури | which figure of speech | t4 |
| Родово и видово | the genus of a group, odd one out, groups puzzle | t5 |
| Фразеологизми | meaning, origin, free or phraseological, missing word | t5 |
| Нетикет | formula for the addressee, true/false rules, find the mistakes in an e-mail | t6 |

### Phase 5 — UI
- Grades in the profile go to XII; a subject offers only its own grades.
- The subject theme (`css/theme.css`) is calmer and less childish (no change to shared colours).

## 3. Tests
`python -m pytest subjects/bel-high/tests` (curriculum, content, comma gaps match the text, lessons exist),
`node --test subjects/bel-high/tests/js/*.test.mjs` (1,000 items per game and skill, one right answer, distinct
options, the term rule for the grade-VIII terms, the `commas` answers match the sentence).

## 4. Ask the owner, do not decide alone
- every sentence, rule wording, lesson and example (`verified`);
- the punctuation rules where the БАН rules leave room (e.g. как as conjunction vs. adverb, въвеждащи думи);
- whether to keep a separate subject or fold grade VIII into `subjects/bel/`;
- what the second term needs first (залог, вид и време; есе; електронно писмо).
