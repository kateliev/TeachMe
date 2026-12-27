/*! TeachMe — Български език · the НВО lesson: items shaped like the tasks of the НВО at the end of grade IV · PolyForm Noncommercial 1.0.0 */
// The exam model (sources/nvo_iv_bel_model_2027.pdf, МОН) has closed tasks with lettered options (А, Б, В, Г), tasks
// with a short written answer, and a short text whose mistakes the child corrects. The app has no free typing, so the
// НВО game makes:
//   1. closed questions with lettered options: "Коя дума е написана грешно?", "В кой ред всички думи са написани
//      правилно?", "Кое изречение е сложно?", "Коя дума е числително име?" …;
//   2. "find the mistakes" in a short text from the bank (the editing task), with the right spelling shown after;
//   3. the exam-like items of the other games for the same skill: their choice items (3 or more options) get letters,
//      their "find the mistake" items stay as they are. Sorting, groups, cutting are not exam formats: left out.
// Only the skills with `nvo: true` in the curriculum have modes here. The items are made from our own data; no exam
// item is copied. The game lives in its own registry (nvoRegistry), so it never shows up in the lesson of the day.
import { makeRegistry } from '../../../../shared/js/core/registry.js';
import { composeSession } from '../../../../shared/js/core/session.js';
import { GAMES } from './index.js';
import { choice, uniq, tokens, isWord, cap, forGrade, allForms } from './util.js';

export const LETTERS = ['А', 'Б', 'В', 'Г'];
const G = (ctx) => ctx.lex.g4 || {};
const sentKey = (t) => `sent:${t}`;

// --- turning other games' items into exam items ------------------------------------------------------------------------
/** A choice with letters before the options: 3 or 4 options (the right one kept), else null. */
export function lettered(c, rng) {
  if (!c || c.kind && c.kind !== 'choice' || !Array.isArray(c.options) || c.options.length < 3) return null;
  let idx = c.options.map((_, i) => i);
  if (idx.length > 4) idx = [c.answer, ...rng.sample(idx.filter((i) => i !== c.answer), 3)].sort((a, b) => a - b);
  if (c.options.some((o) => /^[АБВГ]\) /.test(o))) return null;
  const out = { ...c, options: idx.map((i, k) => `${LETTERS[k]}) ${c.options[i]}`), answer: idx.indexOf(c.answer) };
  if (c.optionFigures) out.optionFigures = idx.map((i) => c.optionFigures[i]);
  return out;
}

/** An item of another game in the shape of an exam task, or null when its format is not one the exam has. */
export function toExam(it, rng) {
  if (!it) return null;
  if (it.kind === 'choice') return lettered(it, rng);
  if (it.kind === 'tapword') return it;
  if (it.kind === 'steps') {
    const steps = it.steps.map((st) => (st.kind === 'number' ? st : lettered(st, rng)));
    return steps.some((st) => !st) ? null : { ...it, steps };
  }
  return null;
}

// --- spelling: right and wrong forms ---------------------------------------------------------------------------------------
const SOFT = /[бвгдзклмнпрстфхц][яю]|ьо/;
const verbs = (ctx) => forGrade(ctx.lex.verbs, ctx.skill).filter((v) => !v.prefix && v.verb?.present?.length === 6);

/** {right, wrong, word} pairs for the spelling skills; `word` keeps a word out of the rest of the lesson. */
const PAIRS = {
  'g4.spell.er_el': (ctx) => (G(ctx).er_el || []).map((e) => ({ right: e.word, wrong: e.gap.replace('_', e.other), word: `g4:${e.word}` })),
  'g4.spell.stv': (ctx) => (G(ctx).stv || []).map((e) => ({ right: e.word, wrong: e.gap.replace('_', e.other), word: `g4:${e.word}` })),
  'g4.num.spelling': (ctx) => (G(ctx).numeral_spelling || []).map((e) => ({ right: e.word, wrong: ctx.rng.pick(e.wrong), word: `g4:${e.word}` })),
  'g4.spell.soft_marks': (ctx) => allForms(ctx.lex)
    .filter((x) => (x.e.grade_min || 1) <= ctx.skill.grade && x.w.length >= 3 && x.w.length <= 9 && !/-/.test(x.w) && SOFT.test(x.w))
    .map((x) => {
      const m = x.w.match(SOFT), soft = m[0] === 'ьо', i = m.index + (soft ? 0 : 1), mark = soft ? 'ьо' : m[0][1];
      const bad = soft ? 'йо' : mark === 'я' ? 'ьа' : 'ьу';
      return { right: x.w, wrong: x.w.slice(0, i) + bad + x.w.slice(i + mark.length), word: x.e.word };
    }),
  'g4.verb.endings': (ctx) => verbs(ctx).flatMap((v) => {
    const p = v.verb.present, out = [];
    if (/[ая]$/.test(p[0].w)) out.push({ right: `аз ${p[0].w}`, wrong: `аз ${p[0].w.slice(0, -1)}ъ`, word: v.word });
    if (/[ая]т$/.test(p[5].w)) out.push({ right: `те ${p[5].w}`, wrong: `те ${p[5].w.slice(0, -2)}ът`, word: v.word });
    return out.length ? [ctx.rng.pick(out)] : [];
  }),
  'g4.verb.first_person': (ctx) => verbs(ctx).map((v) => {
    const p = v.verb.present, one = p[0].w;
    return { right: `аз ${one}`, wrong: one.endsWith('м') ? `аз ${p[2].w}` : `аз ${p[3].w}`, word: v.word };
  }),
};

const WHY = {
  'g4.spell.er_el': 'Проверяваме с друга форма на думата: връх — върхове, вълк — вълци. Където чуваме ъ ясно пред р или л, пишем ър, ъл; иначе — ръ, лъ.',
  'g4.spell.stv': 'Проверяваме със сродна дума: детство — дете, радостна — радост, празник — празен.',
  'g4.num.spelling': 'Пишем всяка част на думата: пет + десет = петдесет, шест + надесет = шестнадесет, пет + стотин = петстотин.',
  'g4.spell.soft_marks': 'След съгласна пишем я, ю или ьо, а не ьа, ьу, йо: бял, люлка, шофьор.',
  'g4.verb.endings': 'Казваме „чета̀“ с ъ, но пишем а: аз чета, те четат; аз говоря, те говорят.',
  'g4.verb.first_person': 'За „аз“: аз чета, аз говоря, аз рисувам. „Четем“ е за „ние“, „четат“ — за „те“.',
  'g4.noun.article': 'Ако на мястото на думата можем да кажем „той“, пишем пълен член (-ът, -ят): Столът е тук. Иначе пишем кратък член (-а, -я): Виждам стола.',
};
const TERMS = {
  'g4.spell.er_el': ['дума'], 'g4.spell.stv': ['сродни думи'], 'g4.num.spelling': ['числително име'], 'g4.spell.soft_marks': ['меки съгласни звукове'],
  'g4.verb.endings': ['глагол'], 'g4.verb.first_person': ['глагол', 'лице'], 'g4.noun.article': ['определителен член'],
};

/** "Коя дума е написана грешно?" (one wrong of four) or "… правилно?" (one right of four). */
function oneOfFour(ctx, sid) {
  const ps = PAIRS[sid](ctx).filter((p) => p.wrong && p.wrong !== p.right && !ctx.used.has(p.word));
  if (ps.length < 4) return null;
  const four = ctx.rng.sample(ps, 4);
  if (uniq(four.map((p) => p.right)).length < 4) return null;
  const findWrong = ctx.rng.chance(0.6);
  const odd = four[0], rest = four.slice(1);
  const right = findWrong ? odd.wrong : odd.right, others = rest.map((p) => (findWrong ? p.right : p.wrong));
  const question = /^(аз|те) /.test(odd.right) ? `Кое е ${findWrong ? 'грешно' : 'правилно'}?` : `Коя дума е написана ${findWrong ? 'грешно' : 'правилно'}?`;
  return lettered(choice(ctx.rng, right, others, {
    question,
    key: `nvo:one:${sid}:${findWrong}:${four.map((p) => p.right).sort().join('|')}:${odd.right}`,
    words: four.map((p) => p.word), terms: TERMS[sid], explain: `${findWrong ? `Правилно е „${odd.right}“.` : ''} ${WHY[sid]}`.trim(),
  }), ctx.rng);
}

/** "В кой ред всички думи са написани правилно?": four rows, three of them with one mistake. */
function rows(ctx, sid) {
  const ps = PAIRS[sid](ctx).filter((p) => p.wrong && p.wrong !== p.right && !/ /.test(p.right) && !ctx.used.has(p.word));
  const size = Math.min(3, Math.floor(ps.length / 4));
  if (size < 2) return null;
  const pick = ctx.rng.sample(ps, size * 4);
  if (uniq(pick.map((p) => p.right)).length < pick.length) return null;
  const lines = [], fixes = [];
  for (let r = 0; r < 4; r++) {
    const row = pick.slice(r * size, r * size + size), bad = r === 0 ? -1 : ctx.rng.int(size);
    lines.push(row.map((p, i) => (i === bad ? p.wrong : p.right)).join(', '));
    if (bad >= 0) fixes.push(`${row[bad].wrong} → ${row[bad].right}`);
  }
  return lettered(choice(ctx.rng, lines[0], lines.slice(1), {
    question: 'В кой ред всички думи са написани правилно?', key: `nvo:rows:${sid}:${pick.map((p) => p.right).sort().join('|')}`,
    words: pick.map((p) => p.word), terms: TERMS[sid], explain: `Грешките: ${fixes.join('; ')}. ${WHY[sid]}`,
  }), ctx.rng);
}

// --- the editing task: a short text with mistakes ------------------------------------------------------------------------
const NUMS = new Set(['два', 'три', 'четири', 'пет', 'шест', 'седем', 'осем', 'девет', 'десет', 'няколко', 'колко']);
/** The short texts of the bank: the stories of grade IV and two or three sentences in a row from the other lists. */
function texts(ctx) {
  const g = G(ctx), out = (g.stories || []).map((s) => s.join(' '));
  const one = [...(g.simple_sentences || []), ...(g.complex_sentences || []), ...(g.numeral_sentences || [])].map((s) => s.text);
  for (let i = 0; i + 2 < one.length; i += 3) out.push(one.slice(i, i + 3).join(' '));
  return out;
}
/** lowercase form → {w: its wrong spelling, needAz?}: the mistake each НВО spelling skill is about. */
function wrongMap(ctx, sid) {
  const m = new Map();
  if (sid === 'g4.noun.article') {
    for (const e of ctx.lex.nouns) {
      if (e.noun.gender !== 'm' || !/[ая]$/.test(e.noun.article_short?.w || '')) continue;
      const short = e.noun.article_short.w, full = short.slice(0, -1) + (short.endsWith('я') ? 'ят' : 'ът');
      m.set(full, { w: short }); m.set(short, { w: full });
    }
  } else if (sid === 'g4.verb.endings') {
    for (const v of verbs(ctx)) {
      const p = v.verb.present;
      if (/[ая]т$/.test(p[5].w)) m.set(p[5].w, { w: p[5].w.slice(0, -2) + 'ът' });
      if (/[ая]$/.test(p[0].w)) m.set(p[0].w, { w: p[0].w.slice(0, -1) + 'ъ', needAz: true });
    }
  } else if (PAIRS[sid]) {
    for (const p of PAIRS[sid](ctx)) if (!/ /.test(p.right) && p.wrong && p.wrong !== p.right) m.set(p.right, { w: p.wrong });
  }
  return m;
}
/** The wrong spelling for the token at i, or null. */
function misspell(map, sid, toks, i) {
  const t = toks[i];
  if (!isWord(t)) return null;
  const lo = t.toLowerCase(), x = map.get(lo);
  if (!x) return null;
  if (x.needAz && toks[i - 1]?.toLowerCase() !== 'аз') return null;
  if (sid === 'g4.noun.article' && i > 0 && NUMS.has(toks[i - 1].toLowerCase())) return null;   // "три часа" is a count form, not an article
  return t[0] !== lo[0] ? cap(x.w) : x.w;
}
const EDIT_SKILLS = ['g4.noun.article', 'g4.verb.endings', 'g4.spell.er_el', 'g4.spell.stv', 'g4.num.spelling', 'g4.spell.soft_marks'];
function editText(ctx, sid) {
  const map = wrongMap(ctx, sid);
  const pool = texts(ctx).map((text) => {
    const toks = tokens(text), cand = toks.map((_, i) => i).filter((i) => misspell(map, sid, toks, i));
    return { text, toks, cand };
  }).filter((x) => x.cand.length && !ctx.used.has(sentKey(x.text)));
  if (!pool.length) return null;
  const x = ctx.rng.pick(pool), n = Math.min(x.cand.length, 1 + ctx.rng.int(3));
  const at = ctx.rng.sample(x.cand, n).sort((a, b) => a - b), toks = x.toks.slice(), fixes = {};
  for (const i of at) { fixes[i] = toks[i]; toks[i] = misspell(map, sid, x.toks, i); }
  return { kind: 'tapword', layout: 'sentence', tokens: toks, wrong: at, fixes, allowNone: false, single: false,
    question: n === 1 ? 'Открий думата, която е написана грешно.' : `Открий ${n === 2 ? 'двете думи' : 'трите думи'}, които са написани грешно.`,
    key: `nvo:edit:${sid}:${x.text}:${at.join(',')}`, words: [sentKey(x.text)], terms: TERMS[sid], explain: WHY[sid] };
}

// --- sentences and parts of speech ----------------------------------------------------------------------------------------
const simpleS = (ctx) => (G(ctx).simple_sentences || []).map((s) => s.text);
const complexS = (ctx) => G(ctx).complex_sentences || [];
function whichComplex(ctx) {
  const findComplex = ctx.rng.chance(0.6);
  const one = findComplex ? ctx.rng.pick(complexS(ctx))?.text : ctx.rng.pick(simpleS(ctx));
  const three = findComplex ? ctx.rng.sample(simpleS(ctx), 3) : ctx.rng.sample(complexS(ctx), 3).map((c) => c.text);
  if (!one || three.length < 3) return null;
  return lettered(choice(ctx.rng, one, three, {
    question: findComplex ? 'Кое изречение е сложно?' : 'Кое изречение е просто?', key: `nvo:sc:${findComplex}:${[one, ...three].sort().join('|')}`,
    words: [one, ...three].map(sentKey), terms: ['просто изречение', 'сложно изречение', 'сказуемо'],
    explain: 'Простото изречение има едно сказуемо. Сложното има две или повече сказуеми.' }), ctx.rng);
}
const COUNT = ['едно', 'две', 'три', 'четири'];
function clauseCount(ctx) {
  const c = ctx.rng.pick(complexS(ctx));
  if (!c || c.preds.length > 4) return null;
  return lettered(choice(ctx.rng, COUNT[c.preds.length - 1], COUNT.filter((_, i) => i !== c.preds.length - 1), {
    question: 'От колко прости изречения е съставено изречението?', display: c.text, key: `nvo:cl:${c.text}`, words: [sentKey(c.text)],
    terms: ['просто изречение', 'сложно изречение', 'сказуемо'], explain: `Сказуемите са ${c.preds.join(', ')}: ${COUNT[c.preds.length - 1]} прости изречения.` }), ctx.rng);
}
/** "Коя дума в изречението е числително име?" */
function whichNumeral(ctx) {
  const s = ctx.rng.pick(G(ctx).numeral_sentences || []);
  if (!s) return null;
  const others = uniq(tokens(s.text).filter((t) => isWord(t) && t.toLowerCase() !== s.num && t.length > 2 && !NUMS.has(t.toLowerCase())));
  if (others.length < 3) return null;
  return lettered(choice(ctx.rng, s.num, ctx.rng.sample(others, 3), {
    question: 'Коя дума в изречението е числително име?', display: s.text, key: `nvo:num:${s.text}`, words: [sentKey(s.text)],
    terms: ['числително име'], explain: `„${s.num}“ назовава ${s.kind === 'ord' ? 'кой поред е предметът' : 'колко са предметите'}.` }), ctx.rng);
}
/** "В кое изречение има числително редно име?" (or бройно): one sentence of one kind among three of the other. */
function whichKind(ctx) {
  const all = G(ctx).numeral_sentences || [], kind = ctx.rng.pick(['ord', 'card']);
  const one = ctx.rng.pick(all.filter((s) => s.kind === kind)), three = ctx.rng.sample(all.filter((s) => s.kind !== kind), 3);
  if (!one || three.length < 3) return null;
  return lettered(choice(ctx.rng, one.text, three.map((s) => s.text), {
    question: `В кое изречение има числително ${kind === 'ord' ? 'редно' : 'бройно'} име?`, key: `nvo:kind:${kind}:${[one, ...three].map((s) => s.text).sort().join('|')}`,
    words: [one, ...three].map((s) => sentKey(s.text)), terms: ['числително бройно име', 'числително редно име', 'числително име'],
    explain: `„${one.num}“ — ${kind === 'ord' ? 'кой поред' : 'колко'}. Бройните казват колко, редните — кой поред.` }), ctx.rng);
}

/** The НВО's own item makers per skill (the other games' exam-like items are added to these). */
const OWN = {
  'g4.spell.er_el': [(c) => oneOfFour(c, 'g4.spell.er_el'), (c) => rows(c, 'g4.spell.er_el'), (c) => editText(c, 'g4.spell.er_el')],
  'g4.spell.stv': [(c) => oneOfFour(c, 'g4.spell.stv'), (c) => rows(c, 'g4.spell.stv'), (c) => editText(c, 'g4.spell.stv')],
  'g4.num.spelling': [(c) => oneOfFour(c, 'g4.num.spelling'), (c) => editText(c, 'g4.num.spelling')],
  'g4.spell.soft_marks': [(c) => oneOfFour(c, 'g4.spell.soft_marks'), (c) => rows(c, 'g4.spell.soft_marks'), (c) => editText(c, 'g4.spell.soft_marks')],
  'g4.verb.endings': [(c) => oneOfFour(c, 'g4.verb.endings'), (c) => editText(c, 'g4.verb.endings')],
  'g4.verb.first_person': [(c) => oneOfFour(c, 'g4.verb.first_person')],
  'g4.noun.article': [(c) => editText(c, 'g4.noun.article')],
  'g4.syn.simple_complex': [whichComplex],
  'g4.syn.clause_count': [clauseCount],
  'g4.num.numeral': [whichNumeral],
  'g4.num.kinds': [whichKind],
};
export { EDIT_SKILLS };

/** One НВО mode: the own makers and the other games' modes of the skill, tried in a random order until one fits. */
function mode(sid) {
  const others = Object.values(GAMES).filter((g) => g.modes[sid]).map((g) => (ctx) => toExam(g.modes[sid](ctx), ctx.rng));
  const own = OWN[sid] || [];
  return (ctx) => {
    // the own makers come up a little more often: they are the closest to the exam
    const order = ctx.rng.shuffle([...own, ...own, ...others]);
    for (const f of uniq(order)) {
      const it = f(ctx);
      if (it) return it;
    }
    return null;
  };
}

/** The НВО game for the given skill ids (those with nvo: true), and a registry that has only this game. */
export function nvoGame(ids) {
  return { id: 'nvo', title: 'Като на НВО', icon: 'assignment', modes: Object.fromEntries(ids.map((id) => [id, mode(id)])) };
}
export const nvoIds = (skills) => skills.list.filter((s) => s.nvo && !s.blocked).map((s) => s.id);
export const nvoRegistry = (skills) => makeRegistry([nvoGame(nvoIds(skills))]);

/**
 * The НВО lesson: n items from the open skills with nvo: true, the weaker ones more often (the composer's 'topic'
 * lesson with the НВО game), no boss. Returns {items, pools, kind}; items is empty when no НВО skill is open yet.
 */
export function nvoLesson({ skills, data, progress, profile, rng, now, n = 12, registry = nvoRegistry(skills) }) {
  return composeSession({ skills, registry, data, progress, profile, rng, now, n, kind: 'topic', focus: nvoIds(skills), withBoss: false });
}
