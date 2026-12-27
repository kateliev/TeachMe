/*! TeachMe — Математика · calculation games: Бързи сметки, Скритото число, Ред на действията, Ловец на грешки, Колонка, Вярно или не · PolyForm Noncommercial 1.0.0 */
import { operands, fmt, calc, num, evaluate, factKey, family, hintsFor, crosses, SYM } from '../arith.js';
import { figure, trianglePts, shape, fraction, dots, dotArray } from '../draw.js';
import { choice, forSkills, numberItem, P, trueFalse, uniq } from './util.js';
import { ADDSUB, PLACE } from './numbers.js';
import { quantity, conversionsOf, UNIT_SKILLS } from './measure.js';
import { withUnit } from '../text.js';

export const FACT_SKILLS = ['g1.num.addsub_5', 'g1.num.addsub_10', 'g1.num.addsub_20', 'g1.num.addsub_20_cross', 'g2.num.mul_table'];
export const MULDIV = ['g2.num.mul_meaning', 'g2.num.mul_table', 'g2.num.zero', 'g2.num.div_check', 'g3.num.mul_1digit', 'g3.num.div_1digit'];

// --- Бързи сметки -------------------------------------------------------------------------------------------
/** One calculation; fact skills carry the fact so that the child's fact boxes are updated. */
export function quick(ctx, ops = null) {
  const e = operands(ctx.skill, ctx.rng, ctx, ops), [a, op, b] = e, ans = calc(e);
  const it = numberItem(ctx, { answer: ans, question: 'Пресметни.', display: `${fmt(e)} = _`, key: `quick:${factKey(e)}`, words: [`fact:${factKey(e)}`],
    explain: explainCalc(ctx, e, ans), hint: { a, op, b } });
  if (ctx.skill.facts) { it.fact = factKey(e); it.repeatOk = true; }
  return it;
}

function explainCalc(ctx, [a, op, b], ans) {
  const p = P(ctx);
  if ((op === '+' || op === '-') && p.cross && p.max === 20) {
    const to10 = op === '+' ? 10 - a : a - 10;
    if (op === '+' && to10 > 0 && to10 < b) return `${a} + ${to10} = 10, 10 + ${b - to10} = ${ans}.`;
    if (op === '-' && to10 > 0 && to10 < b) return `${a} − ${to10} = 10, 10 − ${b - to10} = ${ans}.`;
  }
  if (op === '/') return `${ans} · ${b} = ${a}, затова ${fmt([a, op, b])} = ${ans}.`;
  return `${fmt([a, op, b])} = ${num(ans)}`;
}

/** A fact family: four facts that belong together, one step each (shown "sometimes", see the plan). */
function factFamily(ctx) {
  const e = operands(ctx.skill, ctx.rng, ctx);
  const fam = uniq(family(e).map(factKey)).map((k) => family(e).find((f) => factKey(f) === k)).filter((f) => f.every((x) => typeof x === 'string' || x >= 0));
  if (fam.length < 3 || fam.some((f) => f[1] === '/' && f[2] === 0)) return null;
  const steps = ctx.rng.shuffle(fam).slice(0, 3).map((f) => ({ kind: 'number', question: '', display: `${fmt(f)} = _`, answer: calc(f) }));
  return { kind: 'steps', question: 'Едно семейство сметки. Пресметни всички.', steps, key: `fam:${factKey(e)}`, words: [`fact:${factKey(e)}`], fact: factKey(e), repeatOk: true,
    explain: fam.map((f) => `${fmt(f)} = ${calc(f)}`).join('; ') };
}

function zeroItem(ctx) {
  const rng = ctx.rng, x = 1 + rng.int(10), k = rng.int(3);
  const [e, ans] = k === 0 ? [[0, '*', x], 0] : k === 1 ? [[x, '*', 0], 0] : [[0, '/', x], 0];
  return numberItem(ctx, { answer: ans, question: 'Пресметни.', display: `${fmt(e)} = _`, key: `zero:${factKey(e)}`,
    explain: k < 2 ? 'Всяко число, умножено по 0, дава 0.' : '0, разделено на число, дава 0.', hint: { a: e[0], op: e[1], b: e[2] } });
}

export const facts = {
  id: 'facts', title: 'Бързи сметки', icon: 'bolt',
  modes: {
    ...forSkills(ADDSUB, (ctx) => (ctx.skill.facts && ctx.rng.chance(0.15) ? factFamily(ctx) : quick(ctx))),
    'g2.num.mul_table': (ctx) => (ctx.rng.chance(0.2) ? factFamily(ctx) : quick(ctx)),
    'g2.num.mul_meaning': quick,
    'g2.num.div_check': quick,
    'g2.num.zero': (ctx) => (ctx.rng.chance(0.6) ? zeroItem(ctx) : quick(ctx)),
    'g3.num.mul_1digit': quick,
    'g3.num.div_1digit': quick,
  },
};

// --- Скритото число -----------------------------------------------------------------------------------------
const BOX = '_';
/** a op b = c (or c = a op b) with one of the three hidden. which: 0, 1 or 2. */
export function hiddenItem(ctx, which = ctx.rng.int(3), e = operands(ctx.skill, ctx.rng, ctx), terms = null) {
  const [a, op, b] = e, c = calc(e);
  const flip = ctx.rng.chance(0.3);
  const left = [which === 0 ? BOX : num(a), SYM[op], which === 1 ? BOX : num(b)].join(' ');
  const right = which === 2 ? BOX : num(c);
  const display = flip ? `${right} = ${left}` : `${left} = ${right}`;
  const ans = [a, b, c][which];
  let how;
  if (which === 2) how = `${fmt(e)} = ${c}`;
  else if (op === '+') how = `${c} − ${which ? a : b} = ${ans}`;
  else if (op === '-') how = which === 0 ? `${c} + ${b} = ${ans}` : `${a} − ${c} = ${ans}`;
  else if (op === '*') how = `${c} : ${which ? a : b} = ${ans}`;
  else how = which === 0 ? `${c} · ${b} = ${ans}` : `${a} : ${c} = ${ans}`;
  const wrongOp = op === '+' ? c + (which ? a : b) : op === '-' ? (which === 0 ? c - b : a + c) : op === '*' ? c * (which ? a : b) : (which === 0 ? Math.round(c / b) : a * c);
  const it = numberItem(ctx, { answer: ans, question: 'Кое число е скрито?', display, key: `hid:${factKey(e)}:${which}${flip ? ':f' : ''}`, words: [`fact:${factKey(e)}`],
    explain: `Намираме го така: ${how}.`, hint: { a, op, b, wrongOp }, terms });
  if (ctx.skill.facts) { it.fact = factKey(e); it.repeatOk = true; }
  return it;
}

/** A balance equation with an operation on both sides, e.g. 8 + 4 = _ + 5 or 6 · 4 = 3 · _. */
function hiddenBalance(ctx, mode = '+') {
  const rng = ctx.rng, max = P(ctx).max || 100;
  const bTxt = ctx.content.mistakes?.balance_side || 'Отляво и отдясно на „=“ трябва да се получава едно и също число.';
  if (mode === '*') {
    const pairs = [];
    for (let a = 2; a <= 9; a++) for (let b = a; b <= 9; b++) {
      const p = a * b, others = [];
      for (let c = 2; c <= 10; c++) if (p % c === 0 && p / c >= 2 && p / c <= 10 && c !== a && c !== b) others.push([c, p / c]);
      if (others.length) pairs.push([a, b, p, others]);
    }
    if (!pairs.length) return null;
    const [x, y, p, others] = rng.pick(pairs);
    const [a, b] = rng.chance(0.5) ? [x, y] : [y, x];
    const [c, ans] = rng.pick(others);
    const otherSide = rng.chance(0.5) ? `${BOX} · ${c}` : `${c} · ${BOX}`;
    const flip = rng.chance(0.35);
    const display = flip ? `${otherSide} = ${a} · ${b}` : `${a} · ${b} = ${otherSide}`;
    return numberItem(ctx, { answer: ans, question: 'Кое число е скрито?', display,
      key: `hid:balm:${a}*${b}:${c}:${flip ? 1 : 0}`, explain: `${a} · ${b} = ${p}, затова ${p} : ${c} = ${ans}.`,
      hint: { a: p, op: '/', b: c }, extraHints: { [p]: bTxt, [p * c]: bTxt } });
  }
  for (let t = 0; t < 30; t++) {
    const ops = (P(ctx).ops || ['+', '-']).filter((o) => o === '+' || o === '-');
    const e = operands({ ...ctx.skill, facts: false, params: { ...P(ctx), max, ops: ops.length ? ops : ['+'] } }, rng, ctx);
    const [a, op, b] = e, s = calc(e);
    if (s < 4 || s > max) continue;
    const lo = Math.max(1, s - (max <= 20 ? 10 : s - 1)), hi = s - 1;
    const cands = [];
    for (let k = 0; k < 12; k++) {
      const d = lo + rng.int(Math.max(1, hi - lo + 1));
      if (d >= 1 && d < s && d !== a && d !== b) cands.push(d);
    }
    if (!cands.length) continue;
    const d = rng.pick(cands), ans = s - d;
    if (P(ctx).cross === false && crosses(ans, '+', d)) continue;
    const boxSide = rng.chance(0.5) ? `${BOX} + ${num(d)}` : `${num(d)} + ${BOX}`;
    const flip = rng.chance(0.3);
    const display = flip ? `${boxSide} = ${fmt(e)}` : `${fmt(e)} = ${boxSide}`;
    return numberItem(ctx, { answer: ans, question: 'Кое число е скрито?', display,
      key: `hid:bal:${factKey(e)}:${d}:${flip ? 1 : 0}`, explain: `${fmt(e)} = ${num(s)}, затова ${num(s)} − ${num(d)} = ${num(ans)}.`,
      hint: { a: s, op: '-', b: d }, extraHints: { [s]: bTxt, [s + d]: bTxt } });
  }
  return null;
}

function hiddenPlace(ctx) {
  const max = P(ctx).max, rng = ctx.rng;
  const n = max >= 1000 ? 101 + rng.int(899) : max >= 100 ? 21 + rng.int(79) : 11 + rng.int(9);
  const H = Math.floor(n / 100) * 100, T = Math.floor((n % 100) / 10) * 10, U = n % 10;
  const parts = [H, T, U].filter((x) => x);
  if (parts.length < 2) return null;
  const k = rng.int(parts.length), ans = parts[k];
  const shown = parts.map((x, i) => (i === k ? BOX : num(x)));
  return numberItem(ctx, { answer: ans, question: 'Кое число е скрито?', display: `${num(n)} = ${shown.join(' + ')}`, key: `hid:pv:${n}:${k}`,
    explain: `${num(n)} = ${parts.map(num).join(' + ')}`, hint: { a: n, op: '+', b: 0 } });
}

function hiddenSplit(ctx) {
  const rng = ctx.rng, n = 2 + rng.int(9), a = rng.int(n + 1);
  return numberItem(ctx, { answer: n - a, question: 'Кое число е скрито?', display: rng.chance(0.5) ? `${n} = ${a} + ${BOX}` : `${a} + ${BOX} = ${n}`, key: `hid:split:${n}:${a}`,
    explain: `${a} + ${n - a} = ${n}`, hint: { a: n, op: '-', b: a } });
}

function hiddenDistrib(ctx, op) {
  const rng = ctx.rng, t = 10 * (1 + rng.int(op === '*' ? 9 : 9)), u = 1 + rng.int(9), k = 2 + rng.int(8);
  if (op === '*') {
    if ((t + u) * k > 1000) return null;
    const which = rng.int(2);
    const disp = `(${t} + ${u}) · ${k} = ${which ? BOX : t} · ${k} + ${which ? u : BOX} · ${k}`;
    return numberItem(ctx, { answer: which ? t : u, question: 'Кое число е скрито?', display: disp, key: `hid:dist:${t}:${u}:${k}:${which}`,
      explain: `Умножаваме всяко събираемо: (${t} + ${u}) · ${k} = ${t} · ${k} + ${u} · ${k} = ${t * k + u * k}.` });
  }
  const a = k * (1 + rng.int(9)) * 10, b = k * (1 + rng.int(9));
  const disp = `(${a} + ${b}) : ${k} = ${a} : ${k} + ${BOX}`;
  return numberItem(ctx, { answer: b / k, question: 'Кое число е скрито?', display: disp, key: `hid:ddist:${a}:${b}:${k}`,
    explain: `Делим всяко събираемо: ${a} : ${k} + ${b} : ${k} = ${a / k} + ${b / k} = ${(a + b) / k}.` });
}

function hiddenSide(ctx) {
  const rng = ctx.rng, a = 3 + rng.int(15), b = 3 + rng.int(15), c = Math.max(Math.abs(a - b) + 1, 3 + rng.int(15));
  if (c >= a + b) return null;
  const P_ = a + b + c;
  return numberItem(ctx, { answer: c, unit: 'см', question: `Обиколката на триъгълника е ${P_} см. Две от страните са ${a} см и ${b} см. Колко е третата страна?`,
    figure: figure(triFrom(a, b, c), { labels: [`${a} см`, `${b} см`, '?'] }), key: `hid:side:${a}:${b}:${c}`,
    explain: `${P_} − ${a} − ${b} = ${c}`, hint: { a: P_, op: '-', b: a + b, partial: a + b, wrongOp: P_ + a + b } });
}
function triFrom(a, b, c) {   // sides: p0p1 = a, p1p2 = b, p2p0 = c
  const x = (a * a + c * c - b * b) / (2 * a);
  return [[0, 0], [a, 0], [x, -Math.sqrt(Math.max(1, c * c - x * x))]];
}

export const hidden = {
  id: 'hidden', title: 'Скритото число', icon: 'help_center',
  modes: {
    ...forSkills(ADDSUB, (ctx) => (P(ctx).max >= 10 && !P(ctx).tens && ctx.rng.chance(0.28) ? hiddenBalance(ctx, '+') : null) || hiddenItem(ctx)),
    'g1.num.split_10': hiddenSplit,
    'g1.num.addends': (ctx) => hiddenItem(ctx, ctx.rng.int(2)),
    'g1.num.subtraction_parts': (ctx) => hiddenItem(ctx, ctx.rng.int(2)),
    'g1.num.compare_expr': (ctx) => hiddenBalance(ctx, '+'),
    'g2.num.compare_expr': (ctx) => hiddenBalance(ctx, '+'),
    'g2.num.add_properties': (ctx) => hiddenBalance(ctx, '+'),
    'g2.num.unknown_addend': (ctx) => (ctx.rng.chance(0.3) ? hiddenBalance(ctx, '+') : null) || hiddenItem(ctx, ctx.rng.int(2), operands(ctx.skill, ctx.rng, ctx, ['+'])),
    'g2.num.mul_properties': (ctx) => hiddenBalance(ctx, '*'),
    'g2.num.unknown_factor': (ctx) => (ctx.rng.chance(0.25) ? hiddenBalance(ctx, '*') : null) || hiddenItem(ctx, ctx.rng.int(2), operands(ctx.skill, ctx.rng, ctx, ['*'])),
    'g2.num.mul_table': (ctx) => (ctx.rng.chance(0.22) ? hiddenBalance(ctx, '*') : null) || hiddenItem(ctx, ctx.rng.int(2)),
    'g2.num.mul_parts': (ctx) => hiddenItem(ctx),
    'g2.num.zero': (ctx) => hiddenItem(ctx, 2, [0, '*', 1 + ctx.rng.int(10)]),
    'g2.num.div_check': (ctx) => hiddenItem(ctx, ctx.rng.int(2), operands(ctx.skill, ctx.rng, ctx, ['/'])),
    'g3.num.unknown_minuend': (ctx) => hiddenItem(ctx, 0, operands(ctx.skill, ctx.rng, ctx, ['-'])),
    'g3.num.unknown_dividend': (ctx) => hiddenItem(ctx, 0, operands(ctx.skill, ctx.rng, ctx, ['/'])),
    'g3.num.mul_1digit': (ctx) => hiddenItem(ctx, 2),
    'g3.num.div_1digit': (ctx) => hiddenItem(ctx, ctx.rng.int(3)),
    ...forSkills(PLACE, hiddenPlace),
    'g3.num.mul_sum': (ctx) => hiddenDistrib(ctx, '*'),
    'g3.num.div_sum': (ctx) => hiddenDistrib(ctx, '/'),
    'g2.meas.missing_side': hiddenSide,
    'g2.meas.perimeter_ways': hiddenSide,
    'g3.num.fractions': (ctx) => {
      const rng = ctx.rng, d = rng.pick(P(ctx).parts), q = 2 + rng.int(9);
      return numberItem(ctx, { answer: d * q, question: 'Кое число е скрито?', display: `1/${d} от ${BOX} = ${q}`, key: `hid:frac:${d}:${q}`,
        explain: `Цялото е ${d} пъти по-голямо: ${q} · ${d} = ${d * q}.`, hint: { a: q, op: '*', b: d, wrongOp: q + d } });
    },
  },
};

// --- Ред на действията --------------------------------------------------------------------------------------
function makeExpr(ctx, kinds) {
  const rng = ctx.rng, p = P(ctx), max = p.max;
  const n = (lo, hi) => lo + rng.int(hi - lo + 1);
  const m = () => { const x = n(2, 9), y = n(2, 9); return rng.chance(0.5) ? [x, '*', y] : [x * y, '/', y]; };
  const big = max >= 1000;
  const pat = {
    brackets: () => rng.pick([
      () => [n(20, max - 10), '-', '(', n(2, 30), '+', n(2, 30), ')'],
      () => ['(', n(10, 60), '-', n(2, 20), ')', '+', n(2, 30)],
      () => [n(10, 60), '+', '(', n(20, 40), '-', n(2, 19), ')'],
    ])(),
    mixed: () => rng.pick([
      () => [n(10, big ? 300 : 60), rng.pick(['+', '-']), ...m()],
      () => [...m(), '+', n(2, 40)],
      () => ['(', n(2, 6), '+', n(2, 4), ')', '*', n(2, 9)],
      () => [n(20, big ? 500 : 90), '-', ...m(), '+', n(2, 20)],
      () => big ? [n(11, 99), '*', n(2, 9), '-', n(10, 99)] : [...m(), '-', n(1, 9)],
      () => big ? ['(', n(100, 400), '+', n(10, 99), ')', ':', rng.pick([2, 3, 5])] : [n(10, 50), '-', '(', ...m(), ')'],
    ])(),
    three: () => [n(2, 9), '+', n(2, 9), '+', n(2, 9)],
    easy: () => { const a = n(11, 49), b = 10 * n(1, 5) - (a % 10), c = n(11, 39); return rng.chance(0.5) ? [a, '+', c, '+', b] : [a, '+', b, '+', c]; },
    easymul: () => [rng.pick([2, 5]), '*', n(2, 9), '*', rng.pick([5, 2, 10])],
  };
  for (let t = 0; t < 60; t++) {
    const tok = pat[rng.pick(kinds)]();
    const v = evaluate(tok, max);
    if (v != null) return { tok, v };
  }
  return null;
}

function orderOps(ctx, kinds) {
  const e = makeExpr(ctx, kinds);
  if (!e) return null;
  const rng = ctx.rng, hasMul = e.tok.some((x) => x === '*' || x === '/'), hasBr = e.tok.includes('(');
  if (rng.chance(0.3) && (hasMul || hasBr) && kinds[0] !== 'three' && kinds[0] !== 'easy') {
    // which operation comes first?
    const ops = e.tok.map((x, i) => [x, i]).filter(([x]) => ['+', '-', '*', '/'].includes(x));
    if (ops.length >= 2) {
      const first = firstOp(e.tok);
      const label = (i) => `${fmt([e.tok[i - 1] === ')' ? '…' : e.tok[i - 1], e.tok[i], e.tok[i + 1] === '(' ? '…' : e.tok[i + 1]])}`;
      const opts = uniq(ops.map(([, i]) => label(i)));
      if (opts.length === ops.length) {
        return choice(rng, label(first), opts.filter((o) => o !== label(first)), { question: 'Кое действие правиш първо?', display: fmt(e.tok), key: `ops:first:${fmt(e.tok)}`,
          explain: hasMul ? 'Първо скобите, после · и :, накрая + и −.' : 'Първо смятаме в скобите.' });
      }
    }
  }
  return numberItem(ctx, { answer: e.v, question: 'Пресметни.', display: `${fmt(e.tok)} = _`, key: `ops:${fmt(e.tok)}`,
    explain: kinds[0] === 'easy' ? 'Събери първо числата, които правят кръгло число.' : `${fmt(e.tok)} = ${num(e.v)}`, hint: { tokens: e.tok } });
}

/** Index of the operation done first (brackets, then · :, then + −; left to right). */
function firstOp(tok) {
  const br = tok.indexOf('(');
  const scan = (from, to) => {
    for (let i = from; i < to; i++) if (tok[i] === '*' || tok[i] === '/') return i;
    for (let i = from; i < to; i++) if (tok[i] === '+' || tok[i] === '-') return i;
    return -1;
  };
  if (br >= 0) return scan(br + 1, tok.indexOf(')'));
  return scan(0, tok.length);
}

export const orderops = {
  id: 'orderops', title: 'Ред на действията', icon: 'functions',
  modes: {
    'g1.num.addsub_10': (ctx) => orderOps(ctx, ['three']),
    'g2.num.brackets': (ctx) => orderOps(ctx, ['brackets']),
    'g2.num.add_properties': (ctx) => orderOps(ctx, ['easy']),
    'g2.num.mul_properties': (ctx) => orderOps(ctx, ['easymul']),
    'g2.num.order_ops': (ctx) => orderOps(ctx, ['mixed', 'brackets']),
    'g3.num.order_ops': (ctx) => orderOps(ctx, ['mixed']),
    'g3.num.mul_sum': (ctx) => {
      const rng = ctx.rng, t = 10 * (1 + rng.int(9)), u = 1 + rng.int(9), k = 2 + rng.int(8);
      if ((t + u) * k > 1000) return null;
      const fig = t === 10 && k <= 6 && u <= 7 ? dotArray(k, 10 + u, { splitCol: 10 }) : null;
      return numberItem(ctx, { answer: (t + u) * k, question: 'Пресметни. Умножи всяко събираемо.', display: `(${t} + ${u}) · ${k} = _`, figure: fig, key: `ops:dist:${t}:${u}:${k}`,
        explain: `${t} · ${k} + ${u} · ${k} = ${t * k} + ${u * k} = ${(t + u) * k}`, hint: { a: t + u, op: '*', b: k, tokens: ['(', t, '+', u, ')', '*', k], wrongOp: t * k + u } });
    },
    'g3.num.div_sum': (ctx) => {
      const rng = ctx.rng, k = 2 + rng.int(8), a = k * 10 * (1 + rng.int(9)), b = k * (1 + rng.int(9));
      if (a + b > 1000) return null;
      return numberItem(ctx, { answer: (a + b) / k, question: 'Пресметни. Раздели всяко събираемо.', display: `(${a} + ${b}) : ${k} = _`, key: `ops:ddist:${a}:${b}:${k}`,
        explain: `${a} : ${k} + ${b} : ${k} = ${a / k} + ${b / k} = ${(a + b) / k}` });
    },
  },
};

// --- Ловец на грешки ----------------------------------------------------------------------------------------
/** Worked calculations, 0 or 1 of them wrong; the child taps the wrong one (or "no mistake"). */
export function hunt(ctx, makeLine, n = 4) {
  const rng = ctx.rng, lines = [];
  for (let t = 0; t < 30 && lines.length < n; t++) {
    const l = makeLine();
    if (l && !lines.some((x) => x.text === l.text)) lines.push(l);
  }
  if (lines.length < n) return null;
  const bad = rng.chance(0.75) ? rng.int(n) : -1;
  const tokens = lines.map((l, i) => (i === bad ? l.wrong : l.text));
  if (bad >= 0 && !tokens[bad]) return null;
  return { kind: 'tapword', layout: 'list', single: true, allowNone: true, question: 'Има ли грешна сметка? Докосни я.', tokens, wrong: bad >= 0 ? [bad] : [],
    fixes: bad >= 0 ? { [bad]: lines[bad].text } : {}, key: `hunt:${tokens.join('|')}`, explain: bad >= 0 ? `Вярно е: ${lines[bad].text}.` : 'Всички сметки са верни.' };
}

export function calcLine(ctx) {
  return () => {
    const e = operands({ ...ctx.skill, facts: false }, ctx.rng, ctx), v = calc(e);
    const h = Object.keys(hintsFor(ctx.skill, { a: e[0], op: e[1], b: e[2], ans: v }, ctx.content.mistakes)).map(Number);
    const w = h.length ? ctx.rng.pick(h) : v + ctx.rng.pick([1, -1, 10]);
    if (w < 0) return null;
    return { text: `${fmt(e)} = ${num(v)}`, wrong: `${fmt(e)} = ${num(w)}` };
  };
}

function checkLine(ctx, op) {
  return () => {
    const e = operands(ctx.skill, ctx.rng, ctx, [op]), v = calc(e), w = v + ctx.rng.pick([1, -1, 2]);
    if (w < 0) return null;
    const back = op === '-' ? `${num(v)} + ${num(e[2])} = ${num(e[0])}` : `${num(v)} · ${num(e[2])} = ${num(e[0])}`;
    const backW = op === '-' ? `${num(w)} + ${num(e[2])} = ${num(e[0])}` : `${num(w)} · ${num(e[2])} = ${num(e[0])}`;
    return { text: `${fmt(e)} = ${num(v)}, защото ${back}`, wrong: `${fmt(e)} = ${num(w)}, защото ${backW}` };
  };
}

function exprLine(ctx, kinds) {
  return () => {
    const e = makeExpr(ctx, kinds);
    if (!e) return null;
    const w = evaluate(e.tok, Infinity, true);
    return { text: `${fmt(e.tok)} = ${num(e.v)}`, wrong: w != null && w !== e.v && w >= 0 ? `${fmt(e.tok)} = ${num(w)}` : `${fmt(e.tok)} = ${num(e.v + 10)}` };
  };
}

function hiddenLine(ctx, op) {
  return () => {
    const e = operands(ctx.skill, ctx.rng, ctx, [op]), [a, , b] = e, c = calc(e);
    const wrongX = op === '-' ? c - b : op === '/' ? c / b : op === '+' ? c + b : c * b;
    if (wrongX < 0 || !Number.isInteger(wrongX)) return null;
    return { text: `x ${SYM[op]} ${num(b)} = ${num(c)}, x = ${num(a)}`, wrong: `x ${SYM[op]} ${num(b)} = ${num(c)}, x = ${num(wrongX)}` };
  };
}

function perimeterLine(ctx) {
  return () => {
    const rng = ctx.rng, a = 3 + rng.int(20), b = 2 + rng.int(15);
    if (a === b) return null;
    return rng.chance(0.5)
      ? { text: `правоъгълник ${a} см и ${b} см: P = ${2 * (a + b)} см`, wrong: `правоъгълник ${a} см и ${b} см: P = ${a + b} см` }
      : { text: `квадрат със страна ${a} см: P = ${4 * a} см`, wrong: `квадрат със страна ${a} см: P = ${2 * a} см` };
  };
}

export const bughunt = {
  id: 'bughunt', title: 'Ловец на грешки', icon: 'bug_report',
  modes: {
    ...forSkills(ADDSUB, (ctx) => hunt(ctx, calcLine(ctx))),
    ...forSkills(['g2.num.mul_table', 'g3.num.mul_1digit', 'g3.num.div_1digit'], (ctx) => hunt(ctx, calcLine(ctx))),
    'g1.num.subtraction_parts': (ctx) => hunt(ctx, checkLine(ctx, '-'), 3),
    'g2.num.div_check': (ctx) => hunt(ctx, checkLine(ctx, '/'), 3),
    'g2.num.brackets': (ctx) => hunt(ctx, exprLine(ctx, ['brackets']), 3),
    'g2.num.order_ops': (ctx) => hunt(ctx, exprLine(ctx, ['mixed']), 3),
    'g3.num.order_ops': (ctx) => hunt(ctx, exprLine(ctx, ['mixed']), 3),
    'g2.num.unknown_addend': (ctx) => hunt(ctx, () => { const e = operands(ctx.skill, ctx.rng, ctx, ['+']); const [a, , b] = e, c = a + b; return { text: `x + ${b} = ${c}, x = ${a}`, wrong: `x + ${b} = ${c}, x = ${c + b}` }; }, 3),
    'g2.num.unknown_factor': (ctx) => hunt(ctx, () => { const [a, , b] = operands(ctx.skill, ctx.rng, ctx, ['*']); return a * b > 100 ? null : { text: `x · ${b} = ${a * b}, x = ${a}`, wrong: `x · ${b} = ${a * b}, x = ${a * b + b}` }; }, 3),
    'g3.num.unknown_minuend': (ctx) => hunt(ctx, hiddenLine(ctx, '-'), 3),
    'g3.num.unknown_dividend': (ctx) => hunt(ctx, hiddenLine(ctx, '/'), 3),
    ...forSkills(['g2.meas.perimeter', 'g2.meas.perimeter_ways'], (ctx) => hunt(ctx, perimeterLine(ctx), 3)),
  },
};

// --- Колонка ------------------------------------------------------------------------------------------------
/** Interactive written column board: filled right-to-left (ones → tens → hundreds), with optional carry boxes. */
export function columnBoard(a, op, b) {
  const ans = calc([a, op, b]);
  const da = String(a).split('').map(Number), db = String(b).split('').map(Number), dr = String(ans).split('').map(Number);
  const nCols = Math.max(da.length, db.length, dr.length);
  const showCarry = (op === '+' && crosses(a, '+', b)) || op === '*';
  const carries = {};
  if (op === '+' && showCarry) {
    let c = 0;
    for (let p = 0; p < nCols - 1; p++) {
      c = Math.floor(((da[da.length - 1 - p] || 0) + (db[db.length - 1 - p] || 0) + c) / 10);
      carries[nCols - 1 - p] = c;
    }
  } else if (op === '*') {
    let c = 0;
    for (let p = 0; p < da.length - 1; p++) {
      c = Math.floor((da[da.length - 1 - p] * b + c) / 10);
      carries[nCols - 1 - p] = c;
    }
  }
  const yOff = showCarry ? 0.72 : 0;
  const cells = [], carryIdx = {}, resIdx = {};
  if (showCarry) {
    for (const [colStr, cv] of Object.entries(carries)) {
      const col = Number(colStr);
      carryIdx[col] = cells.length;
      cells.push({ x: col + 0.18, y: 0.04, w: 0.64, h: 0.58, answer: cv, optional: true, small: true });
    }
  }
  for (let i = 0; i < da.length; i++) {
    const col = nCols - da.length + 1 + i;
    cells.push({ x: col + 0.05, y: yOff, w: 0.9, h: 0.9, answer: da[i], given: true, flat: true });
  }
  for (let i = 0; i < db.length; i++) {
    const col = nCols - db.length + 1 + i;
    cells.push({ x: col + 0.05, y: yOff + 0.92, w: 0.9, h: 0.9, answer: db[i], given: true, flat: true });
  }
  for (let i = 0; i < dr.length; i++) {
    const col = nCols - dr.length + 1 + i;
    resIdx[col] = cells.length;
    cells.push({ x: col + 0.05, y: yOff + 2.1, w: 0.9, h: 0.95, answer: dr[i] });
  }
  const colsRTL = [];
  for (let i = dr.length - 1; i >= 0; i--) colsRTL.push(nCols - dr.length + 1 + i);
  const nextOf = {}, prevOf = {};
  for (let k = 0; k < colsRTL.length - 1; k++) {
    nextOf[resIdx[colsRTL[k]]] = resIdx[colsRTL[k + 1]];
    prevOf[resIdx[colsRTL[k + 1]]] = resIdx[colsRTL[k]];
  }
  for (const [colStr, ci] of Object.entries(carryIdx)) {
    const col = Number(colStr);
    if (resIdx[col] != null) nextOf[ci] = resIdx[col];
  }
  const lineY = (yOff + 1.94).toFixed(2);
  return {
    w: nCols + 1.1, h: Number((yOff + 3.15).toFixed(2)), cells,
    start: resIdx[colsRTL[0]], nextOf, prevOf, answerText: num(ans),
    lines: `<line x1="0.2" y1="${lineY}" x2="${(nCols + 0.98).toFixed(2)}" y2="${lineY}" class="thick"/>`,
    marks: [{ x: 0.52, y: Number((yOff + 1.38).toFixed(2)), text: SYM[op] }],
  };
}

export const columnGame = {
  id: 'column', title: 'Колонка', icon: 'calculate',
  modes: forSkills(['g2.num.addsub_100', 'g2.num.addsub_100_cross', 'g3.num.addsub_1000', 'g3.num.addsub_1000_cross', 'g3.num.mul_1digit'], (ctx) => {
    let e;
    for (let t = 0; t < 40; t++) {
      e = operands(ctx.skill, ctx.rng, ctx);
      if (e[0] >= 10 && e[2] >= (e[1] === '*' ? 2 : 10) && calc(e) >= 10) break;
    }
    const [a, op, b] = e, ans = calc(e);
    const board = columnBoard(a, op, b);
    return { kind: 'cells', question: 'Пресметни в колонка отдясно наляво.', board, answer: num(ans), key: `col:${factKey(e)}`,
      explain: op === '*' ? `Умножаваме отдясно наляво: единиците, после десетиците${a >= 100 ? ', после стотиците' : ''}. ${fmt(e)} = ${num(ans)}.`
        : `Пишем единици под единици, десетици под десетици и смятаме отдясно наляво: ${fmt(e)} = ${num(ans)}.` };
  }),
};

// --- Вярно или не ---------------------------------------------------------------------------------------------
export const tf = (ctx, statement, ok, extra = {}) => ({ ...trueFalse(ctx.rng, statement, ok, extra), key: `tf:${ctx.skill.id}:${statement}`, explain: extra.explain });
export const pickTF = (ctx, list) => { const [s, ok, why, fig] = ctx.rng.pick(list); return tf(ctx, s, ok, { explain: why, figure: fig }); };

export function tfCalc(ctx) {
  const e = operands({ ...ctx.skill, facts: false }, ctx.rng, ctx), v = calc(e), ok = ctx.rng.chance(0.5);
  const shown = ok ? v : v + ctx.rng.pick([1, -1, 10, 2]);
  if (shown < 0) return null;
  return tf(ctx, `${fmt(e)} = ${num(shown)}`, ok, { explain: `${fmt(e)} = ${num(v)}` });
}

/** "След 399 идва 400.", "Преди 400 е 399.", "457 е между 400 и 500.": the numbers around a round ten or hundred. */
function tfNeighbours(ctx) {
  const max = P(ctx).max, rng = ctx.rng, s = max >= 1000 ? 100 : 10;
  const r = s * (2 + rng.int(max / s - 2)), ok = rng.chance(0.5);
  const kind = rng.int(3);
  if (kind === 0) {
    const shown = ok ? r : rng.pick([r - s, r + 1]);
    return tf(ctx, `След ${num(r - 1)} идва ${num(shown)}.`, ok, { explain: `${num(r - 1)} + 1 = ${num(r)}` });
  }
  if (kind === 1) {
    const shown = ok ? r - 1 : rng.pick([r - 10, r + 1]);
    return tf(ctx, `Преди ${num(r)} е ${num(shown)}.`, ok, { explain: `${num(r)} − 1 = ${num(r - 1)}` });
  }
  const n = r + 1 + rng.int(s - 1), lo = ok ? r : r - s;
  return tf(ctx, `${num(n)} е между ${num(lo)} и ${num(lo + s)}.`, ok, { explain: `${num(r)} < ${num(n)} < ${num(r + s)}` });
}

/** "457 < 475": two numbers with the same digits in another order, where children slip. */
function tfCompareDigits(ctx) {
  const rng = ctx.rng, three = P(ctx).max >= 1000;
  const d = rng.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3);
  if (!three) d[2] = 0;
  const [x, y, z] = d;
  const a = three ? 100 * x + 10 * y + z : 10 * x + y;
  const b = three ? (rng.chance(0.5) ? 100 * x + 10 * z + y : 100 * y + 10 * x + z) : 10 * y + x;
  const rel = rng.pick(['<', '>']), ok = rel === '<' ? a < b : a > b;
  return tf(ctx, `${num(a)} ${rel} ${num(b)}`, ok, { explain: `${num(a)} ${a < b ? '<' : '>'} ${num(b)}` });
}

function tfUnits(ctx) {
  const q = quantity(ctx);
  if (!q) return null;
  const [l, lv, r, rv, why] = q;
  const rel = ctx.rng.pick(['=', '>', '<']);
  const ok = rel === '=' ? lv === rv : rel === '>' ? lv > rv : lv < rv;
  return tf(ctx, `${l} ${rel} ${r}`, ok, { explain: why });
}

function tfConversion(ctx) {
  const conv = conversionsOf(ctx);
  if (!conv.length) return tfUnits(ctx);
  const c = ctx.rng.pick(conv), ok = ctx.rng.chance(0.5);
  const f = ok ? c.factor : ctx.rng.pick([10, 100, 1000, 60, 24, 12, 7].filter((x) => x !== c.factor));
  return tf(ctx, `${withUnit(1, c.big)} = ${withUnit(f, c.small)}`, ok, { explain: `${withUnit(1, c.big)} = ${withUnit(c.factor, c.small)}` });
}

export const truefalse = {
  id: 'truefalse', title: 'Вярно или не', icon: 'rule',
  modes: {
    'g1.geo.shapes': (ctx) => pickTF(ctx, [
      ['Това е квадрат.', true, 'Да, това е квадрат.', shape('square', ctx.rng)],
      ['Това е кръг.', false, 'Това е триъгълник.', shape('triangle', ctx.rng)],
      ['Това е триъгълник.', true, 'Да, това е триъгълник.', shape('triangle', ctx.rng)],
      ['Това е квадрат.', false, 'Това е кръг.', shape('circle', ctx.rng)],
      ['Това е кръг.', true, 'Да, това е кръг.', shape('circle', ctx.rng)],
      ['Това е триъгълник.', false, 'Това е квадрат.', shape('square', ctx.rng)],
    ]),
    'g1.geo.segment': (ctx) => pickTF(ctx, [
      ['Отсечката има начало и край.', true, 'Отсечката е между две точки.'],
      ['Отсечката е крива черта.', false, 'Отсечката е права черта между две точки.'],
    ]),
    'g1.geo.rect_elements': (ctx) => pickTF(ctx, [
      ['Правоъгълникът има 4 върха.', true, 'Правоъгълникът има 4 страни и 4 върха.'],
      ['Триъгълникът има 4 върха.', false, 'Триъгълникът има 3 върха.'],
      ['Квадратът има 4 страни.', true, 'Квадратът има 4 равни страни.'],
      ['Правоъгълникът има 3 страни.', false, 'Правоъгълникът има 4 страни.'],
    ]),
    'g1.geo.draw_grid': (ctx) => pickTF(ctx, [
      ['Квадратът има 4 равни страни.', true, 'Квадратът има 4 равни страни.'],
      ['Правоъгълникът може да има 4 равни страни.', true, 'Тогава той е квадрат.'],
      ['Кръг се чертае в квадратната мрежа с линия.', false, 'С линия чертаем прави страни; кръгът е кръгъл.'],
    ]),
    'g2.geo.triangle_sides': (ctx) => pickTF(ctx, [
      ['Равностранният триъгълник има 3 равни страни.', true, 'Равно-стран: всички страни са равни.'],
      ['Разностранният триъгълник има 2 равни страни.', false, 'Разностранният има 3 различни страни.'],
      ['Равнобедреният триъгълник има 2 равни страни.', true, 'Двете равни страни са бедрата.'],
    ]),
    'g2.geo.draw_grid': (ctx) => pickTF(ctx, [
      ['Правоъгълник 3 на 5 квадратчета има страни 3 и 5 квадратчета.', true, 'Двете различни страни са 3 и 5.'],
      ['Квадрат със страна 4 квадратчета е широк 5 квадратчета.', false, 'Всички страни са 4 квадратчета.'],
    ]),
    'g3.geo.lines': (ctx) => pickTF(ctx, [
      ['Лъчът има начало, но няма край.', true, 'Лъчът започва от точка и продължава безкрай.'],
      ['Правата линия има начало и край.', false, 'Правата линия няма нито начало, нито край.'],
      ['Отсечката има начало и край.', true, 'Отсечката е между две точки.'],
    ]),
    'g3.geo.angle': (ctx) => pickTF(ctx, [
      ['Острият ъгъл е по-малък от правия.', true, 'Остър < прав < тъп.'],
      ['Тъпият ъгъл е по-малък от правия.', false, 'Тъпият ъгъл е по-голям от правия.'],
      ['Ъгълът има един връх и две рамене.', true, 'Рамената са лъчите, върхът е общото им начало.'],
    ]),
    'g3.geo.naming': (ctx) => pickTF(ctx, [
      ['Отсечката AB и отсечката BA са една и съща отсечка.', true, 'Буквите са краищата ѝ; редът не е важен.'],
      ['Триъгълник ABC има 4 върха.', false, 'Върховете са A, B и C.'],
      ['Геометричните фигури назоваваме с главни букви.', true, 'Например отсечка AB, триъгълник ABC.'],
    ]),
    'g3.geo.triangle_angles': (ctx) => pickTF(ctx, [
      ['Правоъгълният триъгълник има един прав ъгъл.', true, 'Само един от ъглите му е прав.'],
      ['Остроъгълният триъгълник има един тъп ъгъл.', false, 'Остроъгълният има три остри ъгъла.'],
      ['Тъпоъгълният триъгълник има един тъп ъгъл.', true, 'Другите два ъгъла са остри.'],
    ]),
    'g3.geo.square_rect': (ctx) => pickTF(ctx, [
      ['Квадратът е правоъгълник.', true, 'Квадратът е правоъгълник с равни страни.'],
      ['Всеки правоъгълник е квадрат.', false, 'Само правоъгълникът с равни страни е квадрат.'],
      ['Квадратът има 4 прави ъгъла.', true, 'Като всеки правоъгълник.'],
    ]),
    'g3.geo.draw_triangle': (ctx) => pickTF(ctx, [
      ['Триъгълник се чертае, като свържем три точки, които не са на една права.', true, 'Свързваме трите върха с отсечки.'],
      ['Три точки на една права линия дават триъгълник.', false, 'Тогава получаваме само отсечка.'],
    ]),
    'g1.meas.measure_segment': (ctx) => {
      const len = 2 + ctx.rng.int(10), shown = ctx.rng.chance(0.5) ? len : len + ctx.rng.pick([1, -1, 2]);
      return tf(ctx, `Отсечката е дълга ${shown} см.`, shown === len, { figure: rulerFig(len), explain: `Започва от 0 и стига до ${len}: ${len} см.` });
    },
    'g1.meas.measure_sides': (ctx) => pickTF(ctx, [
      ['Страните на квадрата са равни.', true, 'Като ги измериш, ще видиш една и съща дължина.'],
      ['Мерим страните с линия, като започваме от 0.', true, 'Нулата на линията е в началото на страната.'],
      ['Мерим страните с линия, като започваме от 1.', false, 'Започваме от 0.'],
    ]),
    ...forSkills(['g1.num.split_10', 'g1.num.addends', 'g1.num.subtraction_parts', 'g2.num.unknown_addend', 'g2.num.unknown_factor', 'g2.num.div_check',
      'g3.num.unknown_minuend', 'g3.num.unknown_dividend', 'g2.num.mul_meaning'], tfCalc),
    ...forSkills(['g2.num.to_100', 'g3.num.to_1000'], tfNeighbours),
    ...forSkills(['g2.num.compare_100', 'g3.num.compare_1000'], tfCompareDigits),
    'g1.num.compare_expr': tfCalc,
    'g2.num.compare_expr': tfCalc,
    'g1.num.one_two_digit': (ctx) => {
      const n = ctx.rng.int(21), say = ctx.rng.chance(0.5) ? 'едноцифрено' : 'двуцифрено';
      return tf(ctx, `${n} е ${say} число.`, (n < 10) === (say === 'едноцифрено'), { explain: `${n} се пише с ${n < 10 ? 'една цифра' : 'две цифри'}.` });
    },
    ...forSkills(PLACE, (ctx) => {
      const max = P(ctx).max, n = max >= 1000 ? 101 + ctx.rng.int(899) : 11 + ctx.rng.int(Math.min(max, 100) - 11);
      const T = Math.floor((n % 100) / 10), ok = ctx.rng.chance(0.5), say = ok ? T : n % 10;
      if (!ok && say === T) return null;
      return tf(ctx, `В числото ${num(n)} има ${say} десетици.`, ok, { explain: `${num(n)}: ${T} десетици и ${n % 10} единици${n >= 100 ? `, ${Math.floor(n / 100)} стотици` : ''}.` });
    }),
    'g2.num.add_properties': (ctx) => pickTF(ctx, [
      ['24 + 37 = 37 + 24', true, 'Разместително свойство: местата на събираемите не променят сбора.'],
      ['(15 + 5) + 8 = 15 + (5 + 8)', true, 'Съдружително свойство.'],
      ['30 − 10 = 10 − 30', false, 'При изваждането не можем да разместваме числата.'],
    ]),
    'g2.num.mul_properties': (ctx) => pickTF(ctx, [
      ['3 · 7 = 7 · 3', true, 'Разместително свойство на умножението.'],
      ['(2 · 5) · 4 = 2 · (5 · 4)', true, 'Съдружително свойство.'],
      ['8 : 2 = 2 : 8', false, 'При делението не можем да разместваме числата.'],
    ]),
    'g2.num.zero': (ctx) => pickTF(ctx, [
      [`0 · ${2 + ctx.rng.int(8)} = 0`, true, 'Всяко число по 0 дава 0.'],
      [`${2 + ctx.rng.int(8)} · 0 = ${2 + ctx.rng.int(8)}`, false, 'Всяко число по 0 дава 0.'],
      [`0 : ${2 + ctx.rng.int(8)} = 0`, true, '0, разделено на число, дава 0.'],
    ]),
    'g2.num.even_odd': (ctx) => {
      const n = 1 + ctx.rng.int(99), say = ctx.rng.chance(0.5) ? 'четно' : 'нечетно';
      return tf(ctx, `${n} е ${say} число.`, (n % 2 === 0) === (say === 'четно'), { explain: `${n} ${n % 2 ? 'не се дели' : 'се дели'} на 2 — то е ${n % 2 ? 'нечетно' : 'четно'}.` });
    },
    'g2.num.mul_parts': (ctx) => {
      const a = 2 + ctx.rng.int(8), b = 2 + ctx.rng.int(8), k = ctx.rng.int(3);
      return [
        tf(ctx, `В ${a} · ${b} = ${a * b} числото ${a * b} е произведение.`, true, { explain: 'Резултатът от умножението е произведение.' }),
        tf(ctx, `В ${a * b} : ${a} = ${b} числото ${a} е частно.`, false, { explain: `${a} е делител, ${b} е частно.` }),
        tf(ctx, `В ${a * b} : ${a} = ${b} числото ${a * b} е делимо.`, true, { explain: 'Числото, което делим, е делимо.' }),
      ][k];
    },
    'g3.num.mul_sum': (ctx) => pickTF(ctx, [
      ['(20 + 3) · 4 = 20 · 4 + 3 · 4', true, 'Разпределително свойство: умножаваме всяко събираемо.'],
      ['(20 + 3) · 4 = 20 · 4 + 3', false, 'Трябва да умножим и 3 по 4.'],
    ]),
    'g3.num.div_sum': (ctx) => pickTF(ctx, [
      ['(60 + 9) : 3 = 60 : 3 + 9 : 3', true, 'Делим всяко събираемо.'],
      ['(80 + 4) : 4 = 80 : 4 + 4', false, 'Трябва да разделим и 4 на 4.'],
    ]),
    'g3.num.fractions': (ctx) => {
      const d = ctx.rng.pick(P(ctx).parts), n = d * (2 + ctx.rng.int(8)), ok = ctx.rng.chance(0.5), shown = ok ? n / d : n / d + ctx.rng.pick([1, 2, d]);
      return tf(ctx, `1/${d} от ${n} е ${shown}.`, ok, { explain: `${n} : ${d} = ${n / d}`, figure: d <= 4 ? fraction(d, 1) : null });
    },
    ...forSkills(UNIT_SKILLS, (ctx) => (ctx.rng.chance(0.5) ? tfConversion(ctx) : tfUnits(ctx))),
    'g1.meas.hour': (ctx) => pickTF(ctx, [
      ['Когато е точно 3 часа, голямата стрелка сочи 12.', true, 'В кръгъл час голямата стрелка е на 12.'],
      ['Когато е точно 5 часа, малката стрелка сочи 12.', false, 'Малката стрелка сочи 5.'],
      ['Денят и нощта заедно имат повече от 10 часа.', true, 'Денят и нощта заедно имат 24 часа.'],
    ]),
    'g2.meas.clock': (ctx) => pickTF(ctx, [
      ['Когато голямата стрелка е на 6, минали са 30 минути.', true, 'Всяко число е 5 минути: 6 · 5 = 30.'],
      ['Когато голямата стрелка е на 3, минали са 3 минути.', false, '3 · 5 = 15 минути.'],
      ['1 час = 60 минути', true, 'Голямата стрелка обикаля веднъж за 60 минути.'],
    ]),
    ...forSkills(['g1.model.info', 'g2.model.info', 'g3.model.info'], (ctx) => {
      const rng = ctx.rng, names = rng.sample(ctx.content.names, 2).map((x) => x.name), a = 1 + rng.int(9), b = 1 + rng.int(9);
      if (a === b) return null;
      const fig = `<table><tr><th>${names[0]}</th><td style="text-align:left">${'●'.repeat(a)}</td></tr><tr><th>${names[1]}</th><td style="text-align:left">${'●'.repeat(b)}</td></tr></table>`;
      const i = rng.int(2), mine = i ? b : a, other = i ? a : b;
      return tf(ctx, `${names[i]} има повече.`, mine > other, { figure: fig, explain: `${names[0]}: ${a}, ${names[1]}: ${b}.` });
    }),
    'g2.meas.perimeter': (ctx) => pickTF(ctx, [
      ['Обиколката на квадрат със страна 5 см е 20 см.', true, '5 + 5 + 5 + 5 = 20'],
      ['Обиколката на правоъгълник 6 см и 2 см е 8 см.', false, '6 + 2 + 6 + 2 = 16'],
    ]),
    'g2.meas.missing_side': (ctx) => pickTF(ctx, [
      ['Ако обиколката е 12 см, а две страни са 3 см и 4 см, третата е 5 см.', true, '12 − 3 − 4 = 5'],
      ['Ако обиколката е 15 см, а две страни са 5 см и 5 см, третата е 10 см.', false, '15 − 5 − 5 = 5'],
    ]),
    'g2.meas.perimeter_ways': (ctx) => pickTF(ctx, [
      ['Обиколката на квадрат със страна 7 см е 4 · 7 см.', true, 'Четирите страни са равни: 4 · 7 = 28.'],
      ['Обиколката на правоъгълник 5 см и 3 см е 2 · (5 + 3) см.', true, '(5 + 3) · 2 = 16'],
      ['Обиколката на равностранен триъгълник със страна 4 см е 2 · 4 см.', false, '3 · 4 = 12'],
    ]),
    'g2.geo.grid_lengths': (ctx) => pickTF(ctx, [
      ['Ако едно квадратче е 1 см, отсечка от 6 квадратчета е 6 см.', true, 'Броим квадратчетата: 6.'],
      ['Ако едно квадратче е 2 см, отсечка от 3 квадратчета е 3 см.', false, '3 · 2 = 6 см.'],
    ]),
  },
};

function rulerFig(len) {
  return `<svg viewBox="0 0 ${len * 10 + 30} 30" font-size="5" aria-hidden="true"><rect x="3" y="14" width="${len * 10 + 24}" height="12" rx="1.5" class="muted-fill" stroke="currentColor" stroke-width="0.4"/>${
    Array.from({ length: len + 3 }, (_, i) => `<line x1="${6 + i * 10}" y1="14" x2="${6 + i * 10}" y2="19" stroke="currentColor" stroke-width="0.4"/><text x="${6 + i * 10}" y="23" font-size="4" text-anchor="middle">${i}</text>`).join('')
  }<line x1="6" y1="9" x2="${6 + len * 10}" y2="9" stroke="currentColor" stroke-width="1.2" class="accent-stroke"/></svg>`;
}

export { dots, trianglePts };
