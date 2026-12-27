# Български език (гимназия) — for the owner to check

Everything in `content/` and `lessons/` is drafted by the agent and has `verified: false`. Only verified entries go
into a release build (`python subjects/bel-high/tools/build.py` without `--draft`).

## Curriculum (`curriculum/grade-8.yaml`)
- Topic 2 is quoted only as "Функционални стилове" and topic 9 from the short presentation on page 1: the content table
  splits both titles over several lines and columns, so the quote check cannot find the whole title there.
- Topic 9 is in the first term because the owner asked for it; the programme has no term split.
- Skill order in topic 9 follows the textbook's "Синтаксис" chapter (lessons 19–24): преговор, определително,
  допълнително, обстоятелствено, подложно, смесено.
- The grade-VII terms (сложно съчинено / съставно / смесено изречение, подчинено изречение) are listed with
  `official: false`: they are not new in VIII, but the skills need them.
- `g8.syn.compound` hangs on "Използва уместно различни синтактични конструкции…": the VIII programme does not name
  the compound sentence; it is a review of VII.

## Punctuation rules (`content/punctuation.yaml`) — check against the Официален правописен речник
Our wording follows the БАН rules („Принципи и правила на правописа и пунктуацията“) and the textbook's exercises.
Points where sources differ, and what the data does now:
1. **Уточняваща дума пред подчинителния съюз** (едва, чак, само, тъкмо, веднага, даже, не): **no comma at all**
   (`adv_particle`). The БАН rules and the textbook's own tests (p. 117 №6, p. 118 №2 and №5, p. 119 №7) agree.
   Some answer keys found online put the comma before the particle („…, чак когато…“); we do not.
2. **Едносричен съчинителен съюз + подчинителен съюз** („но ако“, „и когато“, „а защото“): no comma between them
   (`coord_sub`). From the textbook (p. 116 №1) and M. Янакиев; the БАН rules do not mention it.
3. **Два подчинителни съюза един до друг** („че ако“, „защото докато“): sources differ (Янакиев: no comma). The data
   has **no** such sentence until the owner decides.
4. **Съчинителен съюз + вметнат израз** („но от една страна,…“ or „но, от една страна,…“): the БАН rules say usually no
   comma after the conjunction, Янакиев says a comma. The data has **no** such sentence until the owner decides.
5. **Затваряща запетая пред „и“** after a subordinate clause with an opening comma: written (`rel`, `adv`, `obj_che`).
   After a clause without an opening comma (въпросителна дума, „да“) the data has no example: unclear.
6. **„как“** as conjunction vs. adverb before a допълнително изречение: left out of the exercises and the lesson.
7. **„затова“, „ето защо“**: grammars differ on whether they lead a subordinate clause; left out.
8. **„да“ for purpose without „за“** („Отидох да взема книга“): left out.
9. Въвеждащи думи (вероятно, може би, значи…) without a comma; „например“ and „за съжаление“ left out.

## Sentences
- 162 complex and 35 simple sentences, written for TeachMe (none copied from the textbook). Every comma decision has a
  rule; the build checks text and rules against each other, not whether the rule is the right one.
- Sentence types are chosen to be clear; borderline cases (определително with „където/когато“, „Каквото посееш…“)
  are avoided.

## Notes on the owner's answer keys (desktop, „New folder (2)“) — not used in the app
These keys look machine-made; some answers contradict the textbook's own rule in item 1 above:
- Синтаксис, проверка p. 118 №2: the key says Г; Г has three mistakes (запетаи before and after „чак“, none after
  „стъмни“). **А** has exactly two (none before „без да“, none after „мърда“).
- p. 118–119 №5: the key says Г, but Г has a comma between „само“ and „защото“. **А** has no mistake.
- p. 117 №6: the key says Б (and describes a comma that is not in the printed sentence); Б has three mistakes.
  **В** has two (the comma after „но“, the missing one after „термини“).
- p. 116 №3 (Кая): the key keeps „но, докато“; by the textbook's rule in item 2 it is „но докато“.
- The owner's own test (`test-bel-8-klas-punktuacia.md`): №4 and part II sentence 5 expect a comma before the
  уточняваща дума („…, веднага щом…“, „…, чак след като…“). By item 1 there is no comma there, so in №4 all four
  options have a mistake.

## Grade V (added 2026-12-27)

Source: `up_v_bge.pdf` (mon.bg, nfs/2023/11). All 16 topics, 25 skills, 8 lessons. Everything is `verified: false`.
- **Where:** grade V is in this subject (now "Български език · V–XII клас") like grade VI. Words the child knows from
  grades III–IV (подлог, сказуемо, корен, представка, наставка, окончание, неударена гласна) are defined here with
  `official: false` and have no term pattern, so the games may use them.
- **Plan of a text** (`g5.text.plan`) is a skill although it is in the communication hours (page 7): ordering and
  completing a plan can be checked. Dialogue, introducing oneself and the answer to a life question are `excluded`.
- **Подвижно Ъ** (`content/g5_morph.yaml`, `moving`): I did not state the rule with counting consonants; the lesson and
  the games say "пишем, както изговаряме, сверяваме двете форми" (връх — върхове). Please give the exact wording of
  the rule you want, and check the five pairs.
- **Непостоянно Ъ**: only adjectives -ък/-ър → -ка/-ра (сладък — сладка, добър — добра). Nouns (вятър — ветрове, огън —
  огньове) are left out because they mix in other changes.
- **Морфеми** (`words`): please check every split, above all учителка (уч-ител-к-а), читалище (чит-алищ-е),
  съученик (съ-уч-еник), градинар (град-ин-ар). The game asks only for one morpheme at a time and never for a
  suffix written with a hyphen (тел-к).
- **Word families**: the "odd" words (водач, горещ, солист, морков, снимка, писък, учтив, лято) — check that you agree
  they are another root for a grade-V child.
- **Неударени гласни** (`vowels`): the check words (глава — глави, страна — страни, рамене — рамо, река — реки,
  метла — мета) — please confirm the stress.
- **Глаголи** (`g5_verbs.yaml`): 20 verbs with aorist, imperfect and both participles. Third conjugation and вървя,
  седя have forms that sound the same in both tenses; the games skip them where the answer would be ambiguous. The
  imperfect participle plural with е (четял — четели) is asked only for verbs with -ял (чета, плета, вървя, седя).
  The term „променливо я“ is a grade-VI term, so grade V says only "я се променя в е".
- **Етикет и официално общуване** (`g5_comm.yaml`): the wrong formulas include slang (Мерси, бе!; Сори) on purpose.
  „книжовни думи“ was replaced by „подбрани думи“ (книжовен език is a grade-VIII term).
- **Логическо ударение**: one stressed word per question; for phrases (Нова година) the question was changed.
- **Членуване**: the rule "пълен член, когато е подлог" with the check "той / него". Proper names and neuter nouns
  are left out of the article game.
- **Lexis**: homonyms (кола, бор, град, рак, мина, лама, брак) — „мина“ на молив and „брак“ (негодна стока) please check;
  synonym groups were cut to pairs where the third word was doubtful.

## Grade VI (added 2026-12-27)

Source: `up_vi_bge.pdf` (mon.bg, nfs/2023/11). All 15 topics, 19 skills, 8 lessons (some topics share a lesson:
1–2, 3–6, 8–9, 10–12). The 17 hours on communication (отговор на научен въпрос, обява и покана) are under `excluded`:
the student writes a text of their own and a teacher checks it.
- **Where:** grade VI is in this subject (now "Български език · V–XII клас"), not in `subjects/bel/`: like grade VIII
  it is built on sentences, short texts and rules. Moving it is cheap if you prefer otherwise.
- **„сложно съчинено изречение“** is a new term of grade VI (the grade-VIII file called it grade VII). It is now defined
  in `grade-6.yaml`; `g8.syn.compound` requires `g6.syn.compound`, and `g8.punct.simple` requires
  `g6.syn.homogeneous` (the comma rules of the simple sentence speak of съюз, междуметие, еднородни части).
- **Pronouns** (`content/pronouns.yaml`): the groups (за лице или предмет, за признак, за притежание, за количество,
  място, време, начин, причина) and which words belong to each kind. Doubtful: „какво“ is left out (pronoun for a thing
  and neuter of „какъв“); „нищо“ and „нещо“ are under "за лице или предмет"; „толкова“ as показателно.
- **Променливо Я** (`content/ya.yaml`): 34 pairs and 8 exceptions. The only exceptions used are the verb forms
  -яхме/-яхте (видяхме, бяхте). Please check the "why" of each pair (next syllable or unstressed), e.g. хлебар,
  брегове, места, седя as "unstressed".
- **Verb forms** (`content/verbs.yaml`): сегашно деятелно причастие only of verbs whose form I am sure of (четящ,
  пишещ, вървящ, ходещ…); wrong forms in the games are made with a prefix (прочетящ, напишейки) — the rule "only of
  несвършен вид". Please check all present forms and participles, and the 12 sentences for choosing a tense.
- **Съюз, междуметие, частица** (`content/wordclass.yaml`): words that are also another part of speech (да, дали, като,
  когато, пък, нито) are left out of the games on purpose. „уж“ and „ще“ as частици.
- **Научен текст** (`content/science.yaml`): 8 short texts written for TeachMe (thesis, three arguments, conclusion),
  17 fragments for описание/повествование/разсъждение, 12 sentences with terms. Facts to check: кирилицата (края на IX
  век, Преслав, над 250 милиона), Дунав — граница с Румъния.
- **New comma rule** `homog_rep`: comma before the second of repeated conjunctions between homogeneous parts.
