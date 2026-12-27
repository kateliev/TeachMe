/*! TeachMe — Математика · word-problem games: Текстова задача, С повече или пъти повече, Отсечки, Подреди решението · PolyForm Noncommercial 1.0.0 */
import { makeProblem, KINDS, solutionLines } from '../problems.js';
import { fmt, hintsFor, num } from '../arith.js';
import { bars } from '../draw.js';
import { choice, forSkills, P } from './util.js';

export const MODEL = ['g1.model.oral', 'g1.model.word_problem', 'g1.model.more_less', 'g1.model.units', 'g2.model.two_step', 'g2.model.times',
  'g2.model.mul_problems', 'g3.model.three_step', 'g3.model.indirect', 'g3.model.relations', 'g3.model.compound', 'g3.model.four_ops', 'g3.model.shop',
  'g4.model.compound_big', 'g4.model.area_perimeter', 'g4.model.expressions', 'g4.model.practical'];
const MULTI = ['g2.model.two_step', 'g2.model.mul_problems', 'g3.model.three_step', 'g3.model.compound', 'g3.model.four_ops', 'g3.model.shop', 'g3.model.indirect',
  'g4.model.compound_big', 'g4.model.expressions', 'g4.model.practical'];

const story = (pr) => `${pr.text} ${pr.ask}`;
function hints(ctx, pr) {
  const one = pr.tokens.length === 3 ? { a: pr.tokens[0], op: pr.tokens[1], b: pr.tokens[2] } : {};
  return hintsFor(ctx.skill, { ...pr.hint, ...one }, ctx.content.mistakes);
}

// --- Текстова задача ----------------------------------------------------------------------------------------
function problemItem(ctx) {
  const pr = makeProblem(ctx.skill, ctx.content, ctx.rng);
  if (!pr) return null;
  const answer = { kind: 'number', question: 'Колко е отговорът?', answer: pr.value, unit: pr.unit, hints: hints(ctx, pr) };
  const base = { question: story(pr), key: `prob:${pr.template.id}:${Object.values(pr.v).join(',')}`, words: [`tpl:${pr.template.id}`],
    explain: `${fmt(pr.tokens)} = ${num(pr.value)}. Отговор: ${pr.answerText}.` };
  if (ctx.skill.id === 'g1.model.oral') return { kind: 'number', ...answer, ...base, question: `${story(pr)}`, display: null };
  const expr = choice(ctx.rng, fmt(pr.tokens), pr.wrongs.slice(0, 2).map(fmt), { question: 'Коя сметка решава задачата?' });
  if (!expr) return null;
  return { kind: 'steps', steps: [expr, answer], ...base };
}

export const problem = { id: 'problem', title: 'Текстова задача', icon: 'menu_book', modes: forSkills(MODEL, problemItem) };

// --- С повече или пъти повече --------------------------------------------------------------------------------
const OP_BIN = { '+': '+ събираме', '-': '− изваждаме', '*': '· умножаваме', '/': ': делим' };
const SORT_KINDS = {
  'g1.model.oral': ['join', 'take'], 'g1.model.word_problem': ['join', 'take', 'compare_diff'], 'g1.model.more_less': ['more', 'less'],
  'g1.model.units': ['join', 'take', 'more', 'less'], 'g2.model.times': ['more', 'less', 'times_more', 'times_less'],
  'g3.model.indirect': ['more', 'less', 'more_indirect', 'less_indirect'], 'g3.model.relations': ['more', 'less', 'times_more', 'times_less'],
};
function sortStories(ctx) {
  const kinds = SORT_KINDS[ctx.skill.id], rng = ctx.rng;
  const p = P(ctx), sk = { ...ctx.skill, params: { ...p, kinds, cross: undefined, factors: p.factors || (kinds.some((k) => k.startsWith('times')) ? [2, 10] : undefined) } };
  const cards = [], used = new Set();
  const want = [...kinds, ...rng.sample(kinds, Math.max(0, 4 - kinds.length))];
  for (const k of want) {
    for (let t = 0; t < 10; t++) {
      const pr = makeProblem(sk, ctx.content, rng, { kinds: [k] });
      if (!pr || used.has(pr.template.id) || pr.tokens.length !== 3) continue;
      used.add(pr.template.id);
      cards.push({ text: story(pr), op: pr.tokens[1] });
      break;
    }
  }
  const ops = [...new Set(cards.map((c) => c.op))];
  if (cards.length < 3 || ops.length < 2) return null;
  const order = ['+', '-', '*', '/'].filter((o) => ops.includes(o));
  return { kind: 'sort', question: 'Какво действие решава всяка задача?', bins: order.map((o) => OP_BIN[o]), cards: rng.shuffle(cards).map((c) => ({ text: c.text, bin: order.indexOf(c.op) })),
    key: `ms:${[...used].sort().join(',')}`, words: [...used].map((u) => `tpl:${u}`),
    explain: order.some((o) => o === '*' || o === '/') ? '„С … повече“ — събираме, „с … по-малко“ — изваждаме, „… пъти повече“ — умножаваме, „… пъти по-малко“ — делим. Внимавай кой има повече!'
      : `„С … повече“ — събираме, „с … по-малко“ — изваждаме.${ctx.skill.id === 'g3.model.indirect' ? ' Внимавай кой има повече!' : ''}` };
}

export const moretimes = { id: 'moretimes', title: 'С повече или пъти повече', icon: 'balance', modes: forSkills(Object.keys(SORT_KINDS), sortStories) };

// --- Отсечки (bar models) -----------------------------------------------------------------------------------
/** Rows for the bars of a relation. a: the first quantity, x: the second (the unknown one), n1/n2: names. */
function model(kind, v, n1, n2) {
  const a = v.a, d = v.d ?? v.b, k = v.k;
  switch (kind) {
    case 'join': return [{ name: '', parts: [a, v.b], len: a + v.b, brace: { from: 0, to: a + v.b, text: '?' } }];
    case 'take': return [{ name: '', parts: [a - v.b, v.b], len: a, brace: { from: 0, to: a - v.b, text: '?' } }];
    case 'compare_diff': return [{ name: n1, len: a }, { name: n2, len: v.b, extra: a - v.b, brace: { from: v.b, to: a, text: '?' } }];
    case 'more': case 'more_total': return [{ name: n1, len: a }, { name: n2, parts: [a, d], len: a + d, brace: { from: a, to: a + d, text: num(d) } }];
    case 'less': case 'less_total': return [{ name: n1, len: a }, { name: n2, len: a - d, extra: d, brace: { from: a - d, to: a, text: num(d) } }];
    case 'times_more': case 'times_total': return [{ name: n1, len: a }, { name: n2, parts: Array(k).fill(a), len: a * k }];
    case 'times_less': return [{ name: n1, parts: Array(k).fill(a / k), len: a }, { name: n2, len: a / k }];
    case 'more_indirect': return [{ name: n1, parts: [a - d, d], len: a, brace: { from: a - d, to: a, text: num(d) } }, { name: n2, len: a - d }];
    case 'less_indirect': return [{ name: n1, len: a }, { name: n2, parts: [a, d], len: a + d, brace: { from: a, to: a + d, text: num(d) } }];
    default: return null;
  }
}
const MODEL_WRONG = { more: ['less', 'times_more'], less: ['more', 'times_less'], more_total: ['less', 'times_more'], less_total: ['more', 'times_less'],
  times_more: ['more', 'times_less'], times_less: ['less', 'times_more'], times_total: ['more', 'times_less'],
  more_indirect: ['less_indirect', 'times_less'], less_indirect: ['more_indirect', 'times_more'], compare_diff: ['more', 'less'], join: ['take', 'more'], take: ['join', 'more'] };
const BAR_KINDS = Object.keys(MODEL_WRONG);
const MODEL_NAME = { join: 'части и цяло', take: 'махаме част', compare_diff: 'колко повече има единият', more: 'вторият има повече', less: 'вторият има по-малко',
  more_total: 'вторият има повече', less_total: 'вторият има по-малко', times_more: 'вторият има няколко пъти повече', times_less: 'вторият има няколко пъти по-малко',
  times_total: 'вторият има няколко пъти повече', more_indirect: 'първият има повече', less_indirect: 'първият има по-малко' };

function barItem(ctx) {
  for (let t = 0; t < 8; t++) { const it = barTry(ctx); if (it) return it; }
  return null;
}
function barTry(ctx) {
  const rng = ctx.rng, kinds = (P(ctx).kinds || []).filter((k) => BAR_KINDS.includes(k));
  if (!kinds.length) return null;
  const pr = makeProblem(ctx.skill, ctx.content, rng, { kinds });
  if (!pr) return null;
  const t = pr.template.text + pr.template.ask;
  const two = t.includes('{N1}') && t.includes('{N2}');
  const kind = pr.template.kind;
  if (!two && !['join', 'take'].includes(kind)) return null;
  const v = { ...pr.v };
  if (kind === 'times_less' && v.a % v.k) return null;
  const [n1, n2] = [pr.names[0].name, pr.names[1].name];
  const right = model(kind, v, n1, n2);
  const wrongKinds = MODEL_WRONG[kind].filter((w) => model(w, { ...v, k: v.k || 2, d: v.d ?? v.k ?? v.b ?? 1 }, n1, n2));
  const figs = [right, ...wrongKinds.map((w) => model(w, { ...v, k: v.k || 2, d: v.d ?? v.k ?? (v.b < v.a ? v.b : 1) }, n1, n2))];
  if (figs.some((f) => !f || f.some((r) => !(r.len > 0)))) return null;
  const labels = [MODEL_NAME[kind], ...wrongKinds.map((w) => MODEL_NAME[w])];
  if (new Set(labels).size !== labels.length) return null;
  return choice(rng, labels[0], labels.slice(1), { question: `${story(pr)} Коя схема отговаря на задачата?`, optionFigures: figs.map((f) => bars(f)),
    key: `bar:${pr.template.id}:${Object.values(pr.v).join(',')}`, words: [`tpl:${pr.template.id}`], explain: `Схемата: ${labels[0]}. Решение: ${fmt(pr.tokens)} = ${num(pr.value)}.` });
}

export const barmodel = {
  id: 'barmodel', title: 'Отсечки', icon: 'stacked_bar_chart',
  modes: forSkills(['g1.model.oral', 'g1.model.word_problem', 'g1.model.more_less', 'g2.model.two_step', 'g2.model.times', 'g2.model.mul_problems',
    'g3.model.three_step', 'g3.model.indirect', 'g3.model.relations', 'g3.model.four_ops'], barItem),
};

// --- Подреди решението --------------------------------------------------------------------------------------
function solutionItem(ctx) {
  const kinds = (P(ctx).kinds || []).filter((k) => KINDS[k].steps);
  if (!kinds.length) return null;
  const pr = makeProblem(ctx.skill, ctx.content, ctx.rng, { kinds });
  if (!pr) return null;
  const lines = solutionLines(pr).map((l) => l.text);
  if (new Set(lines).size !== lines.length) return null;
  return { kind: 'order', question: `${story(pr)} Подреди решението.`, items: ctx.rng.shuffle(lines.slice()), answer: lines,
    key: `sol:${pr.template.id}:${Object.values(pr.v).join(',')}`, words: [`tpl:${pr.template.id}`], explain: lines.join(' ') };
}

export const solution = { id: 'solution', title: 'Подреди решението', icon: 'format_list_numbered_rtl', modes: forSkills(MULTI, solutionItem) };

// --- Ловец на грешки в решение --------------------------------------------------------------------------------
export function solutionHunt(ctx) {
  const pr = makeProblem(ctx.skill, ctx.content, ctx.rng);
  if (!pr) return null;
  const lines = solutionLines(pr);
  const rng = ctx.rng, bad = rng.chance(0.75) ? rng.int(lines.length) : -1;
  const tokens = lines.map((l, i) => {
    if (i !== bad) return l.text;
    const right = l.value ?? pr.value, w = right + rng.pick([10, -10, 1, -1, 2]);
    if (w < 0) return null;
    return l.value != null ? l.text.replace(/= [\d ]+$/, `= ${num(w)}`) : l.text.replace(num(right), num(w));
  });
  if (tokens.some((x) => !x)) return null;
  return { kind: 'tapword', layout: 'list', single: true, allowNone: true, question: `${story(pr)} Има ли грешка в решението? Докосни грешния ред.`,
    tokens, wrong: bad >= 0 ? [bad] : [], fixes: bad >= 0 ? { [bad]: lines[bad].text } : {}, key: `shunt:${tokens.join('|')}`, words: [`tpl:${pr.template.id}`],
    explain: lines.map((l) => l.text).join(' ') };
}
