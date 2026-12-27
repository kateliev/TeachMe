# Curriculum — points for the owner to check

Sources: the 2023 MON programmes for I, II and III grade, downloaded from mon.bg on 2026-12-09
into `sources/` (PDFs are not committed; `sources/*.txt` are their text dumps).
`python shared/tools/curriculum.py subjects/bel` checks that every quote is on the page it names.

Result: 80 skills (I: 22, II: 32, III: 26). Each one has an exact quote and page.
Lines that the game does not train are listed under `excluded:` in each grade file, with the reason.

## Decisions to confirm

0. **Topics** (`topics:` in each grade file): the topic column of the programme's content table ("Езиково обучение"),
   with the exact names: grade I — Звуковете и буквите в българския език, Дума и изречение, Текст и общуване;
   grade II — Гласните и съгласните звукове…, Думата като част на речта, Думата като речникова единица, Изречението
   като езикова единица; grade III — Звуков състав на думата, Строеж на думата, Части на речта…, Думата и
   речниковото й значение, Видове изречения по цел на изказване…. Topics with no skill in the app (Текст и общуване
   in grades II–III, Създаване на текстове, literature) are left out. Which topic a skill belongs to is my reading of
   the table; please check, for example `g1.syll.hyphenation` ("Пренася правилно части от думи") is under "Текст и
   общуване" in the programme, and the adjective degrees in grade III are under "Части на речта…".

1. **One programme line → several skills.** "Пише правилно в думи й, йо, ьо, щ, я, ю, дж, дз." (I, p. 6)
   is split into 4 skills: `y_short`, `yo_yo`, `ya_yu_sht`, `dzh_dz`. The same is done for
   "вида, рода и числото" (II → `noun.gender`, `noun.number`; "вида" is `noun.proper_common`),
   for the -нн- / по- line (III → `adj.degree_spelling`, `adj.double_n`) and for vowels/consonants
   in III (`spell.unstressed_vowels`, `spell.consonants_middle`).
2. **Terms that are not in "Нови понятия" but the games need them**, marked `official: false`:
   ударение, род, число, точка, въпросителен знак (II), лице (III). They come from the programme
   text ("знака за ударение", "рода и числото", "лице и число"). Are these acceptable in the
   question text from grade II / III on?
3. **удивителен знак** is a new term only in III, but grade I already has
   "Разпознава препинателните знаци за край на изречение – точка, въпросителен и удивителен."
   So grade-I items name „точка“ and „въпросителен знак“ (see 11) but show `!` without its name.
4. **Grade I sentence purpose.** The I-grade programme talks about "различни по цел на изказване
   изречения", and the intro names съобщително and въпросително, but these terms are new only in II.
   Grade-I items therefore ask "Кое изречение пита?" without the terms.
5. **Grade I definitions.** The programme says that new terms in I grade are not defined, only used.
   The grade-I `definition_bg` texts are short explanations with an example. Please read them all.
6. **Skills I added from the content table** (not in the expected results): в/във, с/със (I);
   главна буква за собствени имена (I); проверка чрез други думи (I); видове общуване (I);
   пишем отделно предлози, частици и кратки местоимения (II); правоговор на глаголи, съществителни и
   прилагателни с изпадащ гласен (II); с и т пред звучни (III); учтивото Вие (III).
7. **Order** inside a grade follows the content table top to bottom. Two exceptions:
   `g1.syll.hyphenation` (the table puts it under "Текст и общуване", I moved it right after syllables)
   and `g2.pos.three_parts` (a summary skill from the expected results, put after the three parts of speech).
8. **Blocked:** `g1.letter.print_hand` needs a handwritten (ръкописен) Bulgarian font. You choose it.
9. **Prerequisites** (`requires`) are my judgement. The most important chains:
   срички → ударена сричка → неударени гласни (II) → неударени гласни (III);
   звучни/беззвучни → в края на думата → пред беззвучна → съгласни в средата (III) → група съгласни;
   корен → представка и корен → представки; корен → сродни думи → проверка чрез сродни думи.

10. **Base words.** The rule "an item uses only terms of unlocked skills" is checked by the tests on the
    question, the feedback and the basket labels of every generated item. Five grade-I words are
    treated as known from the first weeks, before any skill names them: **дума, буква, звук, изречение,
    главна буква** (`BASE_TERMS` in `js/terms.js`). Everything else must be unlocked.
11. **точка** and **въпросителен знак** are attached to `g1.punct.end_marks` (grade I), because that
    programme line names them. **удивителен знак** stays a grade-III term (see 3).
12. `g3.pron.usage` also requires `g2.noun.gender`: to replace a noun with той/тя/то the child needs its gender.

## Grammar points where I am not sure

- **"изпада гласен -ъ, - а" (II, p. 6).** Examples for -ъ are clear (метър → метри, театър → театри,
  ъгъл → ъгли). I could not think of a good child-level noun with a dropped **-а**. Which words
  do the textbooks use?
- **Syllables vs. line breaks.** For "Срички" the game accepts every break that the hyphenation rules
  allow (a consonant group between vowels can be split anywhere). The shown "school" split puts a
  sonorant (р, л, м, н, й) at the end of the syllable (пар-че, май-ка) and other consonant groups at
  the start of the next one (се-стра). Does this match what the textbooks teach?
- **Hyphenation rules used** (ОПР 2012, as I know them): no single letter on a line; дж/дз as one sound
  are not split; й stays with the vowel before it (май-ка, not ма-йка); ьо stays with the consonant
  before it. Splitting at a prefix boundary (раз-каз) is allowed. Please confirm.

## Interface: fonts, style, name (your choice)

- **Fonts:** Sofia Sans (as on the rest of the site) with `lang="bg"`, so the Bulgarian letterforms are on
  everywhere: т looks like m, д like g. This includes the grade-I letter games. Do the grade-I textbooks use these
  forms for printed letters? If not, the grade-I letter items could drop `lang="bg"` so the font shows its default forms.
  The combining stress mark (U+0301) renders well in Sofia Sans.
- **Handwritten letters** (`g1.letter.print_hand`): needs a font with Bulgarian handwritten forms. Blocked until you pick one.
- **Style:** Material Design 3 (as you asked), seed colour teal #006A6A, light and dark themes, external CSS only:
  `shared/css/m3.css` (tokens and components) and `shared/css/app.css` (screens). A subject re-colours itself in its own `css/theme.css`.
- **Name:** the working title is „Български език · I–III клас“ (`i18n/bg/ui.json`, `subject.title`).
- **Home:** since 2026-12-10 the game lives in the TeachMe repository as the first subject (`subjects/bel/`);
  CSS, engine and app shell are shared in `shared/` for the next subjects.

## Grade IV (added 2026-12-27)

1. **Skills (31)** in the six topics of the content table (pp. 5–7). Left out under `excluded:`: pronunciation
   (книжовен изговор), the explanatory dictionary, word order, oral speech, writing texts and messages.
2. **Two skills come from the activities on page 10, not from the expected results:** ър/ръ, ъл/лъ and -ство/-стн/-здн
   (`g4.spell.er_el`, `g4.spell.stv`). The programme lists them as "прилагане на начини за проверка". Keep them?
3. **The rule for ър/ръ, ъл/лъ.** I did not find a simple rule without exceptions (глътка), so the games do not state
   a rule: they show the word next to another form (връх — върхове, кръв — кървав). Which rule do the textbooks teach?
4. **Твърди и меки съгласни:** the games call a consonant soft when я, ю or ьо follows it, and hard before а, ъ, о, у,
   е, и. Is this the textbook's view (the consonants before е and и)?
5. **Simple and complex sentences:** "колкото сказуеми, толкова прости изречения". To avoid a conflict with later
   grades, there are no sentences with two predicates of one subject (Той чете и пише). A few predicates are „е“ + an
   adjective (Небето е синьо: сказуемо „е синьо“). Is this how the textbooks show the predicate in grade IV?
6. **Terms not in "Нови понятия"**, marked `official: false`: съюз, запетая, пряка реч, непряка реч.
7. **Пряка реч** is written in the games after a colon in quotes („…“), not on a new line with a dash. Do the textbooks
   use both?
8. **Пълен и кратък член:** full = -ът/-ят, short = -а/-я; the check is "той": if той fits the place, the full article.
   The sentences are frames (`article_frames` in `lexicon/grade4.yaml`) filled with masculine nouns from the bank.
9. **Prerequisites added because of the items' words:** `g4.morph.compound` needs `g1.phon.vowel_consonant` (гласна).
10. **New game types**, because no old one fits: „Разбор на изречението“ (tap the subject, the predicates, the
    conjunction, the place of a comma), „Вчера, днес, утре“ (tenses), „Работа с текст“ (direct speech, ordering a text).

### НВО IV клас (added 2026-12-27)

Source: „Модел на НВО по БЕЛ в IV клас за учебната 2026 – 2027 година“, МОН, 21.09.2026,
https://www.mon.bg/nfs/2026/09/nvo_4kl_bel_model-2026-rr-21092026.pdf (saved as `sources/nvo_iv_bel_model_2027.pdf`
and `.txt`). The test has 25 tasks: 13 language tasks, 11 literature tasks (reading comprehension), 1 creative task.
Part 3 of the model lists what the language tasks check. The 17 grade-IV skills with `nvo: true`, line by line:

| Line of the model (part 3, „Езикови задачи“) | Skills tagged `nvo: true` |
|---|---|
| Прилагане на правописни правила за гласни и за съгласни звукове в различни фонетични позиции | `g4.spell.soft_marks`, `g4.spell.er_el`, `g4.spell.stv`, `g4.num.spelling`, `g4.verb.endings` |
| Разпознаване на представка | — (grade III: `g3.morph.prefix_root`, see 3 below) |
| Образуване на нови думи с изучените морфеми | `g4.morph.compound_make` |
| Разпознаване на части на речта … и определяне на граматическите им признаци | `g4.verb.person_number`, `g4.verb.first_person`, `g4.verb.tense`, `g4.num.numeral`, `g4.num.kinds`, `g4.pos.usage`, `g4.noun.article` |
| Разграничаване на пряко значение от преносно значение на думата | — (grade III: `g3.lex.literal_figurative`) |
| Разграничаване на просто изречение от сложно изречение | `g4.syn.simple_complex`, `g4.syn.clause_count` |
| Образуване на различни по цел на изказване и по състав изречения | `g4.syn.transform` (по цел: grade III, see 3) |
| Редактиране на чужд текст | `g4.text.edit` |
| Практическо прилагане на правила за общуване в интернет и чрез електронни средства | — (excluded in grade IV: writing messages) |

The НВО lesson („Като на НВО“ on the home screen of a grade-IV profile, `js/games/nvo.js`) draws 12 items only from
the open skills with `nvo: true`, the weaker ones more often. Its formats: closed questions with options А) Б) В) Г);
„В кой ред всички думи са написани правилно?“; a short text from the bank with 1–3 spelling mistakes to find (the
editing task: the model's sample text is all spelling mistakes); and the choice items (3 or more options) and
"find the mistake" items of the other games of the skill. No item of a real test is copied. Points to check:

1. **The tags are my reading of the model.** Doubtful ones: `g4.verb.first_person` (аз чета / аз мисля: a usage norm
   more than a grammatical feature), `g4.noun.article` (the model does not name the article; I counted it as a
   grammatical feature of the noun and a basic norm), `g4.morph.compound_make` (are compound words among
   "изучените морфеми"?). Remove the tag where you disagree.
2. **Not tagged, though near the exam:** `g4.spell.compound` (сложни думи: the linking о/е is a vowel, but the rule is
   about word formation), `g4.spell.clitics` (writing apart, not a sound rule), `g4.punct.complex_comma` (the model
   names no punctuation; but the editing text could have commas), `g4.syn.subject`, `g4.syn.predicate` (needed for
   простото и сложното изречение, but not named), `g4.verb.tense_use`, `g4.text.direct_speech`, `g4.lex.antonyms*`.
   Tag any of them and the lesson takes them at once.
3. **Grades I–III.** The exam checks the whole stage (I–IV): представка, пряко/преносно значение, изречения по цел,
   неударени гласни, звучни/беззвучни съгласни. Only grade-IV skills are tagged now (the task was grade IV). The lesson
   code takes any skill with `nvo: true`, so tagging e.g. `g3.morph.prefix_root`, `g3.lex.literal_figurative`,
   `g3.sent.four_types`, `g3.spell.unstressed_vowels`, `g2.spell.*` would add them; the test that the НВО skills are
   grade IV (`generators.test.mjs`) would then need to change. Shall I tag them?
4. **Out of the app:** the 11 literature tasks (reading a longer text, epithets, comparisons, own comments), the
   creative task (3–7 sentences), the short written answers. The app has no free typing; its closed questions stand
   in for them.
5. **Editing items with articles:** a masculine noun after a numeral (три часа) is a count form, not a short article;
   the generator skips nouns after два … десет, няколко, колко. Other count forms may slip through: please look at a few
   editing items for `g4.noun.article`.
6. **Model year.** This is the model for 2026–2027. When МОН publishes a new one, check part 3 again.
