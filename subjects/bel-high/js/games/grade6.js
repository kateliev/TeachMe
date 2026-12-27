/*! TeachMe — Български език (V–XII клас) · grade VI games: scientific text, pronouns, Я/Е, verb forms, function words · PolyForm Noncommercial 1.0.0 */
// Every game names only the terms the child has: a pronoun skill shows only the kinds of pronouns learnt so far, a tense
// skill only the tenses learnt so far (ctx.skills.closure). Item texts come from content/*.yaml and the frames below.
import { choice, pickFree, uniq } from './util.js';
import { bare, vowelSlot } from '../data.js';

// --- names ------------------------------------------------------------------------------------------------------
const KIND = { dem: 'показателно', interr: 'въпросително', rel: 'относително', neg: 'отрицателно', indef: 'неопределително', general: 'обобщително' };
const KINDS_PL = { dem: 'показателни местоимения', interr: 'въпросителни местоимения', rel: 'относителни местоимения', neg: 'отрицателни местоимения',
  indef: 'неопределителни местоимения', general: 'обобщителни местоимения' };
const KIND_SKILL = { dem: 'g6.pron.demonstrative', interr: 'g6.pron.interrogative', rel: 'g6.pron.relative', neg: 'g6.pron.negative',
  indef: 'g6.pron.indefinite', general: 'g6.pron.general' };
const SKILL_KIND = Object.fromEntries(Object.entries(KIND_SKILL).map(([k, v]) => [v, k]));
const GROUP = { person: 'за лице или предмет', quality: 'за признак', possess: 'за притежание', quantity: 'за количество', place: 'за място',
  time: 'за време', manner: 'за начин', cause: 'за причина' };
const GN = { m: 'мъжки род, единствено число', f: 'женски род, единствено число', n: 'среден род, единствено число', pl: 'множествено число' };
const TN = { present: 'сегашно време', future: 'бъдеще време', perfect: 'минало неопределено време', pluperfect: 'минало предварително време',
  future_past: 'бъдеще време в миналото' };
const TENSE_SKILL = { perfect: 'g6.verb.perfect', pluperfect: 'g6.verb.pluperfect', future_past: 'g6.verb.future_past' };
const SKILL_TENSE = Object.fromEntries(Object.entries(TENSE_SKILL).map(([k, v]) => [v, k]));
const WC = { conj: 'съюз', interj: 'междуметие', part: 'частица' };
const WC_PL = { conj: 'съюзите', interj: 'междуметията', part: 'частиците' };
const WC_BIN = { conj: 'съюзи', interj: 'междуметия', part: 'частици' };
const ROLE = { thesis: 'теза', argument: 'аргумент', conclusion: 'извод' };
const TKIND = { description: 'описание', narration: 'повествование', reasoning: 'разсъждение' };

const knows = (ctx, id) => ctx.skills.closure(ctx.skill.id).has(id);
const learntKinds = (ctx) => Object.keys(KIND).filter((k) => knows(ctx, KIND_SKILL[k]));
const learntTenses = (ctx) => ['present', 'future', ...Object.keys(TENSE_SKILL).filter((t) => knows(ctx, TENSE_SKILL[t]))];
const tf = (ctx, question, display, ok, extra = {}) => choice(ctx.rng, ok ? 'Вярно' : 'Невярно', [ok ? 'Невярно' : 'Вярно'], { question, display, ...extra });
const sortItem = (ctx, question, bins, cards, explain, key, words = []) => {
  if (new Set(cards.map((c) => c.text)).size !== cards.length || bins.some((b, i) => !cards.some((c) => c.bin === i))) return null;
  return { kind: 'sort', question, bins, cards: ctx.rng.shuffle(cards), explain, key, words };
};
/** Tap the words of a sentence: tokens as written, `want` the indices to tap. */
const tapItem = (question, text, want, key, explain, words = []) => {
  const tokens = text.split(' ');
  return want.length ? { kind: 'tapword', layout: 'sentence', question, tokens, wrong: want, key, explain, words } : null;
};
const indicesOf = (text, words) => text.split(' ').map((t, i) => (words.includes(bare(t)) ? i : -1)).filter((i) => i >= 0);
/** A list of lines, one possibly wrong: tap it (or "no mistake"). */
function huntItem(ctx, question, lines, key, explain) {
  if (lines.length < 3 || new Set(lines.map((l) => l.text)).size !== lines.length) return null;
  const bad = ctx.rng.chance(0.75) ? ctx.rng.int(lines.length) : -1;
  if (bad >= 0 && !lines[bad].wrong) return null;
  const tokens = lines.map((l, i) => (i === bad ? l.wrong : l.text));
  return { kind: 'tapword', layout: 'list', single: true, allowNone: true, question, tokens, wrong: bad >= 0 ? [bad] : [], fixes: bad >= 0 ? { [bad]: lines[bad].text } : {},
    key: `${key}:${tokens.join('|')}`, explain: bad >= 0 ? `Правилно е: ${lines[bad].text}. ${explain}` : `Всичко е правилно. ${explain}` };
}

// =====================================================================================================================
// Научен текст
// =====================================================================================================================
const passageText = (p) => p.parts.map((x) => x.text).join(' ');
function roleChoice(ctx) {
  const p = pickFree(ctx, ctx.c.science.passages);
  if (!p) return null;
  const part = ctx.rng.pick(p.parts);
  return choice(ctx.rng, ROLE[part.role], Object.values(ROLE).filter((r) => r !== ROLE[part.role]), {
    question: 'Каква е ролята на подчертаното изречение в научния текст?', display: passageText(p), highlight: part.text, key: `role:${p.id}:${part.text}`, words: [p.id],
    explain: { thesis: 'Тезата е основната мисъл, която текстът доказва.', argument: 'Аргументът е довод, който подкрепя тезата.', conclusion: 'Изводът обобщава казаното — често започва със „затова“, „следователно“.' }[part.role] });
}
function roleSort(ctx) {
  const p = pickFree(ctx, ctx.c.science.passages);
  if (!p) return null;
  const bins = ['теза', 'аргументи', 'извод'], at = { thesis: 0, argument: 1, conclusion: 2 };
  return sortItem(ctx, `Разпредели изреченията на текста „${p.title}“.`, bins, p.parts.map((x) => ({ text: x.text, bin: at[x.role] })),
    'Тезата е основната мисъл, аргументите я доказват, изводът я потвърждава.', `rsort:${p.id}`, [p.id]);
}
function termTap(ctx) {
  const t = pickFree(ctx, ctx.c.science.terms);
  if (!t) return null;
  return tapItem('Докосни термините в изречението.', t.text, indicesOf(t.text, t.terms), `term:${t.id}`, `Термини: ${t.terms.join(', ')} — думи с точно научно значение.`, [t.id]);
}
function kindChoice(ctx) {
  const f = pickFree(ctx, ctx.c.science.fragments);
  if (!f) return null;
  return choice(ctx.rng, TKIND[f.kind], Object.values(TKIND).filter((x) => x !== TKIND[f.kind]), { question: 'Какъв е текстът?', display: f.text, key: `tkind:${f.id}`, words: [f.id],
    explain: { description: 'Описанието представя признаците на предмет или място.', narration: 'Повествованието разказва за събития едно след друго.', reasoning: 'Разсъждението доказва мисъл с доводи (защото, затова, следователно).' }[f.kind] });
}
function kindSort(ctx) {
  const by = Object.keys(TKIND).map((k) => ctx.rng.sample(ctx.c.science.fragments.filter((f) => f.kind === k), 1));
  const cards = by.flatMap((fs, i) => fs.map((f) => ({ text: f.text, bin: i })));
  return sortItem(ctx, 'Какъв е всеки текст?', Object.values(TKIND), cards, 'Описание — признаци; повествование — събития; разсъждение — доводи и извод.', `ksort:${cards.map((c) => c.text.slice(0, 12)).join('|')}`);
}
function kindTF(ctx) {
  const f = ctx.rng.pick(ctx.c.science.fragments), ok = ctx.rng.chance(0.5), k = ok ? f.kind : ctx.rng.pick(Object.keys(TKIND).filter((x) => x !== f.kind));
  return tf(ctx, `Вярно ли е, че текстът е ${TKIND[k]}?`, f.text, ok, { key: `ktf:${f.id}:${k}`, explain: `Текстът е ${TKIND[f.kind]}.` });
}
function readQuestion(ctx) {
  const p = pickFree(ctx, ctx.c.science.passages);
  if (!p) return null;
  const q = ctx.rng.pick(p.questions);
  return choice(ctx.rng, q.a, q.wrong, { question: q.q, display: passageText(p), key: `read:${p.id}:${q.q}`, words: [p.id], optionStyle: 'sentence', explain: `В текста: ${q.a}.` });
}
// The title and true/false games may come back to a text of the lesson (there are few texts): no `words`.
function readTF(ctx) {
  const p = ctx.rng.pick(ctx.c.science.passages), s = ctx.rng.pick(p.statements);
  return tf(ctx, `Вярно ли е според текста: „${s.s}“`, passageText(p), s.ok, { key: `rtf:${p.id}:${s.s}`, explain: s.ok ? 'Така пише в текста.' : 'Текстът казва друго — прочети го пак.' });
}
function readTitle(ctx) {
  const all = ctx.c.science.passages, p = ctx.rng.pick(all);
  if (ctx.rng.chance(0.5)) {
    const others = ctx.rng.sample(all.filter((x) => x.id !== p.id), 2).map((x) => x.title);
    return choice(ctx.rng, p.title, others, { question: 'Кое заглавие подхожда на текста?', display: passageText(p), key: `title:${p.id}`, explain: `Текстът е за: ${p.title}.` });
  }
  const thesis = p.parts.find((x) => x.role === 'thesis').text, args = ctx.rng.sample(p.parts.filter((x) => x.role !== 'thesis'), 2).map((x) => x.text);
  return choice(ctx.rng, thesis, args, { question: 'Коя е тезата на текста?', display: passageText(p), key: `thesis:${p.id}`, optionStyle: 'sentence', explain: 'Тезата е основната мисъл, която текстът доказва.' });
}

// =====================================================================================================================
// Местоимения
// =====================================================================================================================
const wordsOf = (ctx, kind) => ctx.c.pronouns.words.filter((w) => w.kind === kind);
function pronGroup(ctx) {
  const kind = SKILL_KIND[ctx.skill.id], w = ctx.rng.pick(wordsOf(ctx, kind)), right = GROUP[w.group];
  return choice(ctx.rng, right, ctx.rng.sample(Object.values(GROUP).filter((g) => g !== right), 3), { question: `„${w.word}“ е ${KIND[kind]} местоимение. За какво е?`,
    key: `pg:${w.id}`, words: [w.id], explain: `„${w.word}“ — ${right}.` });
}
function pronFind(ctx) {
  const kind = SKILL_KIND[ctx.skill.id], s = pickFree(ctx, ctx.c.pronouns.sentences.filter((x) => x.kind === kind));
  if (!s) return null;
  return tapItem(`Докосни ${KIND[kind]}то местоимение.`, s.text, indicesOf(s.text, [s.word]), `pf:${s.id}`, `${KIND[kind][0].toUpperCase()}${KIND[kind].slice(1)}то местоимение е „${s.word}“.`, [s.id]);
}
function pronFeat(ctx) {
  const kind = SKILL_KIND[ctx.skill.id], w = ctx.rng.pick(wordsOf(ctx, kind).filter((x) => x.g)), right = GN[w.g];
  return choice(ctx.rng, right, Object.values(GN).filter((g) => g !== right), { question: `Какъв е родът и числото на местоимението „${w.word}“?`, key: `pft:${w.id}`, words: [w.id],
    explain: `„${w.word}“ — ${right}.` });
}
function pronForm(ctx) {
  const kind = SKILL_KIND[ctx.skill.id], f = pickFree(ctx, ctx.c.pronouns.forms.filter((x) => x.kind === kind));
  if (!f) return null;
  return choice(ctx.rng, f.right, [f.wrong], { question: 'Коя форма е правилна?', display: f.text.replace('___', '_'), key: `pfm:${f.id}`, words: [f.id], explain: f.why });
}
function pronSort(ctx) {
  const kind = SKILL_KIND[ctx.skill.id], kinds = learntKinds(ctx);
  if (kinds.length < 2) {   // показателни: by what they stand for
    const groups = uniq(wordsOf(ctx, kind).map((w) => w.group)), pick = ctx.rng.sample(groups, 3);
    const cards = pick.flatMap((g, i) => ctx.rng.sample(wordsOf(ctx, kind).filter((w) => w.group === g), 2).map((w) => ({ text: w.word, bin: i })));
    return sortItem(ctx, 'За какво е всяко показателно местоимение?', pick.map((g) => GROUP[g]), cards, 'Показателните местоимения посочват лице или предмет, признак, количество, място, време, начин, причина.',
      `ps:${cards.map((c) => c.text).sort()}`);
  }
  const use = uniq([kind, ...ctx.rng.sample(kinds.filter((k) => k !== kind), Math.min(2, kinds.length - 1))]);
  const cards = use.flatMap((k, i) => ctx.rng.sample(wordsOf(ctx, k), 2).map((w) => ({ text: w.word, bin: i })));
  return sortItem(ctx, 'Подреди местоименията по вид.', use.map((k) => KINDS_PL[k]), cards, use.map((k) => `${KINDS_PL[k]}: ${wordsOf(ctx, k).slice(0, 5).map((w) => w.word).join(', ')}…`).join(' '),
    `ps:${cards.map((c) => c.text).sort()}`);
}

// =====================================================================================================================
// Променливо Я
// =====================================================================================================================
const YA_WHY = { next: 'в следващата сричка има е, и или мека съгласна', unstressed: 'звукът е неударен' };
/** One form of a pair: {slot, letter, other (the related form), why}. */
function yaForm(ctx) {
  const p = pickFree(ctx, ctx.c.ya.pairs);
  if (!p) return null;
  const ya = ctx.rng.chance(0.5), slot = vowelSlot(ya ? p.ya : p.e), other = vowelSlot(ya ? p.e : p.ya);
  return { p, slot, other, why: ya ? `„${slot.word}“ — ударено, а в следващата сричка няма е и и (сравни: ${other.word}).` : `„${slot.word}“ — ${YA_WHY[p.why]} (сравни: ${other.word}).` };
}
const misspell = (slot) => slot.before + (slot.letter === 'я' ? 'е' : 'я') + slot.after;
function yaGap(ctx) {
  const f = yaForm(ctx);
  if (!f) return null;
  return choice(ctx.rng, f.slot.letter, [f.slot.letter === 'я' ? 'е' : 'я'], { question: 'Я или е?', display: `${f.slot.before}_${f.slot.after}`, key: `yg:${f.slot.word}`, words: [f.p.id], explain: f.why });
}
function yaSpell(ctx) {
  if (ctx.rng.chance(0.25)) {
    const x = ctx.rng.pick(ctx.c.ya.exceptions), s = vowelSlot(x.word);
    return choice(ctx.rng, s.word, [misspell(s)], { question: 'Как се пише?', key: `ysx:${x.id}`, words: [x.id], explain: `„${s.word}“ — тук правилото не важи: я остава, макар в следващата сричка да има е (от „${x.base}“).` });
  }
  const f = yaForm(ctx);
  if (!f) return null;
  return choice(ctx.rng, f.slot.word, [misspell(f.slot)], { question: 'Как се пише?', key: `ys:${f.slot.word}`, words: [f.p.id], explain: f.why });
}
function yaSort(ctx) {
  const cards = [];
  for (let t = 0; cards.length < 6 && t < 40; t++) {
    const p = ctx.rng.pick(ctx.c.ya.pairs), s = vowelSlot(ctx.rng.chance(0.5) ? p.ya : p.e), bin = s.letter === 'я' ? 0 : 1, text = `${s.before}_${s.after}`;
    if (cards.filter((c) => c.bin === bin).length < 3 && !cards.some((c) => c.text === text)) cards.push({ text, bin });
  }
  return sortItem(ctx, 'Я или е? Подреди думите.', ['я', 'е'], cards, 'Я — под ударение, когато в следващата сричка има твърда съгласна или а, ъ, о, у; иначе — е.', `ysort:${cards.map((c) => c.text).sort()}`);
}
function yaTF(ctx) {
  if (ctx.rng.chance(0.35)) {
    const x = ctx.rng.pick(ctx.c.ya.exceptions), s = vowelSlot(x.word);
    return tf(ctx, 'Вярно ли е?', `В „${s.word}“ се пише я, макар в следващата сричка да има е.`, true, { key: `ytx:${x.id}`, explain: `Глаголните форми като „${s.word}“ запазват я (от „${x.base}“) — тук правилото за променливо я не е в сила.` });
  }
  const f = yaForm(ctx);
  if (!f) return null;
  const ok = ctx.rng.chance(0.5), shown = ok ? f.slot.word : misspell(f.slot);
  return tf(ctx, 'Правилно ли е написана думата?', shown, ok, { key: `yt:${shown}`, words: [f.p.id], explain: f.why });
}
function yaHunt(ctx) {
  const ps = ctx.rng.sample(ctx.c.ya.pairs, 4).map((p) => vowelSlot(ctx.rng.chance(0.5) ? p.ya : p.e));
  return huntItem(ctx, 'Има ли грешно написана дума? Докосни я.', ps.map((s) => ({ text: s.word, wrong: misspell(s) })), 'yh', 'Провери със сродна дума: бял — бели.');
}

// =====================================================================================================================
// Причастия, деепричастие
// =====================================================================================================================
const PREFIX = { чета: 'про', пиша: 'на', рисувам: 'на', уча: 'на', пея: 'из', играя: 'из', мисля: 'по', чакам: 'по', говоря: 'по', лежа: 'по', спя: 'по', плувам: 'по', живея: 'из', бягам: 'из', летя: 'по', вървя: 'по' };
const withPass = (ctx) => ctx.c.verbs.perf.filter((v) => v.pass);
const wrongImpf = (ctx) => ctx.c.verbs.impf.filter((v) => PREFIX[v.verb]);
function partForm(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.5)) {
    const v = rng.pick(ctx.c.verbs.impf);
    return choice(rng, v.pres_part, [v.gerund, v.past[0], v.present[2]], { question: `Кое е сегашното деятелно причастие на глагола „${v.verb}“?`, key: `vf:sp:${v.id}`, words: [v.id],
      explain: `„${v.pres_part}“ — с наставка -щ, назовава признак по действие, което се извършва.` });
  }
  const v = rng.pick(withPass(ctx));
  return choice(rng, v.pass[0], [v.past[0], v.present[2], `${v.present[0]}щ`], { question: `Кое е миналото страдателно причастие на глагола „${v.verb}“?`, key: `vf:ms:${v.id}`, words: [v.id],
    explain: `„${v.pass[0]}“ (${v.pass.join(', ')}) — с наставка -н или -т.` });
}
function gerundForm(ctx) {
  const v = ctx.rng.pick(ctx.c.verbs.impf);
  return choice(ctx.rng, v.gerund, [v.pres_part, v.past[0], ...(PREFIX[v.verb] ? [PREFIX[v.verb] + v.gerund] : [v.present[1]])], { question: `Кое е деепричастието на глагола „${v.verb}“?`,
    key: `vf:d:${v.id}`, words: [v.id], explain: `„${v.gerund}“ — с наставка -йки; деепричастие се образува само от глаголи от несвършен вид.` });
}
function partSort(ctx) {
  const gerund = knows(ctx, 'g6.verb.gerund'), cards = [];
  const vs = ctx.rng.sample(ctx.c.verbs.impf, 3), ps = ctx.rng.sample(withPass(ctx), 2);
  vs.slice(0, 2).forEach((v) => cards.push({ text: v.pres_part, bin: 0 }));
  ps.forEach((v) => cards.push({ text: ctx.rng.pick(v.pass), bin: 1 }));
  if (gerund) vs.slice(1).forEach((v) => cards.push({ text: v.gerund, bin: 2 }));
  const bins = ['сегашно деятелно причастие', 'минало страдателно причастие', ...(gerund ? ['деепричастие'] : [])];
  return sortItem(ctx, 'Каква е всяка глаголна форма?', bins, cards, `Сегашно деятелно причастие: -щ (четящ). Минало страдателно: -н, -т (прочетен, измит).${gerund ? ' Деепричастие: -йки (четейки).' : ''}`,
    `vs:${cards.map((c) => c.text).sort()}`);
}
const PART_TF = [['Сегашно деятелно причастие се образува само от глаголи от несвършен вид.', true], ['„Прочетящ“ е правилно образувано сегашно деятелно причастие.', false],
  ['Миналото страдателно причастие се изменя по род и число: прочетен, прочетена, прочетено, прочетени.', true], ['Сегашното деятелно причастие завършва на -щ.', true]];
const GER_TF = [['Деепричастието се изменя по род и число.', false], ['Деепричастието завършва на -йки.', true], ['Деепричастие се образува и от глаголи от свършен вид: „прочетейки“.', false],
  ['Деепричастието назовава допълнително действие на подлога.', true]];
function partTF(ctx) {
  const gerund = ctx.skill.id === 'g6.verb.gerund', rng = ctx.rng;
  if (rng.chance(0.35)) { const [s, ok] = rng.pick(gerund ? GER_TF : PART_TF); return tf(ctx, 'Вярно ли е?', s, ok, { key: `ptf:${s}`, explain: ok ? 'Вярно.' : 'Невярно.' }); }
  const v = rng.pick(ctx.c.verbs.impf), ok = rng.chance(0.5);
  const [form, name] = gerund ? (ok ? [v.gerund, 'деепричастие'] : [v.pres_part, 'деепричастие']) : (ok ? [v.pres_part, 'сегашно деятелно причастие'] : [v.past[0], 'сегашно деятелно причастие']);
  return tf(ctx, 'Вярно ли е?', `„${form}“ е ${name}.`, ok, { key: `ptf:${form}:${name}`, words: [v.id], explain: gerund ? `Деепричастието на „${v.verb}“ е „${v.gerund}“.` : `Сегашното деятелно причастие на „${v.verb}“ е „${v.pres_part}“.` });
}
function partHunt(ctx) {
  const gerund = ctx.skill.id === 'g6.verb.gerund', vs = ctx.rng.sample(wrongImpf(ctx), 4);
  return huntItem(ctx, gerund ? 'Има ли неправилно образувано деепричастие? Докосни го.' : 'Има ли неправилно образувано сегашно деятелно причастие? Докосни го.',
    vs.map((v) => (gerund ? { text: v.gerund, wrong: PREFIX[v.verb] + v.gerund } : { text: v.pres_part, wrong: PREFIX[v.verb] + v.pres_part })), gerund ? 'gh' : 'ph',
    'Тези форми се образуват само от глаголи от несвършен вид (чета, а не прочета).');
}

// =====================================================================================================================
// Глаголни времена
// =====================================================================================================================
const AUX = ['съм', 'си', 'е', 'сме', 'сте', 'са'], BYAH = ['бях', 'беше', 'беше', 'бяхме', 'бяхте', 'бяха'], SHT = ['щях', 'щеше', 'щеше', 'щяхме', 'щяхте', 'щяха'];
const SUBJ = [{ w: 'той', p: 2, g: 0 }, { w: 'тя', p: 2, g: 1 }, { w: 'детето', p: 2, g: 2 }, { w: 'ние', p: 3, g: 3 }, { w: 'вие', p: 4, g: 3 }, { w: 'те', p: 5, g: 3 }];
const allVerbs = (ctx) => [...ctx.c.verbs.impf, ...ctx.c.verbs.perf];
function formOf(v, tense, s) {
  switch (tense) {
    case 'perfect': return `${s.w} ${AUX[s.p]} ${v.past[s.g]}`;
    case 'pluperfect': return `${s.w} ${BYAH[s.p]} ${v.past[s.g]}`;
    case 'future_past': return `${s.w} ${SHT[s.p]} да ${v.present[s.p]}`;
    case 'future': return `${s.w} ще ${v.present[s.p]}`;
    default: return `${s.w} ${v.present[s.p]}`;
  }
}
const ownTense = (ctx) => SKILL_TENSE[ctx.skill.id];
function tenseForm(ctx) {
  const rng = ctx.rng, tense = ownTense(ctx), v = rng.pick(allVerbs(ctx)), s = rng.pick(SUBJ);
  if (rng.chance(0.4)) {   // which tense is this form?
    const opts = learntTenses(ctx), t = rng.chance(0.5) ? tense : rng.pick(opts), form = formOf(v, t, s);
    return choice(rng, TN[t], rng.sample(opts.filter((x) => x !== t), Math.min(3, opts.length - 1)).map((x) => TN[x]), { question: 'В кое време е глаголът?', display: form,
      key: `vt:${v.id}:${s.w}:${t}`, words: [v.id], explain: `„${form}“ — ${TN[t]}.` });
  }
  const right = formOf(v, tense, s), others = ['perfect', 'pluperfect', 'future_past', 'present'].filter((t) => t !== tense).map((t) => formOf(v, t, s));
  if (tense !== 'future_past') others.push(`${s.w} ${(tense === 'perfect' ? AUX : BYAH)[s.p]} ${v.past[(s.g + 1) % 4]}`);
  const wrongs = rng.sample(uniq(others).filter((x) => x !== right), 3);
  return choice(rng, right, wrongs, { question: `Коя е формата на „${v.verb}“ в ${TN[tense]}?`, key: `vf:${v.id}:${s.w}:${tense}`, words: [v.id],
    explain: { perfect: 'Минало неопределено: съм, си, е, сме, сте, са + причастие на -л, което се съгласува с подлога.', pluperfect: 'Минало предварително: бях, беше, бяхме, бяхте, бяха + причастие на -л.',
      future_past: 'Бъдеще време в миналото: щях, щеше, щяхме, щяхте, щяха + да + глагол в сегашно време.' }[tense] + ` Правилно: „${right}“.` });
}
function tenseContext(ctx) {
  const ts = learntTenses(ctx), c = pickFree(ctx, ctx.c.verbs.contexts.filter((x) => ts.includes(x.tense)));
  if (!c) return null;
  return choice(ctx.rng, c.right, c.wrong, { question: 'Коя форма подхожда?', display: c.text.replace('___', '_'), key: `vc:${c.id}`, words: [c.id], explain: `„${c.right}“ — ${TN[c.tense]}.` });
}
function tenseSort(ctx) {
  const ts = learntTenses(ctx).filter((t) => t !== 'future'), use = uniq([ownTense(ctx), ...ctx.rng.sample(ts.filter((t) => t !== ownTense(ctx)), Math.min(2, ts.length - 1))]);
  const cards = use.flatMap((t, i) => ctx.rng.sample(allVerbs(ctx), 2).map((v) => ({ text: formOf(v, t, ctx.rng.pick(SUBJ)), bin: i })));
  return sortItem(ctx, 'Подреди формите по време.', use.map((t) => TN[t]), cards, use.map((t) => `${TN[t]}: ${cards.find((c) => c.bin === use.indexOf(t)).text}`).join('; '), `ts:${cards.map((c) => c.text).sort()}`);
}
function tenseHunt(ctx) {
  const tense = ownTense(ctx), lines = ctx.rng.sample(allVerbs(ctx), 4).map((v) => {
    const s = ctx.rng.pick(SUBJ), text = formOf(v, tense, s);
    const wrong = tense === 'future_past' ? `${s.w} ${SHT[s.p]} да ${v.present[(s.p + 3) % 6]}` : `${s.w} ${(tense === 'perfect' ? AUX : BYAH)[s.p]} ${v.past[(s.g + 1) % 4]}`;
    return { text, wrong: wrong === text ? null : wrong };
  });
  return huntItem(ctx, `Има ли грешна форма за ${TN[tense]}? Докосни я.`, lines, `th:${tense}`, 'Формата трябва да се съгласува с подлога по лице, род и число.');
}

// =====================================================================================================================
// Съюз, междуметие, частица
// =====================================================================================================================
function wcSort(ctx) {
  const cards = Object.keys(WC).flatMap((k, i) => ctx.rng.sample(ctx.c.wordclass.words.filter((w) => w.kind === k), 2).map((w) => ({ text: w.word, bin: i })));
  return sortItem(ctx, 'Подреди думите.', Object.values(WC_BIN), cards, 'Съюзите свързват; междуметията изразяват чувство или звук; частиците придават допълнително значение.', `wcs:${cards.map((c) => c.text).sort()}`);
}
function wcTap(ctx) {
  const s = pickFree(ctx, ctx.c.wordclass.sentences);
  if (!s) return null;
  const k = ctx.rng.pick(uniq(Object.values(s.tags))), want = Object.entries(s.tags).filter(([, v]) => v === k).map(([w]) => w);
  return tapItem(`Докосни ${WC_PL[k]} в изречението.`, s.text, indicesOf(s.text, want), `wct:${s.id}:${k}`, `${WC_PL[k][0].toUpperCase()}${WC_PL[k].slice(1)}: ${want.join(', ')}.`, [s.id]);
}
function wcPick(ctx) {
  const s = pickFree(ctx, ctx.c.wordclass.sentences);
  if (!s) return null;
  const [w, k] = ctx.rng.pick(Object.entries(s.tags));
  return choice(ctx.rng, WC[k], Object.values(WC).filter((x) => x !== WC[k]), { question: 'Каква част на речта е подчертаната дума?', display: s.text, highlight: w, key: `wcp:${s.id}:${w}`, words: [s.id],
    explain: `„${w}“ е ${WC[k]}.` });
}
const WC_RULES = [['Отрицателната частица „не“ пред глагол се пише отделно.', true], ['„По“ и „най“ при степенуване се пишат слято с прилагателното.', false],
  ['Въпросителната частица „ли“ се пише отделно от думата пред нея.', true], ['Междуметието в началото на изречението се отделя със запетая.', true],
  ['Частицата „ще“ се пише слято с глагола.', false], ['„Нали“ се пише слято.', true]];
function wcTF(ctx) {
  if (ctx.skill.id === 'g6.word.spelling') { const [s, ok] = ctx.rng.pick(WC_RULES); return tf(ctx, 'Вярно ли е?', s, ok, { key: `wtf:${s}`, explain: ok ? 'Вярно.' : 'Невярно — виж правилото в урока.' }); }
  const w = ctx.rng.pick(ctx.c.wordclass.words), ok = ctx.rng.chance(0.5), k = ok ? w.kind : ctx.rng.pick(Object.keys(WC).filter((x) => x !== w.kind));
  return tf(ctx, 'Вярно ли е?', `„${w.word}“ е ${WC[k]}.`, ok, { key: `wtf:${w.id}:${k}`, words: [w.id], explain: `„${w.word}“ е ${WC[w.kind]}.` });
}
function wcSpell(ctx) {
  const z = pickFree(ctx, ctx.c.wordclass.spelling);
  if (!z) return null;
  return choice(ctx.rng, z.right, z.wrong, { question: 'Как се пише правилно?', key: `wsp:${z.id}`, words: [z.id], explain: z.rule });
}
function wcHunt(ctx) {
  const zs = ctx.rng.sample(ctx.c.wordclass.spelling, 4);
  return huntItem(ctx, 'Има ли грешно написана дума? Докосни я.', zs.map((z) => ({ text: z.right, wrong: ctx.rng.pick(z.wrong) })), 'wch', 'По- и най- — с малко тире; не, ли, ще — отделно.');
}

// =====================================================================================================================
// Еднородни части, сложно съчинено изречение
// =====================================================================================================================
function homTap(ctx) {
  const s = pickFree(ctx, ctx.c.homogeneous.filter((x) => x.hom));
  if (!s) return null;
  return tapItem('Докосни еднородните части.', s.text, indicesOf(s.text, s.hom), `ht:${s.id}`, `Еднородни части: ${s.hom.join(', ')} — отговарят на един и същ въпрос.`, [s.id]);
}
function linkKind(ctx) {
  const s = pickFree(ctx, ctx.c.compound);
  if (!s) return null;
  const right = s.link === 'asyndetic' ? 'безсъюзно свързване' : 'съюзно свързване';
  return choice(ctx.rng, right, [right === 'безсъюзно свързване' ? 'съюзно свързване' : 'безсъюзно свързване'], { question: 'Как са свързани простите изречения?', display: s.text, key: `lk:${s.id}`, words: [s.id],
    explain: s.link === 'asyndetic' ? 'Няма съюз между простите изречения — само запетая.' : 'Простите изречения са свързани със съюз.' });
}

// =====================================================================================================================
const T = (fn) => (ctx) => { const it = fn(ctx); if (it && !it.terms) it.terms = ctx.skill.terms; return it; };
const game = (id, title, icon, modes) => ({ id, title, icon, modes: Object.fromEntries(Object.entries(modes).map(([k, f]) => [k, T(f)])) });
const PRON = Object.values(KIND_SKILL), TENSES = Object.values(TENSE_SKILL);
const each = (ids, fn) => Object.fromEntries(ids.map((id) => [id, fn]));

export const G6_GAMES = [
  game('trole', 'Теза, аргумент, извод', 'account_tree', { 'g6.text.science': roleChoice }),
  game('tkind', 'Вид текст', 'article', { 'g6.text.kinds': kindChoice }),
  game('lread', 'Урочна статия', 'menu_book', { 'g6.text.lesson': readQuestion }),
  game('ltitle', 'Заглавие и теза', 'title', { 'g6.text.lesson': readTitle }),
  game('pron', 'За какво е', 'help_outline', each(PRON, pronGroup)),
  game('pfeat', 'Род и число', 'wc', each(PRON, pronFeat)),
  game('pform', 'Правилната форма', 'spellcheck', each(PRON, pronForm)),
  game('ya', 'Я или е', 'swap_horiz', { 'g6.spell.ya': yaGap }),
  game('vform', 'Глаголни форми', 'build', { 'g6.verb.participles': partForm, 'g6.verb.gerund': gerundForm }),
  game('vtense', 'Глаголно време', 'schedule', each(TENSES, tenseForm)),
  game('vctx', 'Кое време подхожда', 'chat', each(TENSES, tenseContext)),
  game('wpick', 'Каква е думата', 'label', { 'g6.word.function': wcPick }),
  game('slink', 'Със съюз или без', 'link', { 'g6.syn.compound': linkKind }),
  game('find', 'Намери думите', 'touch_app', { ...each(PRON, pronFind), 'g6.text.science': termTap, 'g6.word.function': wcTap, 'g6.syn.homogeneous': homTap }),
  game('wsort', 'Подреди', 'view_column', { ...each(PRON, pronSort), 'g6.text.science': roleSort, 'g6.text.kinds': kindSort, 'g6.spell.ya': yaSort, 'g6.verb.participles': partSort,
    'g6.verb.gerund': partSort, ...each(TENSES, tenseSort), 'g6.word.function': wcSort }),
  game('spell', 'Как се пише', 'edit', { 'g6.spell.ya': yaSpell, 'g6.word.spelling': wcSpell }),
  game('tf6', 'Вярно или не', 'rule', { 'g6.text.kinds': kindTF, 'g6.text.lesson': readTF, 'g6.spell.ya': yaTF, 'g6.verb.participles': partTF, 'g6.verb.gerund': partTF,
    'g6.word.function': wcTF, 'g6.word.spelling': wcTF }),
  game('whunt', 'Грешната дума', 'search', { 'g6.spell.ya': yaHunt, 'g6.verb.participles': partHunt, 'g6.verb.gerund': partHunt, ...each(TENSES, tenseHunt), 'g6.word.spelling': wcHunt }),
];

// Grade V uses the text-kind games for its own skill (games/grade5.js).
export { kindChoice, kindSort, kindTF };
