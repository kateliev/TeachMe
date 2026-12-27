/*! TeachMe — Български език · grade IV: modes for the existing games and three new games · PolyForm Noncommercial 1.0.0 */
// G4 = {gameId: {skillId: (ctx) => item}} is added by games/index.js to the games with the same id.
// NEW_GAMES are games that only grade IV has: Разбор на изречението, Вчера, днес, утре, Работа с текст.
// The data comes from lexicon/grade4.yaml (ctx.lex.g4) and from the word bank.
import { choice, pickFree, sampleFree, tokens, isWord, uniq, cap, allForms, forGrade } from './util.js';

const G = (ctx) => ctx.lex.g4 || {};
const sentKey = (t) => `sent:${t}`;
const NONE = '(нищо)';
const show = (x) => (x === '' ? NONE : x);

// --- item builders ---------------------------------------------------------------------------------------------------
function sortItem(ctx, bins, cards, extra) {
  if (!cards || cards.length < 3) return null;
  if (bins.some((b, i) => !cards.some((c) => c.bin === i))) return null;
  if (uniq(cards.map((c) => c.text)).length !== cards.length) return null;
  const cs = ctx.rng.shuffle(cards);
  return { kind: 'sort', bins, cards: cs, key: `sort:${ctx.skill.id}:${cs.map((c) => c.text).sort().join('|')}`, words: [], ...extra };
}
function groupsItem(ctx, gs, extra) {
  if (!gs || gs.length < 2 || gs.some((g) => g.words.length < 2)) return null;
  const all = gs.flatMap((g) => g.words);
  if (uniq(all).length !== all.length) return null;
  return { kind: 'groups', groups: gs, words: [], cards: ctx.rng.shuffle(all), key: `fam:${ctx.skill.id}:${all.slice().sort().join('|')}`, ...extra };
}
function oddItem(ctx, inside, outside, extra) {
  if (!inside || inside.length < 3 || !outside || inside.includes(outside)) return null;
  return choice(ctx.rng, outside, inside, { key: `fam:odd:${ctx.skill.id}:${[...inside, outside].sort().join('|')}`, ...extra });
}
/** Tap the words at `targets` in a sentence (none when targets is empty and allowNone). */
function tapItem(ctx, toks, targets, extra) {
  return { kind: 'tapword', layout: 'sentence', tokens: toks, wrong: targets.slice().sort((a, b) => a - b), fixes: {}, allowNone: false,
    single: targets.length === 1 && !extra.allowNone, ...extra };
}
const howMany = (rng) => { const r = rng.next(); return r < 0.2 ? 0 : r < 0.8 ? 1 : 2; };
/** A list of 4 words or lines, 0–2 of them wrong: pairs [{right, wrong, word}]. */
function wordList(ctx, pairs, extra, n = 4) {
  if (!pairs || pairs.length < n) return null;
  const ps = ctx.rng.sample(pairs, n);
  if (uniq(ps.map((p) => p.right)).length < n) return null;
  const k = Math.min(howMany(ctx.rng), ps.filter((p) => p.wrong).length);
  const bad = new Set(ctx.rng.sample(ps.map((p, i) => i).filter((i) => ps[i].wrong), k));
  const toks = ps.map((p, i) => (bad.has(i) ? p.wrong : p.right));
  if (uniq(toks).length !== toks.length) return null;
  return { kind: 'tapword', layout: 'list', tokens: toks, wrong: [...bad].sort(), fixes: Object.fromEntries([...bad].map((i) => [i, ps[i].right])), allowNone: true,
    key: `hunt:${ctx.skill.id}:${ps.map((p) => p.right).sort().join('|')}:${bad.size}`, words: uniq(ps.map((p) => p.word).filter(Boolean)), ...extra };
}
/** Where a sequence of words starts in the tokens (case kept), or -1. */
function findSeq(toks, phrase) {
  const p = tokens(phrase).filter(isWord);
  for (let i = 0; i + p.length <= toks.length; i++) if (p.every((w, j) => toks[i + j] === w)) return i;
  return -1;
}
const seqIdx = (toks, phrase) => { const i = findSeq(toks, phrase); return i < 0 ? [] : tokens(phrase).filter(isWord).map((_, j) => i + j); };

// --- 1. меки и твърди съгласни --------------------------------------------------------------------------------------
const SOFT = /[бвгдзклмнпрстфхц][яю]|ьо/;
const softForms = (ctx) => allForms(ctx.lex).filter((x) => (x.e.grade_min || 1) <= ctx.skill.grade && x.w.length >= 3 && x.w.length <= 9 && !/-/.test(x.w));
const isSoft = (w) => SOFT.test(w);
const isHard = (w) => !/[яюь]/.test(w);
const SOFT_WHY = 'Съгласният е мек, когато след него пишем я, ю или ьо: бял, люлка, шофьор. Пред а, ъ, о, у, е, и съгласните са твърди.';

function softSort(ctx) {
  const fs = softForms(ctx), soft = sampleFree(ctx, fs.filter((x) => isSoft(x.w)), 3, (x) => x.e.word), hard = sampleFree(ctx, fs.filter((x) => isHard(x.w)), 3, (x) => x.e.word);
  if (!soft || !hard) return null;
  return sortItem(ctx, ['има мек съгласен', 'всички съгласни са твърди'], [...soft.map((x) => ({ text: x.w, bin: 0 })), ...hard.map((x) => ({ text: x.w, bin: 1 }))],
    { question: 'Има ли в думата мек съгласен звук?', terms: ['меки съгласни звукове', 'твърди съгласни звукове'], explain: SOFT_WHY, words: uniq([...soft, ...hard].map((x) => x.e.word)) });
}
function softCount(ctx) {
  const fs = softForms(ctx), n = ctx.rng.int(5);
  const soft = n ? sampleFree(ctx, fs.filter((x) => isSoft(x.w)), n, (x) => x.e.word) : [];
  const hard = n < 4 ? sampleFree(ctx, fs.filter((x) => isHard(x.w)), 4 - n, (x) => x.e.word) : [];
  if (!soft || !hard) return null;
  const ws = ctx.rng.shuffle([...soft, ...hard]);
  return choice(ctx.rng, String(n), ['0', '1', '2', '3', '4'].filter((x) => x !== String(n)).slice(0, 3), {
    question: 'В колко от думите има мек съгласен звук?', display: ws.map((x) => x.w).join(', '), key: `count:soft:${ws.map((x) => x.w).sort().join(',')}`,
    words: uniq(ws.map((x) => x.e.word)), terms: ['меки съгласни звукове'], explain: `${soft.length ? soft.map((x) => x.w).join(', ') + ' — с мек съгласен. ' : ''}${SOFT_WHY}` });
}
function softOdd(ctx) {
  const fs = softForms(ctx), oddSoft = ctx.rng.chance(0.5);
  const ins = sampleFree(ctx, fs.filter((x) => (oddSoft ? isHard(x.w) : isSoft(x.w))), 3, (x) => x.e.word);
  const out = sampleFree(ctx, fs.filter((x) => (oddSoft ? isSoft(x.w) : isHard(x.w))), 1, (x) => x.e.word);
  if (!ins || !out) return null;
  return oddItem(ctx, ins.map((x) => x.w), out[0].w, { question: oddSoft ? 'В коя дума има мек съгласен звук?' : 'В коя дума всички съгласни са твърди?',
    terms: ['меки съгласни звукове', 'твърди съгласни звукове'], words: uniq([...ins, ...out].map((x) => x.e.word)), explain: SOFT_WHY });
}

/** A form with its soft mark blanked: {gapped, mark, wrongs, form, lemma}. */
function softGap(ctx) {
  const x = pickFree(ctx, softForms(ctx).filter((y) => isSoft(y.w)), (y) => y.e.word);
  if (!x) return null;
  const m = x.w.match(SOFT), i = m.index + (m[0] === 'ьо' ? 0 : 1), mark = m[0] === 'ьо' ? 'ьо' : m[0][1];
  const wrongs = mark === 'ьо' ? ['йо', 'ио'] : mark === 'я' ? ['ьа', 'йа'] : ['ьу', 'йу'];
  return { gapped: x.w.slice(0, i) + '_' + x.w.slice(i + mark.length), mark, wrongs, form: x.w, lemma: x.e.word, wrongForm: x.w.slice(0, i) + wrongs[0] + x.w.slice(i + mark.length), alt: x.w.slice(0, i) + wrongs[1] + x.w.slice(i + mark.length) };
}
const MARK_WHY = 'След съгласна пишем я, ю или ьо, а не ьа, йа, ьу, йу, йо: бял, люлка, шофьор.';

// --- 2. думи без ударение -------------------------------------------------------------------------------------------
/** A clitic sentence with the unstressed word joined to its neighbour: {toks, at, joined, right}. */
function cliticJoin(ctx) {
  const s = ctx.rng.pick(G(ctx).clitic_sentences || []);
  if (!s) return null;
  const toks = tokens(s.text), i = toks.indexOf(s.w);
  if (i < 0) return null;
  const left = i > 0 && isWord(toks[i - 1]) && (ctx.rng.chance(0.6) || !isWord(toks[i + 1] || ''));
  const [a, b] = left ? [i - 1, i] : [i, i + 1];
  if (!isWord(toks[b] || '')) return null;
  const joined = toks[a] + toks[b];
  const out = [...toks.slice(0, a), joined, ...toks.slice(b + 1)];
  return { s, toks, out, at: a, joined, right: `${toks[a]} ${toks[b]}` };
}
const CLITIC_WHY = 'Кратките форми на местоименията (ме, ми, го, ѝ, ни …), „ли“ и „не“ нямат свое ударение, но ги пишем отделно: дай ми, видях го, чуваш ли.';

// --- 3. сложни думи --------------------------------------------------------------------------------------------------
const cmpCut = (c) => (c.parts[1] ? [c.parts[0].length, c.parts[0].length + c.parts[1].length] : [c.parts[0].length]);
const cmpText = (c) => c.parts.filter(Boolean).join('-');
function cmpWrongs(c) {
  const [a, l, b] = c.parts, out = [];
  for (const v of ['о', 'е', 'а']) if (v !== l) out.push(a + v + b);
  out.push(`${a}${l} ${b}`, `${a}${l}-${b}`);
  return uniq(out.filter((w) => w !== c.word));
}

// --- 4. изречения ------------------------------------------------------------------------------------------------------
const PRON = new Set(['аз', 'ти', 'той', 'тя', 'то', 'ние', 'вие', 'те']);
/** The personal pronoun that can replace a subject word, from the word bank (null when unknown). */
function pronounFor(ctx, w) {
  const lo = w.toLowerCase();
  if (PRON.has(lo)) return null;
  const p = ctx.lex.proper.find((e) => e.word === w);
  if (p) return { m: 'той', f: 'тя', n: 'то' }[p.noun.gender];
  const lemma = ctx.lex.formOf.get(lo) || ctx.lex.formOf.get(lo.replace(/(ът|ят|та|то|те|а|я)$/, '')) || null;
  const e = lemma && ctx.lex.byWord.get(lemma);
  if (!e || e.pos !== 'noun') {
    const fem = { мама: 'тя', баба: 'тя', леля: 'тя', дядо: 'той', татко: 'той' }[lo];
    return fem || null;
  }
  if (e.noun.plural && (lo === e.noun.plural.w || lo === e.noun.plural.w + 'те' || lo.startsWith(e.noun.plural.w))) return 'те';
  return { m: 'той', f: 'тя', n: 'то' }[e.noun.gender];
}
const SUBJ_WHY = 'Подлогът показва за кого или за какво се говори. Питаме „кой?“ или „какво?“ заедно с думата за действието: Кой спи? — котката.';
const PRED_WHY = 'Сказуемото показва какво прави подлогът или какъв е. Питаме: какво прави?';
const simpleS = (ctx) => G(ctx).simple_sentences || [];
const complexS = (ctx) => G(ctx).complex_sentences || [];
const otherWords = (toks, skip) => toks.filter((t, i) => isWord(t) && !skip.includes(i) && !PRON.has(t.toLowerCase()) && t.length > 2);

/** A complex sentence without the comma at a joint: {toks, at (word before the comma) | -1}. */
function commaJoint(c) {
  const toks = tokens(c.text), k = toks.indexOf(',');
  if (k < 0) return { toks, at: -1, hasComma: false };
  return { toks: [...toks.slice(0, k), ...toks.slice(k + 1)], at: k - 1, hasComma: true };
}
const COMMA_WHY = 'Простите изречения в сложното отделяме със запетая. Пред „но“, „а“, „че“ има запетая; пред едно „и“ — няма.';
const linkWord = (c) => (['и', 'а', 'но', 'че', 'защото', 'когато', 'или'].includes(c.link) ? c.link : null);

// --- 5. части на речта ---------------------------------------------------------------------------------------------------
const mascNouns = (ctx) => forGrade(ctx.lex.nouns, ctx.skill).filter((e) => e.noun.gender === 'm' && e.noun.article_short?.w && /[ая]$/.test(e.noun.article_short.w));
function articlePhrase(ctx) {
  const e = pickFree(ctx, mascNouns(ctx));
  if (!e) return null;
  const short = e.noun.article_short.w, full = short.slice(0, -1) + (short.endsWith('я') ? 'ят' : 'ът'), subj = ctx.rng.chance(0.5), fr = G(ctx).article_frames || {};
  const frame = ctx.rng.pick(subj ? fr.subject || [] : fr.other || []);
  if (!frame) return null;
  const text = subj ? frame.replace('{N}', cap(full)) : frame.replace('{n}', short);
  return { e, short, full, subj, frame, text, right: subj ? full : short, wrong: subj ? short : full };
}
const ART_WHY = 'Ако на мястото на думата можем да кажем „той“, пишем пълен член (-ът, -ят): Столът е тук → Той е тук. Иначе пишем кратък член (-а, -я): Виждам стола.';

const verbs = (ctx) => forGrade(ctx.lex.verbs, ctx.skill).filter((v) => !v.prefix && v.verb?.present?.length === 6);
const END_WHY = 'Казваме „чета̀“ с ъ, но пишем а: аз чета, те четат; аз говоря, те говорят.';

const TENSE = { past: 'минало време', present: 'сегашно време', future: 'бъдеще време' };
/** A verb phrase in a tense: {text, tense, verb, p (person index)}. */
function tensePhrase(ctx, tense = ctx.rng.pick(['past', 'present', 'future'])) {
  const v = ctx.rng.pick(G(ctx).tenses || []);
  if (!v) return null;
  const p = ctx.rng.int(4), pron = (G(ctx).tense_persons || ['аз', 'ние', 'вие', 'те'])[p];
  const form = tense === 'past' ? v.past[p] : tense === 'present' ? v.present[p] : `ще ${v.present[p]}`;
  return { v, p, pron, tense, form, forms: { past: v.past[p], present: v.present[p], future: `ще ${v.present[p]}` } };
}
const TENSE_WHY = 'Сегашно време — сега (чета); минало — вече е станало (четох); бъдеще — ще стане (ще чета).';

const POS_BG = { noun: 'съществително име', adjective: 'прилагателно име', verb: 'глагол', num: 'числително име' };
const POS_BIN = { noun: 'съществителни', adjective: 'прилагателни', verb: 'глаголи', num: 'числителни' };
const NUM_WHY = 'Числителните имена назовават брой (пет, двадесет) или поред (пети, двадесети).';
const KIND_WHY = 'Бройните числителни казват колко (три ябълки). Редните казват кой поред (третата ябълка).';

// --- 6. текст ------------------------------------------------------------------------------------------------------------
const SPEECH_WHY = 'Пряката реч са точните думи на някого: пишем ги в кавички „ “ след двоеточие. Непряката реч предава думите без кавички, често с „че“, „да“, „дали“ или въпросителна дума.';
function badDirect(d) {
  return [d.replace(':', ''), d.replace(/[„“]/g, '')].filter((x) => x !== d);
}
function badIndirect(s) {
  const out = [];
  if (s.indirect.includes(', че ')) out.push(s.indirect.replace(', че ', ' че '));
  const q = s.direct.match(/„(.*)“/);
  if (q) out.push(s.direct.replace(':', ',').replace(/[„“]/g, '').replace(/,\s*(\S)/, (m, ch) => `, че ${ch.toLowerCase()}`));
  out.push(s.direct.replace(/:\s*„/, ' „').replace('“', '“'));
  return uniq(out.filter((x) => x !== s.indirect));
}

// ======================================================================================================================
export const G4 = {
  sort: {
    'g4.phon.hard_soft': softSort,
    'g4.spell.soft_marks': (ctx) => {
      const ps = [];
      for (let t = 0; t < 12 && ps.length < 6; t++) { const g = softGap(ctx); if (g && !ps.some((x) => x.lemma === g.lemma)) ps.push(g); }
      const bin = (m) => (m === 'ьо' ? 1 : 0);
      return sortItem(ctx, ['я или ю', 'ьо'], ps.map((g) => ({ text: g.gapped, bin: bin(g.mark) })), { question: 'Какво липсва: я, ю или ьо?', terms: ['меки съгласни звукове'],
        explain: MARK_WHY, words: uniq(ps.map((g) => g.lemma)) });
    },
    'g4.spell.clitics': (ctx) => {
      const cs = [];
      for (let t = 0; t < 20 && cs.length < 5; t++) { const j = cliticJoin(ctx); if (j && !cs.some((c) => c.right === j.right)) cs.push(j); }
      const cards = cs.map((j, i) => ({ text: i % 2 ? j.joined : j.right, bin: i % 2 }));
      return sortItem(ctx, ['правилно', 'грешно'], cards, { question: 'Правилно ли е написано?', terms: ['ударение'], explain: CLITIC_WHY });
    },
    'g4.spell.er_el': (ctx) => {
      const r = ctx.rng.chance(0.55), pool = (G(ctx).er_el || []).filter((e) => (r ? ['ръ', 'ър'] : ['лъ', 'ъл']).includes(e.fill));
      const bins = r ? ['ръ', 'ър'] : ['лъ', 'ъл'], ps = ctx.rng.sample(pool, Math.min(5, pool.length));
      return sortItem(ctx, bins, ps.map((e) => ({ text: e.gap, bin: bins.indexOf(e.fill) })), { question: 'Какво липсва?', terms: ['дума'],
        explain: ps.map((e) => `${e.word} (${e.form})`).join(', '), words: ps.map((e) => `g4:${e.word}`) });
    },
    'g4.morph.compound': (ctx) => {
      const cs = ctx.rng.sample(G(ctx).compounds || [], 3), ns = ctx.rng.sample(G(ctx).not_compounds || [], 3);
      return sortItem(ctx, ['сложни думи', 'не са сложни'], [...cs.map((c) => ({ text: c.word, bin: 0 })), ...ns.map((w) => ({ text: w, bin: 1 }))],
        { question: 'Коя дума има два корена?', terms: ['сложна дума', 'корен'], explain: cs.map(cmpText).join(', ') + ' — по два корена.' });
    },
    'g4.spell.compound': (ctx) => {
      const cs = ctx.rng.sample(G(ctx).compounds || [], 3), hs = ctx.rng.sample(G(ctx).compounds_hyphen || [], 2);
      return sortItem(ctx, ['пишем слято', 'пишем с тире'], [...cs.map((c) => ({ text: c.parts.filter(Boolean).join(' + '), bin: 0 })), ...hs.map((h) => ({ text: h.word.replace('-', ' + '), bin: 1 }))],
        { question: 'Как пишем сложната дума: слято или с тире?', terms: ['сложна дума'], explain: `Слято: ${cs.map((c) => c.word).join(', ')}. С тире: ${hs.map((h) => h.word).join(', ')} — двете части са равноправни.` });
    },
    'g4.lex.antonyms': (ctx) => {
      const ant = ctx.rng.sample(G(ctx).antonyms || [], 3), syn = sampleFree(ctx, ctx.lex.synonyms.filter((g) => g.words.length >= 2), 2, (g) => g.words[0]);
      if (!syn) return null;
      return sortItem(ctx, ['антоними', 'не са антоними'], [...ant.map(([a, b]) => ({ text: `${a} — ${b}`, bin: 0 })), ...syn.map((g) => ({ text: `${g.words[0]} — ${g.words[1]}`, bin: 1 }))],
        { question: 'Двете думи с противоположно значение ли са?', terms: ['антоними'], explain: 'Антонимите имат противоположно значение: голям — малък.' });
    },
    'g4.lex.antonyms_context': (ctx) => {
      const gs = ctx.rng.sample(G(ctx).antonyms_context || [], 2), cards = [];
      gs.forEach((g, i) => {
        const u = ctx.rng.pick(g.uses), other = g.uses.find((x) => x !== u);
        cards.push({ text: `${u.phrase} → ${u.antonym}`, bin: 0 });
        if (other) cards.push({ text: `${u.phrase} → ${other.antonym}`, bin: 1 });
        if (i === 0) { const v = g.uses.find((x) => x !== u && x !== other); if (v) cards.push({ text: `${v.phrase} → ${v.antonym}`, bin: 0 }); }
      });
      return sortItem(ctx, ['вярно', 'грешно'], cards, { question: 'Вярно ли е намерен антонимът в израза?', terms: ['антоними'],
        explain: gs.map((g) => g.uses.map((u) => `${u.phrase} — ${u.antonym}`).join('; ')).join('; ') });
    },
    'g4.lex.syn_vs_ant': (ctx) => {
      const ant = ctx.rng.sample(G(ctx).antonyms || [], 3), syn = sampleFree(ctx, ctx.lex.synonyms.filter((g) => g.words.length >= 2), 3, (g) => g.words[0]);
      if (!syn) return null;
      return sortItem(ctx, ['синоними', 'антоними'], [...syn.map((g) => ({ text: `${g.words[0]} — ${g.words[1]}`, bin: 0 })), ...ant.map(([a, b]) => ({ text: `${a} — ${b}`, bin: 1 }))],
        { question: 'Синоними или антоними?', terms: ['синоними', 'антоними'], explain: 'Синонимите имат близко значение (смел — храбър), антонимите — противоположно (смел — страхлив).' });
    },
    'g4.syn.predicate': (ctx) => {
      const ss = ctx.rng.sample(simpleS(ctx), 5);
      return sortItem(ctx, ['подлог', 'сказуемо'], ss.map((s, i) => ({ text: s.text, hl: i % 2 ? s.pred : s.subj, bin: i % 2 })),
        { question: 'Отбелязаната дума подлог ли е, или сказуемо?', terms: ['подлог', 'сказуемо'], explain: `${SUBJ_WHY} ${PRED_WHY}`, words: ss.map((s) => sentKey(s.text)) });
    },
    'g4.syn.simple_complex': (ctx) => {
      const ss = ctx.rng.sample(simpleS(ctx), 3), cs = ctx.rng.sample(complexS(ctx), 3);
      return sortItem(ctx, ['прости изречения', 'сложни изречения'], [...ss.map((s) => ({ text: s.text, bin: 0 })), ...cs.map((c) => ({ text: c.text, bin: 1 }))],
        { question: 'Просто или сложно е изречението?', terms: ['просто изречение', 'сложно изречение', 'сказуемо'], explain: 'Простото изречение има едно сказуемо, сложното — две или повече.',
          words: [...ss, ...cs].map((x) => sentKey(x.text)) });
    },
    'g4.syn.clause_count': (ctx) => {
      const three = complexS(ctx).filter((c) => c.preds.length === 3), two = complexS(ctx).filter((c) => c.preds.length === 2);
      const cards = [...ctx.rng.sample(two, 3).map((c) => ({ text: c.text, bin: 0 })), ...ctx.rng.sample(three, 1 + ctx.rng.int(2)).map((c) => ({ text: c.text, bin: 1 }))];
      return sortItem(ctx, ['от две прости изречения', 'от три прости изречения'], cards, { question: 'От колко прости изречения е съставено?',
        terms: ['просто изречение', 'сложно изречение', 'сказуемо'], explain: 'Броим сказуемите: колкото са сказуемите, толкова са простите изречения.' });
    },
    'g4.syn.link': (ctx) => {
      const pool = complexS(ctx).filter((c) => c.link !== 'mixed'), a = ctx.rng.sample(pool.filter((c) => c.link === 'none'), 3), b = ctx.rng.sample(pool.filter((c) => c.link !== 'none'), 3);
      return sortItem(ctx, ['свързани със съюз', 'свързани без съюз'], [...b.map((c) => ({ text: c.text, bin: 0 })), ...a.map((c) => ({ text: c.text, bin: 1 }))],
        { question: 'Как са свързани простите изречения?', terms: ['съюз', 'сложно изречение', 'просто изречение'], explain: 'Със съюз: и, а, но, че, защото, когато. Без съюз: само със запетая.' });
    },
    'g4.punct.complex_comma': (ctx) => {
      const cs = ctx.rng.sample(complexS(ctx).filter((c) => c.preds.length === 2 && c.link !== 'когато'), 5);
      const cards = cs.map((c) => {
        const has = c.text.includes(',');
        const text = has ? c.text.replace(',', ' _') : c.text.replace(` ${c.link} `, ` _ ${c.link} `);
        return { text, bin: has ? 0 : 1 };
      });
      return sortItem(ctx, ['на мястото на _ има запетая', 'няма запетая'], cards, { question: 'Трябва ли запетая на мястото на _?', terms: ['запетая', 'сложно изречение', 'съюз'], explain: COMMA_WHY });
    },
    'g4.noun.article': (ctx) => {
      const ps = [];
      for (let t = 0; t < 12 && ps.length < 5; t++) { const p = articlePhrase(ctx); if (p && !ps.some((x) => x.e === p.e)) ps.push(p); }
      return sortItem(ctx, ['пълен член', 'кратък член'], ps.map((p) => ({ text: p.text, bin: p.subj ? 0 : 1 })), { question: 'Пълен или кратък член има съществителното?',
        terms: ['определителен член'], explain: ART_WHY, words: uniq(ps.map((p) => p.e.word)) });
    },
    'g4.verb.endings': (ctx) => {
      const vs = sampleFree(ctx, verbs(ctx).filter((v) => /[ая]т$/.test(v.verb.present[5].w)), 5);
      if (!vs) return null;
      return sortItem(ctx, ['-ат', '-ят'], vs.map((v) => { const w = v.verb.present[5].w; return { text: `те ${w.slice(0, -2)}_т`, bin: w.endsWith('ят') ? 1 : 0 }; }),
        { question: 'Как пишем окончанието: -ат или -ят?', terms: ['глагол'], explain: `${vs.map((v) => `те ${v.verb.present[5].w}`).join(', ')}. ${END_WHY}`, words: vs.map((v) => v.word) });
    },
    'g4.verb.first_person': (ctx) => {
      const vs = sampleFree(ctx, verbs(ctx), 6);
      if (!vs) return null;
      const bin = (w) => (w.endsWith('м') ? 2 : w.endsWith('я') ? 1 : w.endsWith('а') ? 0 : -1);
      const cards = vs.map((v) => ({ text: `аз ${v.verb.present[0].w}`, bin: bin(v.verb.present[0].w) })).filter((c) => c.bin >= 0);
      return sortItem(ctx, ['-а', '-я', '-м'], cards, { question: 'С какво завършва глаголът за „аз“?', terms: ['глагол', 'лице'],
        explain: 'Аз чета, аз пиша (-а); аз мисля, аз играя (-я); аз рисувам, аз гледам (-м).', words: vs.map((v) => v.word) });
    },
    'g4.verb.tense': (ctx) => {
      const ps = ['past', 'present', 'future', ctx.rng.pick(['past', 'present', 'future']), ctx.rng.pick(['past', 'present', 'future'])].map((t) => tensePhrase(ctx, t)).filter(Boolean);
      const keys = Object.keys(TENSE);
      return sortItem(ctx, keys.map((k) => TENSE[k]), ps.map((p) => ({ text: `${p.pron} ${p.form}`, bin: keys.indexOf(p.tense) })),
        { question: 'В какво време е глаголът?', terms: ['време на глагола'], explain: TENSE_WHY });
    },
    'g4.verb.tense_use': (ctx) => {
      const tw = G(ctx).time_words || {}, keys = ['past', 'present', 'future'], bins = keys.map((k) => (tw[k] || [])[0]);
      if (bins.some((b) => !b)) return null;
      const ps = [...keys, ctx.rng.pick(keys), ctx.rng.pick(keys)].map((t) => tensePhrase(ctx, t)).filter(Boolean);
      return sortItem(ctx, bins.map((b) => `${b} …`), ps.map((p) => ({ text: `${p.pron} ${p.form}`, bin: keys.indexOf(p.tense) })),
        { question: 'Кога се случва? Подреди.', terms: ['време на глагола'], explain: TENSE_WHY });
    },
    'g4.num.numeral': (ctx) => {
      const ns = ctx.rng.sample([...(G(ctx).numerals?.cardinal || []), ...(G(ctx).numerals?.ordinal || [])], 3);
      const nouns = sampleFree(ctx, forGrade(ctx.lex.nouns, ctx.skill), 3);
      if (!nouns) return null;
      return sortItem(ctx, ['числителни имена', 'съществителни имена'], [...ns.map((w) => ({ text: w, bin: 0 })), ...nouns.map((e) => ({ text: e.word, bin: 1 }))],
        { question: 'Числително или съществително име?', terms: ['числително име', 'съществително име'], explain: NUM_WHY, words: nouns.map((e) => e.word) });
    },
    'g4.num.kinds': (ctx) => {
      const n = G(ctx).numerals || {}, c = ctx.rng.sample(n.cardinal || [], 3), o = ctx.rng.sample(n.ordinal || [], 3);
      return sortItem(ctx, ['бройни', 'редни'], [...c.map((w) => ({ text: w, bin: 0 })), ...o.map((w) => ({ text: w, bin: 1 }))],
        { question: 'Бройно или редно е числителното?', terms: ['числително бройно име', 'числително редно име'], explain: KIND_WHY });
    },
    'g4.pos.usage': (ctx) => {
      const pool = forGrade(ctx.lex.words.filter((e) => !e.prefix && (e.pos !== 'noun' || e.noun.kind === 'common')), ctx.skill);
      const pick = (pos) => sampleFree(ctx, pool.filter((e) => e.pos === pos), 1);
      const n = pick('noun'), a = pick('adjective'), v = pick('verb'), num = ctx.rng.pick(G(ctx).numerals?.cardinal || []);
      if (!n || !a || !v || !num) return null;
      const extra = sampleFree(ctx, pool.filter((e) => ['noun', 'adjective', 'verb'].includes(e.pos) && ![n[0], a[0], v[0]].includes(e)), 1);
      const keys = ['noun', 'adjective', 'verb', 'num'];
      const cards = [{ text: n[0].word, bin: 0 }, { text: a[0].word, bin: 1 }, { text: v[0].word, bin: 2 }, { text: num, bin: 3 }, ...(extra ? [{ text: extra[0].word, bin: keys.indexOf(extra[0].pos) }] : [])];
      return sortItem(ctx, keys.map((k) => POS_BIN[k]), cards, { question: 'Каква част на речта е думата?', terms: ['част на речта', 'съществително име', 'прилагателно име', 'глагол', 'числително име'],
        explain: 'Съществителното назовава предмет, прилагателното — признак, глаголът — действие, числителното — брой или поред.', words: [n[0], a[0], v[0], ...(extra || [])].map((e) => e.word) });
    },
    'g4.text.direct_speech': (ctx) => {
      const ss = ctx.rng.sample(G(ctx).speech || [], 4), cards = ss.map((s, i) => ({ text: i % 2 ? s.indirect : s.direct, bin: i % 2 }));
      return sortItem(ctx, ['пряка реч', 'непряка реч'], cards, { question: 'Пряка или непряка реч?', terms: ['пряка реч', 'непряка реч'], explain: SPEECH_WHY });
    },
    'g4.text.to_indirect': (ctx) => {
      const ss = ctx.rng.sample(G(ctx).speech || [], 4), cards = [];
      ss.forEach((s, i) => { const b = badIndirect(s); if (i % 2 && b.length) cards.push({ text: ctx.rng.pick(b), bin: 1 }); else cards.push({ text: s.indirect, bin: 0 }); });
      return sortItem(ctx, ['правилно предадено', 'има грешка'], cards, { question: 'Правилно ли са предадени думите с непряка реч?', terms: ['непряка реч'], explain: SPEECH_WHY });
    },
  },

  count: {
    'g4.phon.hard_soft': softCount,
    'g4.syn.simple_complex': (ctx) => {
      const s = ctx.rng.chance(0.4) ? { text: ctx.rng.pick(simpleS(ctx)).text, n: 1 } : (() => { const c = ctx.rng.pick(complexS(ctx)); return { text: c.text, n: c.preds.length }; })();
      return choice(ctx.rng, String(s.n), ['1', '2', '3', '4'].filter((x) => x !== String(s.n)).slice(0, 2), { question: 'Колко сказуеми има в изречението?', display: s.text,
        key: `count:pred:${s.text}`, words: [sentKey(s.text)], terms: ['сказуемо', 'просто изречение', 'сложно изречение'], explain: s.n === 1 ? 'Едно сказуемо — просто изречение.' : `${s.n} сказуеми — сложно изречение.` });
    },
    'g4.syn.clause_count': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx));
      return choice(ctx.rng, String(c.preds.length), ['1', '2', '3', '4'].filter((x) => x !== String(c.preds.length)).slice(0, 2), {
        question: 'От колко прости изречения е съставено сложното изречение?', display: c.text, key: `count:cl:${c.text}`, words: [sentKey(c.text)],
        terms: ['просто изречение', 'сложно изречение', 'сказуемо'], explain: `Сказуемите са ${c.preds.join(', ')}: ${c.preds.length} прости изречения.` });
    },
  },

  family: {
    'g4.phon.hard_soft': softOdd,
    'g4.morph.compound': (ctx) => {
      const cs = ctx.rng.sample(G(ctx).compounds || [], 3), n = ctx.rng.pick(G(ctx).not_compounds || []);
      return oddItem(ctx, cs.map((c) => c.word), n, { question: 'Коя дума не е сложна?', terms: ['сложна дума', 'корен'], words: [],
        explain: `${cs.map(cmpText).join(', ')} имат по два корена; ${n} — не.` });
    },
    'g4.morph.compound_make': (ctx) => {
      const cs = ctx.rng.sample(G(ctx).compounds || [], 3);
      return groupsItem(ctx, cs.map((c) => ({ label: `${c.from[0]} + ${c.from[1]}`, words: [c.word, ...c.from] })), { question: 'Събери всяка сложна дума с двете думи, от които е направена.',
        terms: ['сложна дума'], explain: cs.map((c) => `${c.from[0]} + ${c.from[1]} → ${c.word}`).join('; ') });
    },
    'g4.lex.antonyms': (ctx) => {
      const ps = ctx.rng.sample(G(ctx).antonyms || [], 4);
      return groupsItem(ctx, ps.map(([a, b]) => ({ label: 'антоними', words: [a, b] })), { question: 'Намери двойките думи с противоположно значение.', terms: ['антоними'],
        explain: ps.map(([a, b]) => `${a} — ${b}`).join(', ') });
    },
    'g4.lex.syn_vs_ant': (ctx) => {
      const ps = ctx.rng.sample(G(ctx).antonyms || [], 2), syn = sampleFree(ctx, ctx.lex.synonyms.filter((g) => g.words.length >= 2), 2, (g) => g.words[0]);
      if (!syn) return null;
      return groupsItem(ctx, [...ps.map(([a, b]) => ({ label: 'антоними', words: [a, b] })), ...syn.map((g) => ({ label: 'синоними', words: g.words.slice(0, 2) }))],
        { question: 'Намери двойките: синоними или антоними.', terms: ['синоними', 'антоними'], explain: 'Синонимите имат близко значение, антонимите — противоположно.' });
    },
    'g4.num.numeral': (ctx) => {
      const all = [...(G(ctx).numerals?.cardinal || []), ...(G(ctx).numerals?.ordinal || [])], nouns = sampleFree(ctx, forGrade(ctx.lex.nouns, ctx.skill), 3);
      if (!nouns) return null;
      if (ctx.rng.chance(0.5)) return oddItem(ctx, nouns.map((e) => e.word), ctx.rng.pick(all), { question: 'Коя дума е числително име?', terms: ['числително име'], words: nouns.map((e) => e.word), explain: NUM_WHY });
      return oddItem(ctx, ctx.rng.sample(all, 3), nouns[0].word, { question: 'Коя дума не е числително име?', terms: ['числително име'], words: [nouns[0].word], explain: NUM_WHY });
    },
    'g4.num.kinds': (ctx) => {
      const n = G(ctx).numerals || {};
      return groupsItem(ctx, [{ label: 'бройни числителни', words: ctx.rng.sample(n.cardinal || [], 3) }, { label: 'редни числителни', words: ctx.rng.sample(n.ordinal || [], 3) }],
        { question: 'Раздели числителните на две групи.', terms: ['числително бройно име', 'числително редно име'], explain: KIND_WHY });
    },
    'g4.pos.usage': (ctx) => {
      const pool = forGrade(ctx.lex.words.filter((e) => !e.prefix && (e.pos !== 'noun' || e.noun.kind === 'common')), ctx.skill);
      const gs = [];
      for (const pos of ctx.rng.sample(['noun', 'adjective', 'verb'], 2)) { const ws = sampleFree(ctx, pool.filter((e) => e.pos === pos), 3); if (!ws) return null; gs.push({ label: POS_BIN[pos], words: ws.map((e) => e.word) }); }
      gs.push({ label: POS_BIN.num, words: ctx.rng.sample(G(ctx).numerals?.cardinal || [], 3) });
      return groupsItem(ctx, gs, { question: 'Раздели думите по части на речта.', terms: ['част на речта', 'съществително име', 'прилагателно име', 'глагол', 'числително име'],
        explain: 'Предмет — съществително; признак — прилагателно; действие — глагол; брой — числително.', words: gs.slice(0, 2).flatMap((g) => g.words) });
    },
  },

  gap: {
    'g4.spell.soft_marks': (ctx) => {
      const g = softGap(ctx);
      if (!g) return null;
      return choice(ctx.rng, g.mark, g.wrongs, { question: 'Какво липсва?', display: g.gapped, key: `gap:soft:${g.form}`, words: [g.lemma], terms: ['меки съгласни звукове'], explain: `${g.form}. ${MARK_WHY}` });
    },
    'g4.spell.er_el': (ctx) => {
      const e = ctx.rng.pick(G(ctx).er_el || []);
      if (!e) return null;
      return choice(ctx.rng, e.fill, [e.other], { question: 'Какво липсва?', display: e.gap, key: `gap:erel:${e.word}`, words: [`g4:${e.word}`], terms: ['дума'],
        explain: `Пишем „${e.word}“ (сравни: ${e.form}).` });
    },
    'g4.spell.stv': (ctx) => {
      const e = ctx.rng.pick(G(ctx).stv || []);
      if (!e) return null;
      return choice(ctx.rng, show(e.fill), [show(e.other)], { question: 'Какво липсва?', display: e.gap, key: `gap:stv:${e.word}`, words: [`g4:${e.word}`], terms: ['група съгласни'],
        explain: e.fill ? `${e.word} — провери със сродната дума „${e.check}“: там ${e.fill} се чува.` : `${e.word} — в „${e.check}“ няма ${e.other}, затова и тук не пишем ${e.other}.` });
    },
    'g4.spell.compound': (ctx) => {
      const c = ctx.rng.pick((G(ctx).compounds || []).filter((x) => x.parts[1]));
      if (!c) return null;
      return choice(ctx.rng, c.parts[1], ['о', 'е', 'а'].filter((v) => v !== c.parts[1]), { question: 'Коя гласна свързва двата корена?', display: `${c.parts[0]}_${c.parts[2]}`,
        key: `gap:cmp:${c.word}`, words: [`g4:${c.word}`], terms: ['сложна дума'], explain: `${cmpText(c)}: ${c.from[0]} + ${c.from[1]}.` });
    },
    'g4.noun.article': (ctx) => {
      const p = articlePhrase(ctx);
      if (!p) return null;
      const display = p.subj ? p.frame.replace('{N}', '_') : p.frame.replace('{n}', '_');
      return choice(ctx.rng, p.subj ? cap(p.full) : p.short, [p.subj ? cap(p.short) : p.full], { question: 'Коя форма е правилна?', display, key: `gap:art:${p.e.word}:${p.frame}`,
        words: [p.e.word], terms: ['определителен член'], explain: ART_WHY });
    },
    'g4.verb.endings': (ctx) => {
      const v = pickFree(ctx, verbs(ctx).filter((x) => /[ая]$/.test(x.verb.present[0].w) && /[ая]т$/.test(x.verb.present[5].w)));
      if (!v) return null;
      const pl = ctx.rng.chance(0.5), w = pl ? v.verb.present[5].w : v.verb.present[0].w, i = pl ? w.length - 2 : w.length - 1;
      return choice(ctx.rng, w[i], ['ъ'], { question: 'Коя буква пишем?', display: `${pl ? 'те' : 'аз'} ${w.slice(0, i)}_${w.slice(i + 1)}`, key: `gap:end:${w}`, words: [v.word],
        terms: ['глагол'], explain: `${pl ? 'те' : 'аз'} ${w}. ${END_WHY}` });
    },
    'g4.num.spelling': (ctx) => {
      const e = ctx.rng.pick(G(ctx).numeral_spelling || []);
      if (!e) return null;
      return choice(ctx.rng, show(e.fill), [show(e.other)], { question: 'Какво липсва?', display: e.gap, key: `gap:num:${e.word}`, words: [`g4:${e.word}`], terms: ['числително име'], explain: `Пишем „${e.word}“.` });
    },
    'g4.text.to_indirect': (ctx) => {
      const s = ctx.rng.pick((G(ctx).speech || []).filter((x) => / (че|да|дали|кой|кога|къде|колко) /.test(x.indirect)));
      if (!s) return null;
      const m = s.indirect.match(/ (че|да|дали|кой|кога|къде|колко) /), w = m[1];
      const display = s.indirect.slice(0, m.index) + ' _ ' + s.indirect.slice(m.index + m[0].length);
      return choice(ctx.rng, w, ['че', 'да', 'дали', 'кой'].filter((x) => x !== w).slice(0, 2), { question: 'Коя дума липсва?', display: `${s.direct}\n→ ${display}`,
        key: `gap:ind:${s.direct}`, words: [sentKey(s.direct)], terms: ['пряка реч', 'непряка реч'], explain: `${s.indirect} ${SPEECH_WHY}` });
    },
  },

  hunt: {
    'g4.spell.soft_marks': (ctx) => {
      const ps = [];
      for (let t = 0; t < 12 && ps.length < 6; t++) { const g = softGap(ctx); if (g && !ps.some((x) => x.lemma === g.lemma)) ps.push({ right: g.form, wrong: ctx.rng.pick([g.wrongForm, g.alt]), word: g.lemma }); }
      return wordList(ctx, ps, { question: 'Има ли грешно написана дума?', terms: ['меки съгласни звукове'], explain: MARK_WHY });
    },
    'g4.spell.clitics': (ctx) => {
      const j = cliticJoin(ctx);
      if (!j) return null;
      const ok = ctx.rng.chance(0.2);
      return { kind: 'tapword', layout: 'sentence', tokens: ok ? j.toks : j.out, wrong: ok ? [] : [j.at], fixes: ok ? {} : { [j.at]: j.right }, allowNone: true,
        question: 'Има ли думи, написани слято, които трябва да са отделно?', key: `hunt:clit:${j.s.text}:${ok ? 0 : j.joined}`, words: [sentKey(j.s.text)], terms: ['ударение'], explain: CLITIC_WHY };
    },
    'g4.spell.er_el': (ctx) => wordList(ctx, (G(ctx).er_el || []).map((e) => ({ right: e.word, wrong: e.gap.replace('_', e.other), word: `g4:${e.word}` })),
      { question: 'Има ли грешно написана дума?', terms: ['дума'], explain: 'Запомни: връх, но върхове; кръв, но кървав; вълк, вълна, сълза; глътка.' }),
    'g4.spell.stv': (ctx) => wordList(ctx, (G(ctx).stv || []).map((e) => ({ right: e.word, wrong: e.gap.replace('_', e.other), word: `g4:${e.word}` })),
      { question: 'Има ли грешно написана дума?', terms: ['група съгласни'], explain: 'Провери със сродна дума: детство — дете, радостна — радост, празник — празен.' }),
    'g4.spell.compound': (ctx) => wordList(ctx, [...(G(ctx).compounds || []).map((c) => ({ right: c.word, wrong: ctx.rng.pick(cmpWrongs(c)), word: `g4:${c.word}` })),
      ...(G(ctx).compounds_hyphen || []).map((h) => ({ right: h.word, wrong: h.word.replace('-', ''), word: `g4:${h.word}` }))],
    { question: 'Има ли грешно написана сложна дума?', terms: ['сложна дума'], explain: 'Повечето сложни думи пишем слято, с о или е между корените: водопад, мореплавател. С тире пишем две равни части: вагон-ресторант, синьо-бял.' }),
    'g4.lex.antonyms_context': (ctx) => wordList(ctx, (G(ctx).antonyms_context || []).flatMap((g) => g.uses.map((u) => {
      const other = g.uses.find((x) => x !== u);
      const noun = u.phrase.slice(g.word.length + 1);
      return { right: `${u.phrase} — ${u.antonym} ${noun}`, wrong: other ? `${u.phrase} — ${other.antonym} ${noun}` : null, word: `ant:${u.phrase}` };
    })), { question: 'Има ли грешно намерен антоним?', terms: ['антоними'], explain: 'Една дума може да има различни антоними: стар човек — млад човек, стар хляб — пресен хляб.' }),
    'g4.punct.complex_comma': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx).filter((x) => x.preds.length === 2));
      if (!c) return null;
      const toks = tokens(c.text);
      if (c.text.includes(',')) {
        const j = commaJoint(c), ok = ctx.rng.chance(0.25);
        return { kind: 'tapword', layout: 'sentence', tokens: ok ? toks : j.toks, wrong: ok ? [] : [j.at], fixes: ok ? {} : { [j.at]: `${j.toks[j.at]},` }, allowNone: true,
          question: 'Има ли грешка в запетаите?', key: `hunt:comma:${c.text}:${ok}`, words: [sentKey(c.text)], terms: ['запетая', 'сложно изречение'], explain: `${c.text} ${COMMA_WHY}` };
      }
      const k = toks.indexOf(c.link), ok = ctx.rng.chance(0.3);
      if (k < 1) return null;
      const bad = [...toks.slice(0, k), ',', ...toks.slice(k)];
      return { kind: 'tapword', layout: 'sentence', tokens: ok ? toks : bad, wrong: ok ? [] : [k], fixes: ok ? {} : { [k]: '(без запетая)' }, allowNone: true,
        question: 'Има ли грешка в запетаите?', key: `hunt:comma:${c.text}:${ok}`, words: [sentKey(c.text)], terms: ['запетая', 'сложно изречение', 'съюз'], explain: `${c.text} ${COMMA_WHY}` };
    },
    'g4.syn.transform': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx).filter((x) => x.parts?.length === 2 && ['и', 'а', 'но'].includes(x.link)));
      if (!c) return null;
      const toks = tokens(c.text), k = toks.indexOf(c.link), ok = ctx.rng.chance(0.25);
      if (k < 1) return null;
      // the joint written as two sentences: "Слънцето изгря. И птиците запяха."
      const bad = toks.filter((t) => t !== ',').map((t, i, a) => (i === a.indexOf(c.link) ? cap(t) : t));
      const at = bad.indexOf(cap(c.link));
      bad.splice(at, 0, '.');
      return { kind: 'tapword', layout: 'sentence', tokens: ok ? toks : bad, wrong: ok ? [] : [at], fixes: ok ? {} : { [at]: c.link === 'и' ? `(без точка; „${c.link}“ с малка буква)` : `, ${c.link} (с малка буква)` }, allowNone: true,
        question: 'Свързахме две изречения в едно. Има ли грешка?', key: `hunt:join:${c.text}:${ok}`, words: [sentKey(c.text)], terms: ['сложно изречение', 'съюз'], explain: `${c.text} ${COMMA_WHY}` };
    },
    'g4.noun.article': (ctx) => {
      const p = articlePhrase(ctx);
      if (!p) return null;
      const ok = ctx.rng.chance(0.25), toks = tokens(p.text), i = toks.findIndex((t) => t.toLowerCase() === p.right);
      if (i < 0) return null;
      const bad = toks.slice();
      bad[i] = p.subj ? cap(p.wrong) : p.wrong;
      return { kind: 'tapword', layout: 'sentence', tokens: ok ? toks : bad, wrong: ok ? [] : [i], fixes: ok ? {} : { [i]: toks[i] }, allowNone: true,
        question: 'Има ли грешка в члена?', key: `hunt:art:${p.text}:${ok}`, words: [p.e.word], terms: ['определителен член'], explain: ART_WHY };
    },
    'g4.verb.endings': (ctx) => wordList(ctx, verbs(ctx).flatMap((v) => {
      const p = v.verb.present, out = [];
      if (/[ая]$/.test(p[0].w)) out.push({ right: `аз ${p[0].w}`, wrong: `аз ${p[0].w.slice(0, -1)}ъ`, word: v.word });
      if (/[ая]т$/.test(p[5].w)) out.push({ right: `те ${p[5].w}`, wrong: `те ${p[5].w.slice(0, -2)}ът`, word: v.word });
      return out.length ? [ctx.rng.pick(out)] : [];
    }), { question: 'Има ли грешка?', terms: ['глагол'], explain: END_WHY }),
    'g4.verb.first_person': (ctx) => wordList(ctx, verbs(ctx).map((v) => {
      const p = v.verb.present, one = p[0].w;
      const wrong = one.endsWith('м') ? `аз ${p[2].w}` : ctx.rng.chance(0.5) ? `аз ${p[3].w}` : `аз ${one}м`;
      return { right: `аз ${one}`, wrong, word: v.word };
    }), { question: 'Има ли грешка?', terms: ['глагол', 'лице'], explain: 'За „аз“: аз чета (-а), аз говоря (-я), аз рисувам (-м). Не казваме „аз четем“ — това е за „ние“.' }),
    'g4.verb.tense_use': (ctx) => {
      const tw = G(ctx).time_words || {}, p = tensePhrase(ctx);
      if (!p || !tw[p.tense]) return null;
      const time = ctx.rng.pick(tw[p.tense]), ok = ctx.rng.chance(0.25), wrongT = ctx.rng.pick(['past', 'present', 'future'].filter((t) => t !== p.tense));
      const form = ok ? p.form : p.forms[wrongT];
      const toks = tokens(`${time} ${p.pron} ${form} ${p.v.obj}.`), fs = tokens(form), at = findSeq(toks, form);
      if (at < 0) return null;
      const wrong = ok ? [] : fs.map((_, j) => at + j);
      return { kind: 'tapword', layout: 'sentence', tokens: toks, wrong, fixes: ok ? {} : { [wrong[wrong.length - 1]]: p.form }, allowNone: true,
        question: 'Подходящо ли е времето на глагола?', key: `hunt:tense:${toks.join(' ')}`, words: [`verb:${p.v.verb}`], terms: ['време на глагола'], explain: `${time} ${p.pron} ${p.form} ${p.v.obj}. ${TENSE_WHY}` };
    },
    'g4.num.spelling': (ctx) => wordList(ctx, (G(ctx).numeral_spelling || []).map((e) => ({ right: e.word, wrong: ctx.rng.pick(e.wrong), word: `g4:${e.word}` })),
      { question: 'Има ли грешно написано числително?', terms: ['числително име'], explain: 'Пишем: петдесет, шестдесет, шестнадесет, шестстотин, седемстотин, двеста, триста.' }),
    'g4.text.direct_speech': (ctx) => wordList(ctx, (G(ctx).speech || []).map((s) => ({ right: s.direct, wrong: ctx.rng.pick(badDirect(s.direct)), word: sentKey(s.direct) })),
      { question: 'Има ли грешка в записа на пряката реч?', terms: ['пряка реч'], explain: SPEECH_WHY }, 3),
    'g4.text.edit': (ctx) => {
      const r = ctx.rng.pick(G(ctx).repeats || []);
      if (!r) return null;
      const toks = tokens(r.text), first = toks.indexOf(r.word), i = toks.indexOf(r.word, first + 1);
      if (i < 0) return null;
      return { kind: 'tapword', layout: 'sentence', tokens: toks, wrong: [i], fixes: { [i]: r.fix }, allowNone: false, single: true,
        question: 'Коя дума се повтаря и е добре да я заменим?', key: `hunt:rep:${r.text}`, words: [sentKey(r.text)], terms: ['редактиране', 'текст'],
        explain: `Заменяме повторената дума с местоимение: „${r.fix}“.` };
    },
  },

  shop: {
    'g4.spell.soft_marks': (ctx) => {
      const g = softGap(ctx);
      if (!g) return null;
      return choice(ctx.rng, g.form, [g.wrongForm, g.alt], { question: 'Как се пише правилно?', key: `shop:soft:${g.form}`, words: [g.lemma], terms: ['меки съгласни звукове'], explain: MARK_WHY });
    },
    'g4.spell.clitics': (ctx) => {
      const j = cliticJoin(ctx);
      if (!j) return null;
      return choice(ctx.rng, j.right, [j.joined], { question: 'Как се пише правилно?', display: j.s.text.replace(j.right, '_'), key: `shop:clit:${j.right}`, words: [sentKey(j.s.text)],
        terms: ['ударение'], explain: CLITIC_WHY });
    },
    'g4.spell.stv': (ctx) => {
      const es = G(ctx).stv || [], e = ctx.rng.pick(es.filter((x) => x.fill));
      if (!e) return null;
      return choice(ctx.rng, e.check, ctx.rng.sample(es.filter((x) => x.check !== e.check).map((x) => x.check), 2), { question: `С коя сродна дума проверяваме „${e.word}“?`,
        key: `shop:stv:${e.word}`, words: [`g4:${e.word}`], terms: ['сродни думи'], explain: `${e.word} — ${e.check}: в „${e.check}“ ${e.fill} се чува ясно.` });
    },
    'g4.morph.compound_make': (ctx) => {
      const c = ctx.rng.pick(G(ctx).compounds || []);
      if (!c) return null;
      const w = cmpWrongs(c).slice(0, 2);
      return choice(ctx.rng, c.word, w, { question: 'Каква сложна дума правим от двете думи?', display: `${c.from[0]} + ${c.from[1]} → ?`, key: `shop:cmp:${c.word}`, words: [`g4:${c.word}`],
        terms: ['сложна дума'], explain: `${c.from[0]} + ${c.from[1]} → ${cmpText(c)}.` });
    },
    'g4.lex.antonyms': (ctx) => {
      const ps = G(ctx).antonyms || [], [a, b] = ctx.rng.pick(ps), flip = ctx.rng.chance(0.5), w = flip ? b : a, right = flip ? a : b;
      const others = ctx.rng.sample(ps.filter((p) => !p.includes(a)).flat(), 2);
      return choice(ctx.rng, right, others, { question: 'Коя дума е с противоположно значение?', display: w, key: `shop:ant:${w}`, words: [`ant:${a}`], terms: ['антоними'], explain: `${w} — ${right}.` });
    },
    'g4.lex.antonyms_context': (ctx) => {
      const gs = G(ctx).antonyms_context || [], g = ctx.rng.pick(gs), u = ctx.rng.pick(g.uses);
      const opts = uniq([...g.uses.map((x) => x.antonym), ...ctx.rng.sample(gs.filter((x) => x !== g).flatMap((x) => x.uses.map((y) => y.antonym)), 2)]).filter((x) => x !== u.antonym).slice(0, 2);
      return choice(ctx.rng, u.antonym, opts, { question: `Кой е антонимът на „${g.word}“ в този израз?`, display: u.phrase, highlight: g.word, key: `shop:antc:${u.phrase}`, words: [`ant:${u.phrase}`],
        terms: ['антоними'], explain: g.uses.map((x) => `${x.phrase} — ${x.antonym}`).join('; ') });
    },
    'g4.lex.syn_vs_ant': (ctx) => {
      const syn = ctx.rng.chance(0.5);
      let pair;
      if (syn) { const g = pickFree(ctx, ctx.lex.synonyms.filter((x) => x.words.length >= 2), (x) => x.words[0]); if (!g) return null; pair = g.words.slice(0, 2); }
      else pair = ctx.rng.pick(G(ctx).antonyms || []);
      return choice(ctx.rng, syn ? 'синоними' : 'антоними', [syn ? 'антоними' : 'синоними'], { question: 'Какви са тези думи?', display: `${pair[0]} — ${pair[1]}`, key: `shop:sva:${pair.join(',')}`,
        words: [`pair:${pair[0]}`], terms: ['синоними', 'антоними'], explain: syn ? 'Близко значение — синоними.' : 'Противоположно значение — антоними.' });
    },
    'g4.syn.transform': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx).filter((x) => x.parts?.length === 2));
      if (!c) return null;
      const noComma = c.text.replace(',', ''), withComma = linkWord(c) === 'и' ? c.text.replace(' и ', ', и ') : null;
      const twoCaps = c.parts.join(' ').replace(/\.\s/, ', ');
      const wrongs = uniq([noComma, withComma, twoCaps].filter((x) => x && x !== c.text)).slice(0, 2);
      return choice(ctx.rng, c.text, wrongs, { question: 'Как правилно свързваме двете прости изречения в едно сложно?', display: c.parts.join(' '), key: `shop:join:${c.text}`, words: [sentKey(c.text)],
        optionStyle: 'sentence', terms: ['просто изречение', 'сложно изречение', 'съюз'], explain: `${c.text} ${COMMA_WHY}` });
    },
    'g4.verb.first_person': (ctx) => {
      const v = pickFree(ctx, verbs(ctx));
      if (!v) return null;
      const p = v.verb.present, one = p[0].w;
      const wrongs = uniq(one.endsWith('м') ? [p[2].w, p[3].w] : [p[3].w, `${one}м`]).filter((x) => x !== one);
      return choice(ctx.rng, one, wrongs, { question: 'Кажи го за „аз“:', display: `те ${p[5].w} → аз ?`, key: `shop:fp:${v.word}`, words: [v.word], terms: ['глагол', 'лице'],
        explain: `аз ${one}. За „аз“ глаголът завършва на -а, -я или -м.` });
    },
    'g4.verb.tense': (ctx) => {
      const p = tensePhrase(ctx, 'present'), to = ctx.rng.pick(['past', 'future']);
      if (!p) return null;
      return choice(ctx.rng, p.forms[to], [p.forms.present, p.forms[to === 'past' ? 'future' : 'past']], { question: `Кажи го в ${TENSE[to]}:`, display: `${p.pron} ${p.form} → ?`,
        key: `shop:tense:${p.v.verb}:${p.p}:${to}`, words: [`verb:${p.v.verb}`], terms: ['време на глагола'], explain: `${p.pron}: ${p.forms.present} (сега), ${p.forms.past} (минало), ${p.forms.future} (бъдеще).` });
    },
    'g4.num.kinds': (ctx) => {
      const ps = G(ctx).numerals?.pairs || [], [c, o] = ctx.rng.pick(ps), rev = ctx.rng.chance(0.3);
      const others = ctx.rng.sample(ps.filter((x) => x[0] !== c), 2).map((x) => x[rev ? 0 : 1]);
      return choice(ctx.rng, rev ? c : o, others, { question: rev ? 'Кое е бройното числително?' : 'Направи редно числително:', display: rev ? `${o} → ?` : `${c} → ?`, key: `shop:ord:${c}:${rev}`,
        words: [`num:${c}`], terms: ['числително бройно име', 'числително редно име'], explain: `${c} — ${o}. ${KIND_WHY}` });
    },
    'g4.num.spelling': (ctx) => {
      const e = ctx.rng.pick(G(ctx).numeral_spelling || []);
      if (!e) return null;
      return choice(ctx.rng, e.word, e.wrong, { question: 'Как се пише правилно?', key: `shop:num:${e.word}`, words: [`g4:${e.word}`], terms: ['числително име'], explain: `Пишем „${e.word}“.` });
    },
  },

  cut: {
    'g4.morph.compound': (ctx) => {
      const c = ctx.rng.pick(G(ctx).compounds || []);
      if (!c) return null;
      return { kind: 'cut', question: c.parts[1] ? 'Раздели сложната дума: първият корен, свързващата гласна и втората част.' : 'Раздели сложната дума на двете ѝ части.', word: c.word,
        answer: cmpCut(c), key: `cut:cmp:${c.word}`, words: [`g4:${c.word}`], terms: ['сложна дума', 'корен'], explain: `${cmpText(c)}: от „${c.from[0]}“ и „${c.from[1]}“.` };
    },
    'g4.morph.compound_make': (ctx) => {
      const c = ctx.rng.pick((G(ctx).compounds || []).filter((x) => x.parts[1]));
      if (!c) return null;
      return { kind: 'cut', question: 'Къде е свързващата гласна? Отдели я от двете страни.', word: c.word, answer: cmpCut(c), key: `cut:cmpm:${c.word}`, words: [`g4:${c.word}`],
        terms: ['сложна дума'], explain: `${cmpText(c)}: „${c.parts[1]}“ свързва ${c.from[0]} и ${c.from[1]}.` };
    },
  },

  wordsent: {
    'g4.syn.subject': (ctx) => {
      const s = ctx.rng.pick(simpleS(ctx)), toks = tokens(s.text), skip = [...seqIdx(toks, s.subj), ...seqIdx(toks, s.pred)];
      const others = uniq(otherWords(toks, skip)).slice(0, 2);
      if (others.length < 1) return null;
      return choice(ctx.rng, s.subj, others, { question: 'Коя дума е подлогът?', display: s.text, key: `ws:subj:${s.text}`, words: [sentKey(s.text)], terms: ['подлог'], explain: `Кой/какво ${s.pred}? — ${s.subj}. ${SUBJ_WHY}` });
    },
    'g4.syn.predicate': (ctx) => {
      const s = ctx.rng.pick(simpleS(ctx)), toks = tokens(s.text), skip = seqIdx(toks, s.pred);
      const others = uniq(toks.filter((t, i) => isWord(t) && !skip.includes(i) && t.length > 1)).slice(0, 2);
      if (others.length < 1) return null;
      return choice(ctx.rng, s.pred, others, { question: 'Кое е сказуемото?', display: s.text, key: `ws:pred:${s.text}`, words: [sentKey(s.text)], terms: ['сказуемо', 'подлог'], explain: `Какво прави ${s.subj}? — ${s.pred}. ${PRED_WHY}` });
    },
    'g4.syn.simple_complex': (ctx) => {
      const simple = ctx.rng.chance(0.5), s = simple ? ctx.rng.pick(simpleS(ctx)) : ctx.rng.pick(complexS(ctx));
      return choice(ctx.rng, simple ? 'просто изречение' : 'сложно изречение', [simple ? 'сложно изречение' : 'просто изречение'], { question: 'Какво е изречението?', display: s.text,
        key: `ws:sc:${s.text}`, words: [sentKey(s.text)], terms: ['просто изречение', 'сложно изречение', 'сказуемо'], explain: simple ? `Едно сказуемо (${s.pred}) — просто.` : `Сказуеми: ${s.preds.join(', ')} — сложно.` });
    },
    'g4.syn.link': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx).filter((x) => x.link !== 'mixed')), none = c.link === 'none';
      return choice(ctx.rng, none ? 'без съюз, само със запетая' : 'със съюз', [none ? 'със съюз' : 'без съюз, само със запетая'], { question: 'Как са свързани простите изречения?', display: c.text,
        key: `ws:link:${c.text}`, words: [sentKey(c.text)], terms: ['съюз', 'сложно изречение', 'просто изречение'], explain: none ? 'Между тях има само запетая.' : `Свързва ги съюзът „${c.link}“.` });
    },
    'g4.syn.transform': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx).filter((x) => x.parts?.length === 2));
      if (!c) return null;
      const right = c.parts.join(' '), toks = tokens(c.text).filter(isWord);
      const k = 1 + ctx.rng.int(Math.max(1, toks.length - 2)), w1 = `${cap(toks.slice(0, k).join(' '))}. ${cap(toks.slice(k).join(' '))}.`;
      const w2 = c.text.replace(/[.!?]$/, '').replace(',', '') + '.';
      const wrongs = uniq([w1, w2].filter((x) => x !== right && x !== c.text));
      if (!wrongs.length) return null;
      return choice(ctx.rng, right, wrongs.slice(0, 2), { question: 'Раздели сложното изречение на прости изречения.', display: c.text, key: `ws:split:${c.text}`, words: [sentKey(c.text)],
        optionStyle: 'sentence', terms: ['просто изречение', 'сложно изречение'], explain: `Всяко просто изречение има свое сказуемо: ${c.preds.join(', ')}.` });
    },
  },

  pron: {
    'g4.syn.subject': (ctx) => {
      const s = ctx.rng.pick(simpleS(ctx)), p = pronounFor(ctx, s.subj);
      if (!p) return null;
      return choice(ctx.rng, p, ['той', 'тя', 'то', 'те'].filter((x) => x !== p).slice(0, 2), { question: 'С кое местоимение можем да заменим подлога?', display: s.text, highlight: s.subj,
        key: `pron:subj:${s.text}`, words: [sentKey(s.text)], terms: ['подлог', 'лично местоимение'], explain: `${s.subj} → ${p}. ${SUBJ_WHY}` });
    },
    'g4.noun.article': (ctx) => {
      const p = articlePhrase(ctx);
      if (!p) return null;
      return choice(ctx.rng, p.subj ? 'да, пълен член' : 'не, кратък член', [p.subj ? 'не, кратък член' : 'да, пълен член'], {
        question: 'Можем ли да кажем „той“ на мястото на думата? Какъв член пишем?', display: p.text, highlight: p.subj ? cap(p.full) : p.short, key: `pron:art:${p.text}`,
        words: [p.e.word], terms: ['определителен член', 'лично местоимение'], explain: ART_WHY });
    },
    'g4.text.edit': (ctx) => {
      const r = ctx.rng.pick(G(ctx).repeats || []);
      if (!r) return null;
      return choice(ctx.rng, r.fix, ['Той', 'Тя', 'То', 'Те'].filter((x) => x !== r.fix).slice(0, 2), { question: 'С коя дума да заменим повторената дума?', display: r.text, highlight: r.word,
        key: `pron:rep:${r.text}`, words: [sentKey(r.text)], terms: ['редактиране', 'лично местоимение'], explain: `${r.word} → ${r.fix}: така текстът не повтаря една и съща дума.` });
    },
  },
};

// Grade IV reuses the grade-III modes of a skill with the same games: {new skill: old skill}.
export const G4_ALIAS = { 'g4.verb.person_number': 'g3.verb.person' };

// ======================================================================================================================
// New games of grade IV.
export const parts = {
  id: 'parts', title: 'Разбор на изречението', icon: 'account_tree',
  modes: {
    'g4.syn.subject': (ctx) => {
      const s = ctx.rng.pick(simpleS(ctx)), toks = tokens(s.text), i = seqIdx(toks, s.subj);
      return i.length ? tapItem(ctx, toks, i, { question: 'Докосни подлога.', key: `parts:subj:${s.text}`, words: [sentKey(s.text)], terms: ['подлог'], explain: `${s.subj}. ${SUBJ_WHY}` }) : null;
    },
    'g4.syn.predicate': (ctx) => {
      const s = ctx.rng.pick(simpleS(ctx)), toks = tokens(s.text), i = seqIdx(toks, s.pred);
      return i.length ? tapItem(ctx, toks, i, { question: i.length > 1 ? 'Докосни сказуемото (може да е от две думи).' : 'Докосни сказуемото.', key: `parts:pred:${s.text}`, words: [sentKey(s.text)],
        terms: ['сказуемо', 'подлог'], explain: `${s.pred}. ${PRED_WHY}` }) : null;
    },
    'g4.syn.clause_count': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx)), toks = tokens(c.text), idx = c.preds.flatMap((p) => seqIdx(toks, p));
      return idx.length >= 2 ? tapItem(ctx, toks, idx, { question: 'Докосни всички сказуеми. Колкото са те, толкова са простите изречения.', key: `parts:preds:${c.text}`, words: [sentKey(c.text)],
        terms: ['сказуемо', 'просто изречение', 'сложно изречение'], explain: `Сказуеми: ${c.preds.join(', ')}.` }) : null;
    },
    'g4.syn.link': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx).filter((x) => x.link !== 'mixed')), toks = tokens(c.text), w = linkWord(c);
      const i = w ? toks.findIndex((t) => t.toLowerCase() === w) : -1;
      if (w && i < 0) return null;
      return tapItem(ctx, toks, w ? [i] : [], { allowNone: true, question: 'Докосни съюза, който свързва простите изречения. Ако няма съюз, натисни „Няма“.', key: `parts:link:${c.text}`,
        words: [sentKey(c.text)], terms: ['съюз', 'просто изречение'], explain: w ? `Съюзът е „${w}“.` : 'Няма съюз: изреченията са свързани само със запетая.' });
    },
    'g4.punct.complex_comma': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx).filter((x) => x.preds.length === 2)), j = commaJoint(c);
      return tapItem(ctx, j.toks, j.at >= 0 ? [j.at] : [], { allowNone: true, question: 'Докосни думата, след която трябва запетая. Ако не трябва, натисни „Няма“.',
        key: `parts:comma:${c.text}`, words: [sentKey(c.text)], terms: ['запетая', 'сложно изречение', 'съюз'], explain: `${c.text} ${COMMA_WHY}` });
    },
    'g4.num.numeral': (ctx) => {
      const s = ctx.rng.pick(G(ctx).numeral_sentences || []), toks = tokens(s.text), i = toks.indexOf(s.num);
      return i >= 0 ? tapItem(ctx, toks, [i], { question: 'Докосни числителното име.', key: `parts:num:${s.text}`, words: [sentKey(s.text)], terms: ['числително име'], explain: `${s.num}. ${NUM_WHY}` }) : null;
    },
    'g4.num.kinds': (ctx) => {
      const s = ctx.rng.pick(G(ctx).numeral_sentences || []);
      return choice(ctx.rng, s.kind === 'card' ? 'бройно' : 'редно', [s.kind === 'card' ? 'редно' : 'бройно'], { question: 'Какво е числителното в изречението?', display: s.text, highlight: s.num,
        key: `parts:kind:${s.text}`, words: [sentKey(s.text)], terms: ['числително бройно име', 'числително редно име'], explain: `${s.num}: ${s.kind === 'card' ? 'казва колко — бройно' : 'казва кой поред — редно'}.` });
    },
    'g4.pos.usage': (ctx) => {
      const r = ctx.rng.int(3);
      let text, w, pos;
      if (r === 0) { const s = ctx.rng.pick(G(ctx).numeral_sentences || []); text = s.text; w = s.num; pos = 'num'; }
      else {
        const s = ctx.rng.pick(simpleS(ctx).filter((x) => !x.pred.includes(' ') && !PRON.has(x.subj.toLowerCase())));
        text = s.text;
        if (r === 1) { w = s.pred; pos = 'verb'; } else { w = s.subj; pos = 'noun'; }
      }
      if (!w) return null;
      return choice(ctx.rng, POS_BG[pos], Object.values(POS_BG).filter((x) => x !== POS_BG[pos]).slice(0, 3), { question: 'Каква част на речта е отбелязаната дума?', display: text, highlight: w,
        key: `parts:pos:${text}:${w}`, words: [sentKey(text)], terms: ['част на речта', 'съществително име', 'прилагателно име', 'глагол', 'числително име'], explain: `„${w}“ е ${POS_BG[pos]}.` });
    },
  },
};

export const tense = {
  id: 'tense', title: 'Вчера, днес, утре', icon: 'schedule',
  modes: {
    'g4.verb.tense': (ctx) => {
      const p = tensePhrase(ctx);
      if (!p) return null;
      const text = `${cap(p.pron)} ${p.form} ${p.v.obj}.`;
      return choice(ctx.rng, TENSE[p.tense], Object.values(TENSE).filter((x) => x !== TENSE[p.tense]), { question: 'В какво време е глаголът?', display: text, highlight: p.form,
        key: `tense:which:${text}`, words: [`verb:${p.v.verb}`], terms: ['време на глагола'], explain: TENSE_WHY });
    },
    'g4.verb.tense_use': (ctx) => {
      const tw = G(ctx).time_words || {}, p = tensePhrase(ctx);
      if (!p || !tw[p.tense]) return null;
      const time = ctx.rng.pick(tw[p.tense]);
      return choice(ctx.rng, p.form, Object.values(p.forms).filter((x) => x !== p.form), { question: 'Коя форма на глагола пасва?', display: `${time} ${p.pron} _ ${p.v.obj}.`,
        key: `tense:use:${time}:${p.v.verb}:${p.p}`, words: [`verb:${p.v.verb}`], terms: ['време на глагола'], explain: `${time} ${p.pron} ${p.form} ${p.v.obj}. ${TENSE_WHY}` });
    },
  },
};

export const text = {
  id: 'text', title: 'Работа с текст', icon: 'edit_note',
  modes: {
    'g4.syn.transform': (ctx) => {
      const c = ctx.rng.pick(complexS(ctx).filter((x) => ['и', 'а', 'но', 'че', 'защото'].includes(x.link)));
      if (!c) return null;
      const toks = tokens(c.text), k = toks.findIndex((t) => t.toLowerCase() === c.link);
      if (k < 0) return null;
      const display = c.text.replace(new RegExp(`(^|[\\s,])${c.link}(?=\\s)`), '$1_');
      const wrongs = ['и', 'но', 'че', 'защото'].filter((x) => x !== c.link && !(c.link === 'а' && x === 'но') && !(c.link === 'но' && x === 'а') && !(['и', 'а', 'но'].includes(c.link) && x === 'и'));
      return choice(ctx.rng, c.link, ctx.rng.sample(wrongs, 2), { question: 'Кой съюз свързва изреченията по смисъл?', display, key: `text:conj:${c.text}`, words: [sentKey(c.text)],
        terms: ['съюз', 'сложно изречение'], explain: c.text });
    },
    'g4.text.direct_speech': (ctx) => {
      const ss = ctx.rng.sample(G(ctx).speech || [], 3);
      if (ss.length < 3) return null;
      return choice(ctx.rng, ss[0].direct, [ss[1].indirect, ss[2].indirect], { question: 'В кое изречение има пряка реч?', key: `text:dir:${ss.map((s) => s.direct).join('|')}`, words: [],
        optionStyle: 'sentence', terms: ['пряка реч'], explain: SPEECH_WHY });
    },
    'g4.text.to_indirect': (ctx) => {
      const s = ctx.rng.pick(G(ctx).speech || []), wrongs = badIndirect(s).slice(0, 2);
      if (!wrongs.length) return null;
      return choice(ctx.rng, s.indirect, wrongs, { question: 'Как предаваме думите с непряка реч?', display: s.direct, key: `text:ind:${s.direct}`, words: [sentKey(s.direct)], optionStyle: 'sentence',
        terms: ['пряка реч', 'непряка реч'], explain: SPEECH_WHY });
    },
    'g4.text.edit': (ctx) => {
      const st = ctx.rng.pick(G(ctx).stories || []);
      if (!st) return null;
      return { kind: 'order', question: 'Изреченията са разбъркани. Подреди ги, за да стане текстът ясен.', items: ctx.rng.shuffle(st.slice()), answer: st.slice(),
        key: `text:order:${st[0]}`, words: [sentKey(st[0])], terms: ['редактиране', 'текст'], explain: st.join(' ') };
    },
  },
};

export const NEW_GAMES = [parts, tense, text];
