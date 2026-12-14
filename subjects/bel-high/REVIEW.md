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
