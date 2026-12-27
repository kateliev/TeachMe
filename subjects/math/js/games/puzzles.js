/*! TeachMe — Математика · lesson games: Числова пирамида, Сметков триъгълник, Магически квадрат, На око, Винаги или никога · PolyForm Noncommercial 1.0.0 */
// The pyramid, triangle and magic square come from the German "productive exercises" (Wittmann & Müller); the line
// with only its ends from the number-line studies of Siegler and Ramani; "always, sometimes or never" from NRICH.
// A lesson has at most one of each cell puzzle (`max: 1`): one takes as long as three or four other items.
import { operands, fmt, calc, num, factKey } from '../arith.js';
import { numberLine } from '../draw.js';
import { forSkills, P, choice } from './util.js';
import { makePyramid, makeTriangle, makeMagic, hiddenText, pyramidShape, triangleShape } from '../puzzles.js';

const ADD_PUZZLE = ['g1.num.addsub_10', 'g1.num.addsub_20', 'g1.num.addsub_20_cross', 'g1.num.addsub_tens',
  'g2.num.addsub_100', 'g2.num.addsub_100_cross', 'g3.num.addsub_1000', 'g3.num.addsub_1000_cross'];

/** One line per empty cell: how to get it from its neighbours. */
function sumsText(values, hide, sums) {
  return [...hide].map((m) => {
    const s = sums.find((q) => q.includes(m) && q.filter((x) => hide.has(x)).length === 1) || sums.find((q) => q.includes(m));
    const [i, j, k] = s;
    return m === k ? `${num(values[i])} + ${num(values[j])} = ${num(values[k])}` : `${num(values[k])} − ${num(values[m === i ? j : i])} = ${num(values[m])}`;
  }).join('; ');
}

function pyramidItem(ctx) {
  const pz = makePyramid(ctx.rng, P(ctx), { blanks: 2 + ctx.rng.int(2) });
  if (!pz) return null;
  const { sums } = pyramidShape(pz.board.h);
  return { kind: 'cells', question: 'Събери двете съседни числа и напиши отговора над тях. Попълни празните места.', board: pz.board,
    answer: hiddenText(pz.board), key: `pyr:${pz.values.join(',')}:${[...pz.hide].sort().join(',')}`, explain: sumsText(pz.values, pz.hide, sums) };
}

function triangleItem(ctx) {
  const pz = makeTriangle(ctx.rng, P(ctx), { blanks: 2 + ctx.rng.int(2) });
  if (!pz) return null;
  return { kind: 'cells', question: 'Събери двете числа в кръгчетата: отговорът е в рамката между тях. Попълни празните места.', board: pz.board,
    answer: hiddenText(pz.board), key: `tri:${pz.values.join(',')}:${[...pz.hide].sort().join(',')}`,
    explain: sumsText(pz.values, pz.hide, triangleShape().sums) };
}

function magicItem(ctx) {
  const pz = makeMagic(ctx.rng, P(ctx), { blanks: 2 + ctx.rng.int(2) });
  if (!pz) return null;
  return { kind: 'cells', question: `Събери трите числа във всеки ред, във всяка колона и по двата диагонала: винаги се получава ${num(pz.sum)}. Попълни празните места.`,
    board: pz.board, answer: hiddenText(pz.board), key: `mag:${pz.values.join(',')}:${[...pz.hide].sort().join(',')}`,
    explain: `Във всеки ред: ${[0, 1, 2].map((r) => pz.values.slice(3 * r, 3 * r + 3).map(num).join(' + ')).join('; ')} = ${num(pz.sum)}` };
}

export const pyramid = { id: 'pyramid', title: 'Числова пирамида', icon: 'change_history', max: 1, modes: forSkills(ADD_PUZZLE, pyramidItem) };
export const triangle = { id: 'triangle', title: 'Сметков триъгълник', icon: 'details', max: 1,
  modes: forSkills(['g1.num.addsub_20', 'g1.num.addsub_20_cross', 'g2.num.addsub_100', 'g2.num.addsub_100_cross', 'g3.num.addsub_1000', 'g3.num.addsub_1000_cross'], triangleItem) };
export const magic = { id: 'magic', title: 'Магически квадрат', icon: 'grid_3x3', max: 1, modes: forSkills(['g2.num.addsub_100_cross', 'g3.num.addsub_1000_cross'], magicItem) };

// --- На око: a number line with only its two ends ------------------------------------------------------------------
/** The line and how close is close enough: a twentieth of the line (at least 1). */
function lineOf(p) {
  const to = p.max >= 1000 ? 1000 : p.max >= 100 ? 100 : p.max;
  return { from: 0, to, tol: Math.max(1, to / 20), step: to >= 1000 ? 10 : 1 };
}

const halfOf = (v, to) => (v === to / 2 ? 'точно по средата' : v < to / 2 ? 'в първата половина' : 'във втората половина');

function placeItem(ctx) {
  const p = P(ctx), L = lineOf(p), rng = ctx.rng, edge = Math.ceil(L.to * 0.08);
  let v = edge + rng.int(L.to - 2 * edge + 1);
  if (p.tens) v = 10 * Math.max(1, Math.min(9, Math.round(v / 10)));
  else if (L.to >= 1000) v = 10 * Math.round(v / 10);
  if (v <= L.from || v >= L.to) return null;
  return { kind: 'estimate', question: `Къде е числото ${num(v)}?`, ...L, target: v, key: `est:${L.to}:${v}`,
    explain: `${num(v)} е ${halfOf(v, L.to)} на линията.` };
}

function readItem(ctx) {
  const p = P(ctx), L = lineOf(p), rng = ctx.rng, edge = Math.ceil(L.to * 0.1);
  const round = p.tens || L.to >= 100 ? (L.to >= 1000 ? 50 : 5) : 1;
  const v = round * Math.round((edge + rng.int(L.to - 2 * edge + 1)) / round);
  if (v <= 0 || v >= L.to) return null;
  const gap = Math.max(round, Math.round(L.to / 4 / round) * round);
  const wrong = rng.shuffle([v - gap, v + gap, v - 2 * gap, v + 2 * gap].filter((x) => x > 0 && x < L.to)).slice(0, 2);
  if (wrong.length < 2) return null;
  return choice(rng, num(v), wrong.map(num), { question: 'Кое число е на мястото на въпроса?', key: `est:read:${L.to}:${v}`,
    figure: numberLine({ from: 0, to: L.to, step: L.to, point: v }), explain: `${num(v)} е ${halfOf(v, L.to)} на линията.` });
}

/** Rough front-end estimation before calculating: is the result smaller or larger than a round benchmark? */
export function calcEstimateItem(ctx) {
  const p = P(ctx), rng = ctx.rng, big = (p.max || 100) >= 1000;
  const benches = ctx.skill.id === 'g3.num.div_1digit' ? [100, 200] : big ? [100, 300, 500] : [50];
  for (let t = 0; t < 50; t++) {
    const T = rng.pick(benches);
    const e = operands({ ...ctx.skill, facts: false }, rng, ctx);
    const ans = calc(e), margin = T >= 300 ? 55 : T >= 100 ? 18 : 9;
    if (Math.abs(ans - T) < margin) continue;
    const [a, op, b] = e;
    const step = big && a >= 100 ? 100 : 10;
    const rA = op === '*' || op === '/' ? (a >= 100 ? Math.round(a / 100) * 100 : a >= 20 ? Math.round(a / 10) * 10 : a) : Math.round(a / step) * step;
    const rB = op === '+' || op === '-' ? Math.round(b / (b >= 100 ? 100 : 10)) * (b >= 100 ? 100 : 10) : b;
    const approx = op === '+' ? rA + rB : op === '-' ? rA - rB : op === '*' ? rA * rB : Math.round(rA / rB);
    const more = `по-голям от ${num(T)}`, less = `по-малък от ${num(T)}`;
    const right = ans > T ? more : less, wrong = ans > T ? less : more;
    return choice(rng, right, [wrong], {
      question: `Без да смяташ точно: резултатът е по-малък или по-голям от ${num(T)}?`,
      display: fmt(e), key: `est:calc:${factKey(e)}:${T}`,
      explain: `Оценка на око: около ${fmt([rA, op, rB])} ≈ ${num(approx)}, значи е ${right} (${fmt(e)} = ${num(ans)}).`,
    });
  }
  return null;
}

const ESTIMATE = ['g1.num.count_10', 'g1.num.count_20', 'g1.num.round_tens', 'g2.num.to_100', 'g3.num.to_1000'];
const CALC_ESTIMATE = ['g2.num.addsub_100', 'g2.num.addsub_100_cross', 'g2.num.mul_table',
  'g3.num.addsub_1000', 'g3.num.addsub_1000_cross', 'g3.num.mul_1digit', 'g3.num.div_1digit'];
export const estimate = {
  id: 'estimate', title: 'На око', icon: 'straighten',
  modes: {
    ...forSkills(ESTIMATE, (ctx) => (ctx.rng.chance(0.7) ? placeItem(ctx) : readItem(ctx))),
    ...forSkills(CALC_ESTIMATE, calcEstimateItem),
  },
};

// --- Винаги, понякога или никога? ----------------------------------------------------------------------------------
const ASN = ['Винаги', 'Понякога', 'Никога'];
const W = 0, S = 1, N = 2;
/** [statement, answer, why] per skill. Every "понякога" names a case where it is true and one where it is not. */
export const ASN_STATEMENTS = {
  'g1.num.addsub_10': [
    ['Като съберем две числа, получаваме число, по-голямо от всяко от тях.', S, '3 + 4 = 7, но 5 + 0 = 5.'],
    ['Като от едно число извадим друго, получаваме по-малко число.', S, '7 − 2 = 5, но 7 − 0 = 7.'],
    ['Като от число извадим същото число, получаваме 0.', W, '6 − 6 = 0, 9 − 9 = 0.'],
    ['Като към число прибавим 0, числото се променя.', N, '4 + 0 = 4, 8 + 0 = 8.'],
  ],
  'g1.num.compare_20': [
    ['Число с две цифри е по-голямо от число с една цифра.', W, '10 > 9, 15 > 7.'],
    ['Между две съседни числа има друго число.', N, 'След 7 веднага идва 8.'],
  ],
  'g2.num.addsub_100': [
    ['Като съберем две двуцифрени числа, получаваме двуцифрено число.', S, '23 + 41 = 64, но 60 + 50 = 110.'],
    ['Като към число прибавим 10, цифрата на единиците не се променя.', W, '34 + 10 = 44, 7 + 10 = 17.'],
  ],
  'g2.num.even_odd': [
    ['Като съберем две четни числа, получаваме четно число.', W, '4 + 6 = 10, 8 + 12 = 20.'],
    ['Като съберем две нечетни числа, получаваме нечетно число.', N, '3 + 5 = 8, 7 + 9 = 16: получава се четно число.'],
    ['Като съберем четно и нечетно число, получаваме четно число.', N, '4 + 3 = 7, 10 + 5 = 15: получава се нечетно число.'],
    ['Число, което завършва на 0, е четно.', W, '10, 20 и 70 се делят на 2.'],
  ],
  'g2.num.mul_table': [
    ['Като умножим две числа, получаваме число, по-голямо от всяко от тях.', S, '3 · 4 = 12, но 5 · 1 = 5.'],
    ['Като умножим число по 1, получаваме същото число.', W, '7 · 1 = 7, 1 · 9 = 9.'],
    ['Като умножим число по 10, получаваме число, което завършва на 0.', W, '4 · 10 = 40, 10 · 10 = 100.'],
    ['Като разделим число на 1, получаваме същото число.', W, '8 : 1 = 8, 6 : 1 = 6.'],
  ],
  'g2.num.zero': [
    ['Като умножим число по 0, получаваме 0.', W, '6 · 0 = 0, 0 · 9 = 0.'],
    ['Като разделим 0 на число, получаваме 0.', W, '0 : 5 = 0, 0 : 8 = 0.'],
  ],
  'g3.num.addsub_1000': [
    ['Като съберем две трицифрени числа, получаваме трицифрено число.', S, '120 + 300 = 420, но 500 + 500 = 1000.'],
    ['Като от трицифрено число извадим 100, получаваме трицифрено число.', S, '450 − 100 = 350, но 150 − 100 = 50.'],
  ],
  'g1.geo.rect_elements': [
    ['Триъгълникът има 4 върха.', N, 'Триъгълникът има 3 върха.'],
    ['Правоъгълникът има 4 страни.', W, 'Всеки правоъгълник има 4 страни и 4 върха.'],
  ],
  'g2.geo.triangle_sides': [
    ['Равностранният триъгълник е равнобедрен.', W, 'Щом трите страни са равни, две от тях също са равни.'],
    ['Равнобедреният триъгълник е равностранен.', S, 'Само когато и третата страна е равна на другите две.'],
    ['Разностранният триъгълник има две равни страни.', N, 'При него трите страни са различни.'],
  ],
  'g3.geo.square_rect': [
    ['Квадратът е правоъгълник.', W, 'Квадратът е правоъгълник с четири равни страни.'],
    ['Правоъгълникът е квадрат.', S, 'Само когато четирите му страни са равни.'],
  ],
  'g3.geo.triangle_angles': [
    ['Триъгълникът има два прави ъгъла.', N, 'Триъгълникът има най-много един прав ъгъл.'],
    ['Правоъгълният триъгълник има един прав ъгъл.', W, 'Затова се казва правоъгълен.'],
  ],
};

function asnItem(ctx) {
  const [statement, a, why] = ctx.rng.pick(ASN_STATEMENTS[ctx.skill.id]);
  return { kind: 'choice', question: 'Винаги, понякога или никога?', display: statement, options: ASN.slice(), answer: a,
    key: `asn:${statement}`, explain: `${ASN[a]}. ${why}` };
}
export const asn = { id: 'asn', title: 'Винаги или никога', icon: 'psychology_alt', modes: forSkills(Object.keys(ASN_STATEMENTS), asnItem) };
