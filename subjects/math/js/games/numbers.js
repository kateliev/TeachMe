/*! TeachMe — Математика · number games: Числова линия, Сравни, Строител, Подреди, Сортировач · PolyForm Noncommercial 1.0.0 */
import { operands, fits, fmt, calc, num, evaluate, lowOf } from '../arith.js';
import { numberLine, dots, dotArray, twoGroups, blocks, figure, trianglePts, angle, linear, shape, money as moneyFig } from '../draw.js';
import { choice, forSkills, numberItem, P, distinctNums, wrongNums } from './util.js';
import { withUnit, money as moneyText } from '../text.js';
import { quantity, UNIT_SKILLS } from './measure.js';

export const COUNT = ['g1.num.count_5', 'g1.num.count_10', 'g1.num.count_20', 'g1.num.round_tens', 'g2.num.to_100', 'g3.num.to_1000'];
export const COMPARE = ['g1.num.compare_5', 'g1.num.compare_10', 'g1.num.compare_20', 'g2.num.compare_100', 'g3.num.compare_1000'];
export const ADDSUB = ['g1.num.addsub_5', 'g1.num.addsub_10', 'g1.num.addsub_20', 'g1.num.addsub_20_cross', 'g1.num.addsub_tens',
  'g2.num.addsub_100', 'g2.num.addsub_100_cross', 'g3.num.addsub_1000', 'g3.num.addsub_1000_cross'];
export const PLACE = ['g1.num.tens_units', 'g2.num.place_value', 'g3.num.place_value'];

/** A random number of the skill's range (round tens for `tens`), at least `lo`. */
export function pickNumber(ctx, lo = null) {
  const p = P(ctx), max = p.max || 20;
  if (p.tens) return 10 * (1 + ctx.rng.int(10));
  const low = lo ?? (max <= 5 ? 0 : lowOf(max));
  return low + ctx.rng.int(max - low + 1);
}

// --- Числова линия ------------------------------------------------------------------------------------------
function linePoint(ctx) {
  const p = P(ctx), max = p.max, rng = ctx.rng;
  let from, to, step, v;
  if (p.tens) { from = 0; to = 100; step = 10; v = 10 * (1 + rng.int(9)); }
  else if (max <= 20) { from = 0; to = max; step = 1; v = 1 + rng.int(max - 1); }
  else if (max <= 100) {
    if (rng.chance(0.5)) { from = 0; to = 100; step = 10; v = 10 * (1 + rng.int(9)); if (v < 30) v += 30; }
    else { from = 20 + 10 * rng.int(8); to = from + 10; step = 1; v = from + 1 + rng.int(9); }
  } else if (rng.chance(0.5)) { from = 0; to = 1000; step = 100; v = 100 * (1 + rng.int(9)); }
  else { from = 100 * (1 + rng.int(9)); to = from + 100; step = 10; v = from + 10 * (1 + rng.int(9)); }
  if (v === from || v === to) return null;
  const neighbours = step === 1 ? [] : [{ v: from }, { v: to }];
  return numberItem(ctx, { answer: v, question: 'Кое число е на мястото на въпроса?', key: `nl:pt:${from}:${to}:${v}`,
    figure: numberLine({ from, to, step, point: v, marks: neighbours, label: step === 1 && to - from > 10 ? 5 : step }),
    explain: `Броим през ${step}: ${num(v - step)}, ${num(v)}, ${num(v + step)}.`, hint: { a: v, op: '+', b: 0 } });
}

function lineNext(ctx) {
  const p = P(ctx), rng = ctx.rng, step = p.tens ? 10 : p.max >= 1000 && rng.chance(0.5) ? rng.pick([10, 100]) : p.max >= 100 && rng.chance(0.3) ? 10 : 1;
  const back = rng.chance(0.35);
  const v = pickNumber(ctx, 0);
  const seq = [0, 1, 2, 3].map((i) => (back ? v - i * step : v + i * step));
  if (seq.some((x) => x < 0 || x > p.max)) return null;
  const k = 1 + rng.int(3);
  return numberItem(ctx, { answer: seq[k], question: back ? 'Кое число липсва? (броим назад)' : 'Кое число липсва?', key: `nl:seq:${seq.join(',')}:${k}`,
    display: seq.map((x, i) => (i === k ? '_' : num(x))).join(', '), explain: `${seq.map(num).join(', ')}: всеки път ${back ? '−' : '+'} ${step}.` });
}

function lineJump(ctx) {
  const p = P(ctx), rng = ctx.rng;
  let a, op, b;
  for (let t = 0; t < 60; t++) {
    if (p.max <= 20 || p.tens) [a, op, b] = operands(ctx.skill, rng, ctx);
    else {
      op = rng.pick(p.ops.filter((o) => o === '+' || o === '-'));
      b = p.cross && p.max <= 100 ? 2 + rng.int(8) : p.max >= 1000 && rng.chance(0.5) ? 100 * (1 + rng.int(4)) : 10 * (1 + rng.int(p.max >= 1000 ? 9 : 5));
      a = lowOf(p.max) + rng.int(p.max - lowOf(p.max));
      if (!fits(p, a, op, b)) { a = null; continue; }
    }
    if (a != null) break;
  }
  if (a == null) return null;
  const r = calc([a, op, b]);
  const step = b % 100 === 0 ? 100 : b % 10 === 0 && (p.max > 20 || p.tens) ? 10 : 1;
  const lo = Math.min(a, r), hi = Math.max(a, r);
  if ((hi - lo) / step > 25) return null;
  const from = Math.max(0, lo - step), to = hi + step;
  return numberItem(ctx, { answer: r, question: 'Къде ще стигнем?', display: `${fmt([a, op, b])} = _`, key: `nl:jump:${a}${op}${b}`,
    figure: numberLine({ from, to, step, marks: [{ v: a }], jumps: [{ from: a, to: r, text: `${op === '+' ? '+' : '−'}${num(b)}` }], label: step }),
    explain: `${fmt([a, op, b])} = ${num(r)}`, hint: { a, op, b } });
}

function lineSkip(ctx, by) {
  const rng = ctx.rng, n = 2 + rng.int(4), k = by ?? 2 + rng.int(4);
  const total = n * k;
  if (total > P(ctx).max) return null;
  return numberItem(ctx, { answer: total, question: `${n} скока по ${k}. Докъде стигаме?`, display: `${n} · ${k} = _`, key: `nl:skip:${n}:${k}`,
    figure: numberLine({ from: 0, to: total + k, step: 1, label: k, marks: [{ v: 0 }], jumps: Array.from({ length: n }, (_, i) => ({ from: i * k, to: (i + 1) * k })) }),
    explain: `${Array(n).fill(k).join(' + ')} = ${n} · ${k} = ${total}` });
}

function evenNext(ctx) {
  const rng = ctx.rng, v = 2 * rng.int(45) + rng.int(2), even = v % 2 === 0;
  return numberItem(ctx, { answer: v + 2, question: `Кое е следващото ${even ? 'четно' : 'нечетно'} число след ${v}?`, key: `nl:even:${v}`,
    figure: numberLine({ from: v - 2, to: v + 4, step: 1, marks: [{ v }], jumps: [{ from: v - 2, to: v, text: '+2' }], point: v + 2 }),
    explain: `${even ? 'Четните' : 'Нечетните'} числа вървят през 2: ${v - 2}, ${v}, ${v + 2}.` });
}

export const numline = {
  id: 'numline', title: 'Числова линия', icon: 'linear_scale',
  modes: {
    ...forSkills(COUNT, (ctx) => (ctx.rng.chance(0.55) ? linePoint(ctx) : lineNext(ctx))),
    ...forSkills(ADDSUB, lineJump),
    'g2.num.even_odd': evenNext,
    'g2.num.mul_meaning': (ctx) => lineSkip(ctx),
    'g3.num.mul_1digit': (ctx) => {   // tens times a one-digit number, by jumps of ten
      const n = 2 + ctx.rng.int(5), k = 10 * (1 + ctx.rng.int(4));
      if (n * k > 100) return null;
      return numberItem(ctx, { answer: n * k, question: `${n} скока по ${k}. Докъде стигаме?`, display: `${k} · ${n} = _`, key: `nl:skip10:${n}:${k}`,
        figure: numberLine({ from: 0, to: n * k + k, step: 10, label: k, marks: [{ v: 0 }], jumps: Array.from({ length: n }, (_, i) => ({ from: i * k, to: (i + 1) * k })) }),
        explain: `${k} · ${n} = ${n * k / 10} десетици = ${n * k}` });
    },
  },
};

// --- Сравни -------------------------------------------------------------------------------------------------
const mark = (x, y) => (x > y ? '>' : x < y ? '<' : '=');
export function compareItem(ctx, left, right, lv, rv, key, explain = null, extra = {}) {
  return choice(ctx.rng, mark(lv, rv), ['<', '>', '='].filter((m) => m !== mark(lv, rv)), {
    question: 'Кой знак слагаш: <, > или =?', display: `${left} _ ${right}`, optionStyle: 'mark', key: `cmp:${key}`,
    explain: explain || `${left} ${mark(lv, rv)} ${right}`, ...extra });
}

function compareNumbers(ctx) {
  const p = P(ctx), rng = ctx.rng;
  if (p.max <= 5 && rng.chance(0.4)) {   // "включително и представени като сбор или разлика"
    const [a, op, b] = operands({ ...ctx.skill, facts: false, params: { max: 5, ops: ['+', '-'] } }, rng, ctx);
    const v = calc([a, op, b]), w = rng.int(6);
    return compareItem(ctx, fmt([a, op, b]), w, v, w, `${a}${op}${b}:${w}`, `${fmt([a, op, b])} = ${v}, затова ${fmt([a, op, b])} ${mark(v, w)} ${w}.`);
  }
  const a = pickNumber(ctx, 0);
  let b = rng.chance(0.15) ? a : pickNumber(ctx, 0);
  if (p.max >= 100 && rng.chance(0.5) && a >= 10) b = Number(String(a).split('').reverse().join('')) || a + 1;   // 47 and 74
  if (b > p.max) b = a;
  return compareItem(ctx, num(a), num(b), a, b, `${a}:${b}`, p.max >= 100 ? 'Сравняваме първо най-старшите цифри (стотици, после десетици, после единици).' : null);
}

function compareExpr(ctx) {
  const rng = ctx.rng, x = operands(ctx.skill, rng, ctx), y = rng.chance(0.25) ? null : operands(ctx.skill, rng, ctx);
  const vx = calc(x);
  const right = y ? fmt(y) : num(vx + rng.pick([0, 1, -1]));
  const vy = y ? calc(y) : Number(right);
  if (vy < 0) return null;
  return compareItem(ctx, fmt(x), right, vx, vy, `${fmt(x)}:${right}`, `${fmt(x)} = ${vx}${y ? `, ${fmt(y)} = ${vy}` : ''}.`);
}

function comparePlace(ctx) {
  const p = P(ctx), rng = ctx.rng, n = pickNumber(ctx, 11);
  const H = Math.floor(n / 100), T = Math.floor((n % 100) / 10), U = n % 10;
  const parts = [placeText(H, 100), placeText(T, 10), placeText(U, 1)].filter(Boolean).join(' и ');
  if (!T || (p.max >= 1000 && !H)) return null;
  const other = rng.pick([n, n + 1, n - 1, Number(String(n).split('').reverse().join('')), n + 10, n - 10].filter((x) => x > 0 && x <= p.max));
  const left = rng.chance(0.5);
  return compareItem(ctx, left ? parts : num(other), left ? num(other) : parts, left ? n : other, left ? other : n, `pv:${n}:${other}:${left}`, `${parts} = ${num(n)}`);
}

function compareProps(ctx, op) {
  const rng = ctx.rng, [f0, f1] = op === '*' ? [2, 9] : [11, 60];
  const a = f0 + rng.int(f1 - f0), b = f0 + rng.int(f1 - f0), c = f0 + rng.int(f1 - f0);
  const S = op === '*' ? '·' : '+';
  const forms = [
    [`${a} ${S} ${b}`, `${b} ${S} ${a}`],
    [`(${a} ${S} ${b}) ${S} ${c}`, `${a} ${S} (${b} ${S} ${c})`],
    [`${a} ${S} ${b}`, `${a} ${S} ${b + 1}`],
    [`${a} ${S} ${b} ${S} ${c}`, `${c} ${S} ${a} ${S} ${b}`],
  ];
  const [l, r] = rng.pick(forms);
  const ev = (s) => evaluate(s.replace(/[()]/g, ' $& ').split(/\s+/).filter(Boolean).map((x) => (/^\d+$/.test(x) ? Number(x) : x === '·' ? '*' : x)));
  const lv = ev(l), rv = ev(r);
  if (lv == null || rv == null || lv > 1000 || rv > 1000) return null;
  return compareItem(ctx, l, r, lv, rv, `${l}:${r}`, lv === rv ? 'Разместваме или групираме числата — резултатът не се променя.' : `${l} = ${lv}, ${r} = ${rv}.`);
}

function compareBrackets(ctx) {
  const rng = ctx.rng, max = P(ctx).max;
  for (let t = 0; t < 40; t++) {
    const a = 10 + rng.int(Math.min(80, max - 10)), b = 2 + rng.int(20), c = 2 + rng.int(20);
    const mul = (P(ctx).ops || []).includes('*') && rng.chance(0.5);
    const L = mul ? [a % 50, '+', b % 9 + 2, '*', c % 8 + 2] : [a, '-', b, '+', c];
    const R = mul ? ['(', a % 50, '+', b % 9 + 2, ')', '*', c % 8 + 2] : [a, '-', '(', b, '+', c, ')'];
    const lv = evaluate(L, max), rv = evaluate(R, max);
    if (lv == null || rv == null) continue;
    return compareItem(ctx, fmt(L), fmt(R), lv, rv, `${fmt(L)}:${fmt(R)}`, `${fmt(L)} = ${lv}, ${fmt(R)} = ${rv}. Скобите се смятат първо.`);
  }
  return null;
}

function compareFractions(ctx) {
  const rng = ctx.rng, parts = P(ctx).parts || [2, 3, 4, 10];
  const one = () => { const d = rng.pick(parts), n = d * (1 + rng.int(d === 10 ? 9 : 9)); return [`1/${d} от ${n}`, n / d]; };
  const [l, lv] = one(), [r, rv] = one();
  if (l === r) return null;
  return compareItem(ctx, l, r, lv, rv, `${l}:${r}`, `${l} = ${lv}, ${r} = ${rv}.`);
}

function compareMoney(ctx) {
  const rng = ctx.rng, coins = P(ctx).coins, M = ctx.content.money;
  const a = rng.pick(coins), b = rng.chance(0.3) ? rng.pick(coins) + rng.pick(coins) : rng.pick(coins);
  if (b > P(ctx).max * 100) return null;
  return compareItem(ctx, moneyText(a, M), moneyText(b, M), a, b, `money:${a}:${b}`, '1 евро = 100 цента.');
}

export function compareUnits(ctx) {
  const q = quantity(ctx);
  if (!q) return null;
  const [l, lv, r, rv, why] = q;
  return compareItem(ctx, l, r, lv, rv, `u:${l}:${r}`, why);
}

export const compare = {
  id: 'compare', title: 'Сравни', icon: 'compare_arrows',
  modes: {
    ...forSkills(COMPARE, compareNumbers),
    ...forSkills(['g1.num.compare_expr', 'g2.num.compare_expr'], compareExpr),
    ...forSkills(PLACE, comparePlace),
    ...forSkills(['g2.num.brackets', 'g2.num.order_ops', 'g3.num.order_ops'], compareBrackets),
    'g2.num.add_properties': (ctx) => compareProps(ctx, '+'),
    'g2.num.mul_properties': (ctx) => compareProps(ctx, '*'),
    'g3.num.fractions': compareFractions,
    ...forSkills(['g1.meas.money_10', 'g1.meas.money_100'], compareMoney),
    ...forSkills(UNIT_SKILLS, compareUnits),
  },
};

// --- Строител -----------------------------------------------------------------------------------------------
const PLACE_WORD = { 100: 'стотици', 10: 'десетици', 1: 'единици' };
const PLACE_ONE = { 100: 'стотица', 10: 'десетица', 1: 'единица' };
/** "3 десетици", "1 десетица", '' for 0. */
export const placeText = (k, u) => (k ? `${k} ${k === 1 ? PLACE_ONE[u] : PLACE_WORD[u]}` : '');
function buildRead(ctx) {
  const p = P(ctx), n = p.max <= 20 && !p.tens ? 1 + ctx.rng.int(p.max) : pickNumber(ctx, p.max >= 1000 ? 101 : 11);
  const small = p.max <= 20 && !p.tens;
  return numberItem(ctx, { answer: n, question: small ? 'Колко са?' : 'Кое число е построено?', key: `blk:read:${n}`,
    figure: small ? dots(n, { per: n > 10 ? 10 : 5 }) : blocks(n),
    explain: small ? `Броим: ${n}.` : blocksText(n), hint: { a: n, op: '+', b: 0 } });
}
const blocksText = (n) => (n === 100 ? '10 десетици = 100' : '') || [[100, Math.floor(n / 100)], [10, Math.floor((n % 100) / 10)], [1, n % 10]].filter(([, k]) => k).map(([u, k]) => placeText(k, u)).join(', ') + ` = ${num(n)}`;

function buildPlace(ctx) {
  const p = P(ctx), rng = ctx.rng, n = pickNumber(ctx, p.max >= 1000 ? 101 : 11);
  const units = p.max >= 1000 ? [100, 10, 1] : [10, 1];
  const u = rng.pick(units), k = Math.floor(n / u) % 10;
  return numberItem(ctx, { answer: k, question: `Колко ${PLACE_WORD[u]} има в числото ${num(n)}?`, key: `blk:place:${n}:${u}`,
    figure: blocks(n), explain: blocksText(n) });
}

function buildCompare(ctx) {
  const rng = ctx.rng, max = Math.min(P(ctx).max, 10);
  const a = 1 + rng.int(max), b = rng.chance(0.2) ? a : 1 + rng.int(max);
  const right = a > b ? 'Вляво са повече' : a < b ? 'Вдясно са повече' : 'Еднакво са';
  return choice(rng, right, ['Вляво са повече', 'Вдясно са повече', 'Еднакво са'].filter((x) => x !== right), {
    question: 'Къде са повече?', figure: twoGroups(a, b), key: `blk:cmp:${a}:${b}`, explain: `Вляво ${a}, вдясно ${b}: ${a} ${mark(a, b)} ${b}.` });
}

function buildSplit(ctx) {
  const rng = ctx.rng, n = 3 + rng.int(8), k = 1 + rng.int(n - 1);
  return numberItem(ctx, { answer: n - k, question: `Има ${n}. Отбелязаните са ${k}. Колко са другите?`, display: `${k} + _ = ${n}`, key: `blk:split:${n}:${k}`,
    figure: dots(n, { marked: k }), explain: `${k} + ${n - k} = ${n}`, hint: { a: n, op: '-', b: k } });
}

function buildGroups(ctx) {
  const rng = ctx.rng, r = 2 + rng.int(5), c = 2 + rng.int(6);
  const right = `${r} · ${c}`;
  return choice(rng, right, [`${r} + ${c}`, `${r} · ${c + 1}`, `${r + 1} · ${c}`].filter((x) => x !== right).slice(0, 2), {
    question: 'Коя сметка показва колко са точките в решетката?', figure: dotArray(r, c), key: `blk:grp:${r}:${c}`,
    explain: `${r} реда по ${c}: ${Array(r).fill(c).join(' + ')} = ${right} = ${r * c}.` });
}

function buildCommutative(ctx) {
  const rng = ctx.rng;
  let r = 2 + rng.int(5), c = 2 + rng.int(6);
  if (r === c) c = r < 7 ? r + 1 : r - 1;
  const hideFirst = rng.chance(0.5);
  return numberItem(ctx, { answer: hideFirst ? c : r,
    question: 'Решетката е завъртяна: точките са същите. Кое число липсва?',
    display: hideFirst ? `${r} · ${c} = _ · ${r}` : `${r} · ${c} = ${c} · _`,
    figure: `<div class="pair">${dotArray(r, c)}${dotArray(c, r)}</div>`,
    key: `blk:comm:${r}:${c}:${hideFirst ? 0 : 1}`,
    explain: `${r} реда по ${c} и ${c} реда по ${r} имат по ${r * c} точки: ${r} · ${c} = ${c} · ${r}.` });
}

function buildArraySplit(ctx) {
  const rng = ctx.rng, r = 6 + rng.int(4), c = 3 + rng.int(7), top = 5, bot = r - top;
  return numberItem(ctx, { answer: r * c,
    question: `Решетката ${r} по ${c} има две части: ${top} реда и ${bot} реда. Колко са точките общо?`,
    display: `${top} · ${c} + ${bot} · ${c} = _`,
    figure: dotArray(r, c, { splitRow: top }),
    key: `blk:asplit:${r}:${c}`,
    explain: `${top} · ${c} = ${top * c} и ${bot} · ${c} = ${bot * c}; общо ${top * c} + ${bot * c} = ${r * c}.`,
    hint: { a: r, op: '*', b: c } });
}

function buildDistribArray(ctx) {
  const rng = ctx.rng, u = 1 + rng.int(7), k = 2 + rng.int(5);
  return numberItem(ctx, { answer: (10 + u) * k,
    question: 'Пресметни по двете части на решетката.',
    display: `(10 + ${u}) · ${k} = 10 · ${k} + ${u} · ${k} = _`,
    figure: dotArray(k, 10 + u, { splitCol: 10 }),
    key: `blk:dist:${u}:${k}`,
    explain: `10 · ${k} = ${10 * k} и ${u} · ${k} = ${u * k}; общо ${10 * k + u * k}.`,
    hint: { a: 10 + u, op: '*', b: k } });
}

function buildDigits(ctx) {
  const rng = ctx.rng, n = rng.chance(0.5) ? rng.int(10) : 10 + rng.int(11);
  const right = n < 10 ? 'едноцифрено число' : 'двуцифрено число';
  return choice(rng, right, [n < 10 ? 'двуцифрено число' : 'едноцифрено число'], {
    question: 'Какво е числото?', display: num(n), figure: n ? blocks(n) : null, key: `blk:dig:${n}`,
    explain: `${n} се пише с ${n < 10 ? 'една цифра' : 'две цифри'}.` });
}

// Grade III builds no whole numbers to count: up to 27 pieces, or 54 for two, is too much counting.
// There the builder only asks for one place (buildPlace); the other number games take its place.
export const build = {
  id: 'build', title: 'Строител', icon: 'view_in_ar',
  modes: {
    ...forSkills(COUNT.filter((id) => id !== 'g3.num.to_1000'), buildRead),
    ...forSkills(['g1.num.tens_units', 'g2.num.place_value'], (ctx) => (ctx.rng.chance(0.5) ? buildRead(ctx) : buildPlace(ctx))),
    'g3.num.place_value': buildPlace,
    ...forSkills(['g1.num.compare_5', 'g1.num.compare_10'], buildCompare),
    ...forSkills(['g1.num.compare_20', 'g2.num.compare_100'], (ctx) => {
      const a = pickNumber(ctx, 11), b = pickNumber(ctx, 11), r = mark(a, b);
      return choice(ctx.rng, r, ['<', '>', '='].filter((m) => m !== r), { question: 'Сравни построените числа: лявото и дясното.', optionStyle: 'mark', key: `blk:${a}:${b}`,
        figure: `<div class="pair">${blocks(a)}${blocks(b)}</div>`, explain: `Вляво ${num(a)}, вдясно ${num(b)}: ${num(a)} ${r} ${num(b)}.` });
    }),
    'g1.num.split_10': buildSplit,
    'g2.num.mul_meaning': buildGroups,
    'g2.num.mul_properties': buildCommutative,
    'g2.num.mul_table': buildArraySplit,
    'g3.num.mul_sum': buildDistribArray,
    'g1.num.one_two_digit': buildDigits,
  },
};

// --- Подреди ------------------------------------------------------------------------------------------------
function orderNumbers(ctx) {
  const p = P(ctx), rng = ctx.rng, n = p.max <= 5 ? 4 : 5;
  const xs = p.tens ? rng.sample([10, 20, 30, 40, 50, 60, 70, 80, 90, 100], n) : distinctNums(rng, n, p.max <= 5 ? 0 : lowOf(p.max) - (p.max >= 100 ? 10 : 5), p.max);
  if (!xs) return null;
  const up = rng.chance(0.6);
  const answer = xs.slice().sort((a, b) => (up ? a - b : b - a)).map(num);
  return { kind: 'order', question: up ? 'Подреди от най-малкото до най-голямото.' : 'Подреди от най-голямото до най-малкото.',
    items: rng.shuffle(answer.slice()), answer, key: `ord:${answer.join(',')}`, explain: answer.join(up ? ' < ' : ' > ') };
}

function orderExpr(ctx) {
  const rng = ctx.rng, xs = [];
  for (let t = 0; t < 40 && xs.length < 4; t++) {
    const e = operands(ctx.skill, rng, ctx), v = calc(e);
    if (!xs.some((x) => x.v === v || x.s === fmt(e))) xs.push({ s: fmt(e), v });
  }
  if (xs.length < 4) return null;
  const answer = xs.slice().sort((a, b) => a.v - b.v);
  return { kind: 'order', question: 'Подреди от най-малкия до най-големия резултат.', items: rng.shuffle(answer.map((x) => x.s)), answer: answer.map((x) => x.s),
    key: `ord:e:${answer.map((x) => x.s).join(',')}`, explain: answer.map((x) => `${x.s} = ${x.v}`).join('; ') };
}

function orderMoney(ctx) {
  const rng = ctx.rng, vals = rng.sample(P(ctx).coins, 4), M = ctx.content.money;
  const answer = vals.slice().sort((a, b) => a - b).map((v) => moneyText(v, M));
  return { kind: 'order', question: 'Подреди от най-малката до най-голямата сума.', items: rng.shuffle(answer.slice()), answer,
    key: `ord:m:${answer.join(',')}`, figure: moneyFig(rng.shuffle(vals.slice())), explain: answer.join(' < ') };
}

function orderUnits(ctx) {
  const qs = [];
  for (let t = 0; t < 30 && qs.length < 4; t++) {
    const q = quantity(ctx);
    if (q && !qs.some((x) => x[1] === q[1] || x[0] === q[0])) qs.push([q[0], q[1]]);
  }
  if (qs.length < 4) return null;
  const answer = qs.slice().sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  return { kind: 'order', question: 'Подреди от най-малкото до най-голямото.', items: ctx.rng.shuffle(answer.slice()), answer, key: `ord:u:${answer.join(',')}`,
    explain: `${answer.join(' < ')}. Превръщаме всичко в една и съща мерна единица.` };
}

function orderHours(ctx, withMinutes) {
  const rng = ctx.rng, ts = [];
  while (ts.length < 4) {
    const h = 6 + rng.int(14), m = withMinutes ? 5 * rng.int(12) : 0, v = h * 60 + m;
    if (!ts.some((x) => x.v === v)) ts.push({ v, s: withMinutes ? `${h}:${String(m).padStart(2, '0')}` : `${h} часа` });
  }
  const answer = ts.slice().sort((a, b) => a.v - b.v).map((x) => x.s);
  return { kind: 'order', question: 'Подреди от най-рано до най-късно през деня.', items: rng.shuffle(answer.slice()), answer, key: `ord:h:${answer.join(',')}`, explain: answer.join(', ') };
}

function orderChart(ctx) {
  const rng = ctx.rng, names = rng.sample(ctx.content.names, 3).map((x) => x.name), counts = distinctNums(rng, 3, 1, 9);
  if (!counts) return null;
  const answer = names.slice().sort((a, b) => counts[names.indexOf(b)] - counts[names.indexOf(a)]);
  return { kind: 'order', question: 'Всяко ● е една топка. Подреди децата от това с най-много топки до това с най-малко.', items: rng.shuffle(names.slice()), answer,
    figure: `<table>${names.map((n, i) => `<tr><th>${n}</th><td style="text-align:left">${'●'.repeat(counts[i])}</td></tr>`).join('')}</table>`,
    key: `ord:chart:${names.join(',')}:${counts.join(',')}`, explain: answer.map((n) => `${n}: ${counts[names.indexOf(n)]}`).join(', ') };
}

export const order = {
  id: 'order', title: 'Подреди', icon: 'format_list_numbered',
  modes: {
    ...forSkills([...COUNT, ...COMPARE, 'g1.num.one_two_digit'], orderNumbers),
    ...forSkills(['g1.num.compare_expr', 'g2.num.compare_expr'], orderExpr),
    ...forSkills(['g1.meas.money_10', 'g1.meas.money_100'], orderMoney),
    ...forSkills(UNIT_SKILLS, orderUnits),
    'g1.meas.hour': (ctx) => orderHours(ctx, false),
    ...forSkills(['g1.model.info', 'g2.model.info', 'g3.model.info'], orderChart),
    'g2.meas.clock': (ctx) => orderHours(ctx, true),
  },
};

// --- Сортировач ----------------------------------------------------------------------------------------------
function sortNumbers(ctx, bins, binOf, n = 6, lo = 0, hi = 100) {
  const xs = distinctNums(ctx.rng, n, lo, hi);
  if (!xs) return null;
  const cards = xs.map((x) => ({ text: num(x), bin: binOf(x) }));
  if (bins.some((_, i) => !cards.some((c) => c.bin === i))) return null;
  return { kind: 'sort', question: 'Подреди числата в кутиите.', bins, cards, key: `sort:${xs.join(',')}` };
}

function sortFigures(ctx, bins, makers, n = 5, question = 'Подреди фигурите в кутиите.') {
  const rng = ctx.rng, cards = [], letters = 'АБВГДЕЖЗ';
  const picks = [...makers.map((_, i) => i), ...Array.from({ length: n - makers.length }, () => rng.int(makers.length))];
  rng.shuffle(picks).forEach((i, k) => cards.push({ text: letters[k], figure: makers[i][0](rng), bin: makers[i][1] }));
  return { kind: 'sort', question, bins, cards, key: `sortfig:${bins.join('|')}:${cards.map((c) => c.bin).join('')}:${rng.int(1e6)}` };
}

function sortParts(ctx, op) {
  const rng = ctx.rng;
  let a, b;
  do { a = 2 + rng.int(op === '+' ? 9 : 8); b = 2 + rng.int(op === '+' ? 9 : 8); } while (a === b);
  const c = op === '+' ? a + b : op === '-' ? a + b : a * b;
  const eq = op === '+' ? [a, '+', b, c] : op === '-' ? [c, '−', a, b] : [a, '·', b, c];
  const bins = op === '+' ? ['събираемо', 'сбор'] : op === '-' ? ['умаляемо', 'умалител', 'разлика'] : ['множител', 'произведение'];
  const cards = op === '+' ? [{ text: num(a), bin: 0 }, { text: num(b), bin: 0 }, { text: num(c), bin: 1 }]
    : op === '-' ? [{ text: num(c), bin: 0 }, { text: num(a), bin: 1 }, { text: num(b), bin: 2 }]
      : [{ text: num(a), bin: 0 }, { text: num(b), bin: 0 }, { text: num(c), bin: 1 }];
  return { kind: 'sort', question: `${eq[0]} ${eq[1]} ${eq[2]} = ${eq[3]}. Кое число какво е?`, bins, cards, key: `sortparts:${op}:${a}:${b}` };
}

function sortDivParts(ctx) {
  const rng = ctx.rng;
  let a, b;
  do { a = 2 + rng.int(8); b = 2 + rng.int(8); } while (a === b);
  return { kind: 'sort', question: `${a * b} : ${a} = ${b}. Кое число какво е?`, bins: ['делимо', 'делител', 'частно'],
    cards: [{ text: num(a * b), bin: 0 }, { text: num(a), bin: 1 }, { text: num(b), bin: 2 }], key: `sortdiv:${a}:${b}` };
}

const triMaker = (kind, o = {}) => (rng) => {
  const pts = trianglePts(kind, rng);
  return figure(pts, { ticks: o.ticks ? ticksOf(pts) : null, rightAngles: o.right });
};
function ticksOf(pts) {
  const s = pts.map((p, i) => Math.hypot(p[0] - pts[(i + 1) % 3][0], p[1] - pts[(i + 1) % 3][1]));
  const eq = (x, y) => Math.abs(x - y) / Math.max(x, y) < 0.01;
  return s.map((x, i) => (s.some((y, j) => j !== i && eq(x, y)) ? 1 : 0));
}

/** Numbers smaller and larger than a round ten or hundred. */
function sortAround(ctx) {
  const max = P(ctx).max, rng = ctx.rng, s = max >= 1000 ? 100 : 10;
  const r = s * (2 + rng.int(max / s - 3));
  const xs = distinctNums(rng, 6, Math.max(r - 2 * s, 0), Math.min(r + 2 * s, max - 1));
  if (!xs || xs.includes(r)) return null;
  const cards = xs.map((x) => ({ text: num(x), bin: x < r ? 0 : 1 }));
  if (!cards.some((c) => c.bin === 0) || !cards.some((c) => c.bin === 1)) return null;
  return { kind: 'sort', question: 'Подреди числата в кутиите.', bins: [`по-малки от ${num(r)}`, `по-големи от ${num(r)}`], cards,
    key: `sort:${r}:${xs.join(',')}` };
}

export const sorter = {
  id: 'sorter', title: 'Сортировач', icon: 'category',
  modes: {
    ...forSkills(['g2.num.compare_100', 'g3.num.to_1000', 'g3.num.compare_1000'], sortAround),
    'g1.num.one_two_digit': (ctx) => sortNumbers(ctx, ['едноцифрени', 'двуцифрени'], (x) => (x < 10 ? 0 : 1), 6, 0, 20),
    'g2.num.even_odd': (ctx) => sortNumbers(ctx, ['четни', 'нечетни'], (x) => x % 2, 6, 1, 100),
    'g1.geo.shapes': (ctx) => sortFigures(ctx, ['триъгълник', 'квадрат', 'кръг'], [[(r) => shape('triangle', r), 0], [(r) => shape('square', r), 1], [(r) => shape('circle', r), 2]]),
    'g1.geo.rect_elements': (ctx) => sortFigures(ctx, ['има върхове', 'няма върхове'], [[(r) => shape('rectangle', r), 0], [(r) => shape('triangle', r), 0], [(r) => shape('circle', r), 1], [(r) => shape('square', r), 0]]),
    'g1.geo.segment': (ctx) => sortFigures(ctx, ['отсечка', 'не е отсечка'], [[() => linear('segment'), 0], [() => linear('curve'), 1], [(r) => shape('circle', r), 1]], 4, 'Кое е отсечка?'),
    'g2.geo.triangle_sides': (ctx) => sortFigures(ctx, ['равностранен', 'равнобедрен', 'разностранен'],
      [[triMaker('equilateral', { ticks: true }), 0], [triMaker('isosceles', { ticks: true }), 1], [triMaker('scalene', { ticks: true }), 2]], 5, 'Подреди триъгълниците. Чертичките показват равни страни.'),
    'g3.geo.triangle_angles': (ctx) => sortFigures(ctx, ['правоъгълен', 'остроъгълен', 'тъпоъгълен'],
      [[triMaker('right', { right: true }), 0], [triMaker('acute'), 1], [triMaker('obtuse'), 2]], 5, 'Подреди триъгълниците според ъглите.'),
    'g3.geo.angle': (ctx) => sortFigures(ctx, ['прав ъгъл', 'остър ъгъл', 'тъп ъгъл'],
      [[(r) => angle('right', r).markup, 0], [(r) => angle('acute', r).markup, 1], [(r) => angle('obtuse', r).markup, 2]], 5, 'Подреди ъглите.'),
    'g3.geo.lines': (ctx) => sortFigures(ctx, ['права линия', 'лъч', 'отсечка', 'крива линия'],
      [[() => linear('line'), 0], [() => linear('ray'), 1], [() => linear('segment'), 2], [() => linear('curve'), 3]], 4, 'Какво е начертано?'),
    'g3.geo.square_rect': (ctx) => sortFigures(ctx, ['правоъгълници', 'не са правоъгълници'],
      [[(r) => shape('square', r), 0], [(r) => shape('rectangle', r), 0], [(r) => shape('triangle', r), 1], [(r) => shape('circle', r), 1]], 5, 'Кои фигури са правоъгълници?'),
    'g1.meas.money_10': (ctx) => {
      const vals = ctx.rng.sample([1, 2, 5, 10, 100, 200, 500, 1000], 6);
      const cards = vals.map((v) => ({ text: moneyText(v, ctx.content.money), bin: v >= 500 ? 1 : 0 }));
      if (!cards.some((c) => c.bin) || cards.every((c) => c.bin)) return null;
      return { kind: 'sort', question: 'Монета или банкнота?', bins: ['монети', 'банкноти'], cards, key: `sort:money:${vals.join(',')}` };
    },
    'g2.meas.time_units': (ctx) => {
      const pool = [['минута', 0], ['час', 0], ['денонощие', 0], ['седмица', 0], ['година', 0], ['метър', 1], ['сантиметър', 1], ['дециметър', 1], ['килограм', 2]];
      const pick = ctx.rng.sample(pool, 6);
      if (new Set(pick.map((x) => x[1])).size < 2) return null;
      const bins = ['време', 'дължина', 'маса'].filter((_, i) => pick.some((x) => x[1] === i));
      const map = ['време', 'дължина', 'маса'];
      return { kind: 'sort', question: 'Какво мерим с тази мерна единица?', bins, cards: pick.map(([w, b]) => ({ text: w, bin: bins.indexOf(map[b]) })), key: `sort:units:${pick.map((x) => x[0]).join(',')}` };
    },
    'g1.num.addends': (ctx) => sortParts(ctx, '+'),
    'g1.num.subtraction_parts': (ctx) => sortParts(ctx, '-'),
    'g2.num.mul_parts': (ctx) => (ctx.rng.chance(0.5) ? sortParts(ctx, '*') : sortDivParts(ctx)),
  },
};
