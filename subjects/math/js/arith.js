/*! TeachMe — Математика · numbers for a skill: samplers, facts, expressions, mistake hints · PolyForm Noncommercial 1.0.0 */
// Every range comes from the skill's `params` in the curriculum (see the top of curriculum/grade-1.yaml); nothing here
// knows a grade. Pure functions, so the Node tests can draw 10,000 samples per skill.
import { pickFact } from '../../../shared/js/core/progress.js';

export const SYM = { '+': '+', '-': '−', '*': '·', '/': ':' };
export const OPS = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b };

/** Bulgarian number format: a space between thousands only from 5 digits up (10 000), none below. */
export const num = (n) => (n < 0 ? '−' : '') + (Math.abs(n) >= 10000 ? String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : String(Math.abs(n)));

/** "7 + 5", "(12 − 4) · 3" from tokens. */
export function fmt(tokens) {
  return tokens.map((t) => SYM[t] || (typeof t === 'number' ? num(t) : String(t))).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');
}

const params = (skill) => skill.params || {};
/** The smallest "biggest number" that still belongs to the range (5 → 1, 10 → 6, 20 → 11, 100 → 21, 1000 → 101). */
export const lowOf = (max) => ({ 5: 1, 10: 6, 20: 11, 100: 21, 1000: 101 }[max] ?? 1);

/** Does a ± b carry or borrow in any column? (с преминаване) */
export function crosses(a, op, b) {
  if (op === '+') {
    for (; a || b; a = Math.floor(a / 10), b = Math.floor(b / 10)) if ((a % 10) + (b % 10) >= 10) return true;
    return false;
  }
  for (; b; a = Math.floor(a / 10), b = Math.floor(b / 10)) if (a % 10 < b % 10) return true;
  return false;
}

/** Is a ± b right for this skill? (range, round tens, with or without crossing) */
export function fitsAddSub(p, a, op, b) {
  const r = OPS[op](a, b);
  const big = op === '+' ? r : a;
  if (a < 0 || b < 0 || r < 0 || big > p.max || !Number.isInteger(r)) return false;
  if (p.tens) return a % 10 === 0 && b % 10 === 0 && a > 0 && b > 0 && big >= 20;
  if (big < lowOf(p.max)) return false;
  if (p.cross === true && !crosses(a, op, b)) return false;
  if (p.cross === false && crosses(a, op, b)) return false;
  if (p.cross === true && p.max === 20 && (op === '+' ? Math.max(a, b) > 10 : b > 10)) return false;   // 8 + 5, 13 − 5
  return b > 0;
}

/** Is a ·/: b right for this skill? */
export function fitsMulDiv(p, a, op, b) {
  const [f0, f1] = p.factors || [2, 10];
  if (op === '*') {
    const r = a * b;
    if (r > p.max) return false;
    if (p.digits) return b >= f0 && b <= f1 && String(a).length >= p.digits[0] && String(a).length <= p.digits[p.digits.length - 1];
    return a >= f0 && a <= f1 && b >= f0 && b <= f1;
  }
  if (b === 0 || a % b) return false;
  const q = a / b;
  if (a > p.max) return false;
  if (p.digits) return b >= Math.max(f0, 2) && b <= f1 && String(a).length >= p.digits[0] && String(a).length <= p.digits[p.digits.length - 1];
  return b >= Math.max(f0, 1) && b <= f1 && q >= f0 && q <= f1;
}

export const fits = (p, a, op, b) => (op === '+' || op === '-' ? fitsAddSub(p, a, op, b) : fitsMulDiv(p, a, op, b));

/** All facts of a fact skill ("7+5", "12-5", "6*8", "48/6"), as [a, op, b]. Cached per skill. */
const FACTS = new Map();
export function factsOf(skill) {
  if (FACTS.has(skill.id)) return FACTS.get(skill.id);
  const p = params(skill), out = [];
  for (const op of p.ops || ['+', '-']) {
    if (op === '+' || op === '-') {
      for (let a = 0; a <= p.max; a++) for (let b = 0; b <= p.max; b++) if (fitsAddSub(p, a, op, b)) out.push([a, op, b]);
    } else {
      const [f0, f1] = p.factors;
      for (let x = f0; x <= f1; x++) for (let y = f0; y <= f1; y++) {
        if (op === '*' && fitsMulDiv(p, x, '*', y)) out.push([x, '*', y]);
        if (op === '/' && fitsMulDiv(p, x * y, '/', y)) out.push([x * y, '/', y]);
      }
    }
  }
  FACTS.set(skill.id, out);
  return out;
}
export const factKey = ([a, op, b]) => `${a}${op}${b}`;
export const parseFact = (k) => { const m = /^(\d+)([-+*/])(\d+)$/.exec(k); return [Number(m[1]), m[2], Number(m[3])]; };

/** The fact family of a × or + fact: 7·8, 8·7, 56:7, 56:8 (or 7+5, 5+7, 12−5, 12−7). */
export function family([a, op, b]) {
  if (op === '*' || op === '/') {
    const [x, y] = op === '*' ? [a, b] : [a / b, b];
    const p = x * y;
    return [[x, '*', y], [y, '*', x], ...(x ? [[p, '/', x]] : []), ...(y ? [[p, '/', y]] : [])];
  }
  const [x, y] = op === '+' ? [a, b] : [a - b, b];
  return [[x, '+', y], [y, '+', x], [x + y, '-', x], [x + y, '-', y]];
}

/**
 * Operands for one calculation of the skill: [a, op, b]. Fact skills pick by the child's fact boxes (weak and due
 * facts first); other skills draw at random and keep what fits. `ops` may narrow the operations.
 */
export function operands(skill, rng, ctx = {}, ops = null) {
  const p = params(skill);
  const want = ops ? (p.ops || ['+', '-']).filter((o) => ops.includes(o)) : (p.ops || ['+', '-']);
  if (skill.facts) {
    const all = factsOf(skill).filter((f) => want.includes(f[1]));
    return parseFact(pickFact(rng, all.map(factKey), ctx.facts, ctx.now));
  }
  const op = rng.pick(want.length ? want : ['+']);
  for (let t = 0; t < 600; t++) {
    let a, b;
    if (op === '+' || op === '-') {
      if (p.tens) { a = 10 * (1 + rng.int(9)); b = 10 * (1 + rng.int(9)); }
      else {
        const big = lowOf(p.max) + rng.int(p.max - lowOf(p.max) + 1);
        const small = 1 + rng.int(Math.max(1, big - 1));
        [a, b] = op === '+' ? [big - small, small] : [big, small];
      }
    } else {
      const [f0, f1] = p.factors || [2, 10];
      const m = f0 + rng.int(f1 - f0 + 1);
      if (p.digits) {
        const d = rng.pick(p.digits), x = 10 ** (d - 1) + rng.int(9 * 10 ** (d - 1));
        [a, b] = op === '*' ? [x, m] : [x - (x % Math.max(m, 2)), Math.max(m, 2)];
      } else {
        const y = f0 + rng.int(f1 - f0 + 1);
        [a, b] = op === '*' ? [m, y] : [m * y, y];
      }
    }
    if (fits(p, a, op, b)) return [a, op, b];
  }
  throw new Error(`no operands for ${skill.id}`);
}

export const calc = ([a, op, b]) => OPS[op](a, b);

/**
 * Evaluate tokens with the usual order of operations. Returns null when a step is not a whole number in 0..max.
 * leftToRight: ignore the order of operations (the typical mistake), brackets still first.
 */
export function evaluate(tok, max = Infinity, leftToRight = false) {
  let i = 0, bad = false;
  const chk = (v) => { if (!Number.isInteger(v) || v < 0 || v > max) bad = true; return v; };
  const primary = () => { const t = tok[i++]; if (t === '(') { const v = expr(); i++; return v; } return t; };
  function term() {
    let v = primary();
    while (tok[i] === '*' || tok[i] === '/' || (leftToRight && (tok[i] === '+' || tok[i] === '-'))) {
      const op = tok[i++], w = primary();
      if (op === '/' && w === 0) { bad = true; return 0; }
      v = chk(OPS[op](v, w));
    }
    return v;
  }
  function expr() {
    let v = term();
    while (tok[i] === '+' || tok[i] === '-') { const op = tok[i++]; v = chk(OPS[op](v, term())); }
    return v;
  }
  const v = expr();
  return bad ? null : v;
}

const rev = (n) => Number(String(n).split('').reverse().join(''));
/** Column-wise result without carrying (+) or with the smaller digit taken from the bigger one (−). */
function noCarry(a, op, b) {
  let r = 0, k = 1;
  for (; a || b; a = Math.floor(a / 10), b = Math.floor(b / 10), k *= 10) r += k * (op === '+' ? ((a % 10) + (b % 10)) % 10 : Math.abs((a % 10) - (b % 10)));
  return r;
}

/**
 * Wrong values that match a known mistake, for the skill's `mistakes` rules: {value: text}.
 * c: {a, op, b, ans, tokens?, steps?: [intermediate values], swapAns?}. texts: content.mistakes.
 */
export function hintsFor(skill, c, texts) {
  const out = {};
  const add = (rule, v) => {
    if (v == null || !Number.isInteger(v) || v < 0 || v === c.ans || out[v] != null || !texts[rule]) return;
    out[v] = texts[rule];
  };
  for (const rule of skill.mistakes || []) {
    switch (rule) {
      case 'off_by_one': add(rule, c.ans + 1); add(rule, c.ans - 1); break;
      case 'off_by_ten': add(rule, c.ans + 10); add(rule, c.ans - 10); break;
      case 'off_by_hundred': add(rule, c.ans + 100); add(rule, c.ans - 100); break;
      case 'swapped_digits': if (c.ans >= 10 && c.ans < 100) add(rule, rev(c.ans)); break;
      case 'wrong_op':
        if (c.op === '+') add(rule, c.a - c.b), add(rule, c.b - c.a);
        if (c.op === '-') add(rule, c.a + c.b);
        if (c.op === '*') add(rule, c.a + c.b);
        if (c.op === '/') add(rule, c.a - c.b), add(rule, c.a * c.b);
        if (c.wrongOp != null) add(rule, c.wrongOp);
        break;
      case 'neighbour_fact':
        if (c.op === '*') [c.a + 1, c.a - 1].forEach((x) => add(rule, x * c.b));
        if (c.op === '/') [c.ans + 1, c.ans - 1].forEach((x) => add(rule, x));
        break;
      case 'carry_forgot': if (c.op === '+' || c.op === '-') add(rule, noCarry(c.a, c.op, c.b)); break;
      case 'order_ops': if (c.tokens) add(rule, evaluate(c.tokens, Infinity, true)); break;
      case 'more_vs_times': if (c.timesSwap != null) add(rule, c.timesSwap); break;
      case 'indirect': if (c.indirect != null) add(rule, c.indirect); break;
      case 'one_step_only': (c.steps || []).forEach((v) => add(rule, v)); break;
      case 'missing_side': if (c.partial != null) add(rule, c.partial); break;
      case 'unit_mix': (c.unitWrong || []).forEach((v) => add(rule, v)); break;
      case 'time_base': (c.timeWrong || []).forEach((v) => add(rule, v)); break;
      case 'area_perimeter': [].concat(c.areaWrong ?? []).forEach((v) => add(rule, v)); break;
      default: break;
    }
  }
  if (c.extraWrong != null) add('extra_number', c.extraWrong);
  return out;
}

/** Up to n distinct wrong numbers near `ans` (for choices), never negative, never above max. */
export function nearMisses(rng, ans, n, max = Infinity, pool = []) {
  const cand = [...pool, ans + 1, ans - 1, ans + 2, ans - 2, ans + 10, ans - 10, ans + 3, ans - 3];
  const out = [];
  for (const v of cand) if (v >= 0 && v <= max && v !== ans && !out.includes(v)) out.push(v);
  return rng.shuffle(out.slice(0, n + 2)).slice(0, n);
}
