/*! TeachMe — Математика · word problems: relations, numbers within the skill's ranges, texts · PolyForm Noncommercial 1.0.0 */
// A template (content/problems.yaml) gives the words; its `kind` (below) gives the numbers, the right expression,
// the steps and the typical wrong expressions. All numbers come from the skill's params (max, cross, factors, table).
import { evaluate, fmt, crosses, num } from './arith.js';
import { fill, counted } from './text.js';

const T = (...x) => x;   // tokens
/**
 * kind: {draw(R) → numbers, expr(v) → tokens, steps(v) → tokens of the intermediate results, wrongs(v) → [tokens],
 *        mul: uses × or ÷ (needs factors), cross: one add/sub step whose crossing the skill may fix,
 *        swap(v)/indirect(v): the value of the typical misreading}
 */
export const KINDS = {
  join: { draw: (R) => ({ a: R.n(1, R.max - 1), b: R.n(1, R.max - 1) }), expr: (v) => T(v.a, '+', v.b), cross: true,
    wrongs: (v) => [v.a > v.b ? T(v.a, '-', v.b) : T(v.b, '-', v.a)] },
  take: { draw: (R) => ({ a: R.n(2, R.max), b: R.n(1, R.max - 1) }), expr: (v) => T(v.a, '-', v.b), cross: true,
    wrongs: (v) => [T(v.a, '+', v.b)] },
  compare_diff: { draw: (R) => ({ a: R.n(2, R.max), b: R.n(1, R.max - 1) }), expr: (v) => T(v.a, '-', v.b), cross: true,
    wrongs: (v) => [T(v.a, '+', v.b)], ok: (v) => v.a > v.b },
  more: { draw: (R) => ({ a: R.n(1, R.max - 1), d: R.n(1, R.max - 1) }), expr: (v) => T(v.a, '+', v.d), cross: true,
    wrongs: (v, R) => [T(v.a, '-', v.d), ...(R.mul ? [T(v.a, '*', v.d)] : [])], swap: (v) => v.a * v.d },
  less: { draw: (R) => ({ a: R.n(2, R.max), d: R.n(1, R.max - 1) }), expr: (v) => T(v.a, '-', v.d), cross: true,
    wrongs: (v, R) => [T(v.a, '+', v.d), ...(R.mul && v.a % v.d === 0 ? [T(v.a, '/', v.d)] : [])], swap: (v) => v.a / v.d },
  more_total: { draw: (R) => ({ a: R.n(2, R.max), d: R.n(1, R.max) }), expr: (v) => T(v.a, '+', '(', v.a, '+', v.d, ')'),
    steps: (v) => [T(v.a, '+', v.d)], wrongs: (v) => [T(v.a, '+', v.d), T(v.a, '+', '(', v.a, '-', v.d, ')')] },
  less_total: { draw: (R) => ({ a: R.n(2, R.max), d: R.n(1, R.max) }), expr: (v) => T(v.a, '+', '(', v.a, '-', v.d, ')'),
    steps: (v) => [T(v.a, '-', v.d)], wrongs: (v) => [T(v.a, '-', v.d), T(v.a, '+', '(', v.a, '+', v.d, ')')] },
  more_less_sum: { draw: (R) => ({ a: R.n(2, R.max), d: R.n(1, R.max), e: R.n(1, R.max) }),
    expr: (v) => T('(', v.a, '+', v.d, ')', '+', '(', v.a, '+', v.d, '-', v.e, ')'),
    steps: (v) => [T(v.a, '+', v.d), T(v.a, '+', v.d, '-', v.e)],
    wrongs: (v) => [T(v.a, '+', v.d, '-', v.e), T('(', v.a, '+', v.d, ')', '+', '(', v.a, '+', v.d, '+', v.e, ')')], ok: (v) => v.e < v.a + v.d },
  times_more: { mul: true, draw: (R) => ({ a: R.f(), k: R.k() }), expr: (v) => T(v.a, '*', v.k),
    wrongs: (v) => [T(v.a, '+', v.k), ...(v.a % v.k === 0 ? [T(v.a, '/', v.k)] : [])], swap: (v) => v.a + v.k },
  times_less: { mul: true, draw: (R) => { const k = R.k(); return { a: R.f() * k, k }; }, expr: (v) => T(v.a, '/', v.k),
    wrongs: (v) => [T(v.a, '-', v.k), T(v.a, '*', v.k)], swap: (v) => v.a - v.k },
  times_total: { mul: true, draw: (R) => ({ a: R.f(), k: R.k() }), expr: (v) => T(v.a, '+', v.a, '*', v.k),
    steps: (v) => [T(v.a, '*', v.k)], wrongs: (v) => [T(v.a, '*', v.k), T(v.a, '+', v.a, '+', v.k)], swap: (v) => v.a + v.a + v.k },
  groups: { mul: true, draw: (R) => ({ n: R.k(), k: R.f() }), expr: (v) => T(v.n, '*', v.k), wrongs: (v) => [T(v.n, '+', v.k)] },
  share: { mul: true, draw: (R) => { const n = R.k(); return { a: R.f() * n, n }; }, expr: (v) => T(v.a, '/', v.n),
    wrongs: (v) => [T(v.a, '-', v.n), T(v.a, '*', v.n)] },
  groups_plus: { mul: true, draw: (R) => ({ n: R.k(), k: R.f(), b: R.n(1, Math.max(1, Math.floor(R.max / 5))) }),
    expr: (v) => T(v.n, '*', v.k, '+', v.b), steps: (v) => [T(v.n, '*', v.k)], wrongs: (v) => [T(v.n, '*', v.k), T(v.n, '+', v.k, '+', v.b)] },
  more_indirect: { draw: (R) => ({ a: R.n(2, R.max), d: R.n(1, R.max - 1) }), expr: (v) => T(v.a, '-', v.d), cross: true,
    wrongs: (v) => [T(v.a, '+', v.d)], indirect: (v) => v.a + v.d },
  less_indirect: { draw: (R) => ({ a: R.n(1, R.max - 1), d: R.n(1, R.max - 1) }), expr: (v) => T(v.a, '+', v.d), cross: true,
    wrongs: (v) => [T(v.a, '-', v.d)], indirect: (v) => v.a - v.d },
  more_indirect_total: { draw: (R) => ({ a: R.n(2, R.max), d: R.n(1, R.max - 1) }), expr: (v) => T(v.a, '+', '(', v.a, '-', v.d, ')'),
    steps: (v) => [T(v.a, '-', v.d)], wrongs: (v) => [T(v.a, '+', '(', v.a, '+', v.d, ')'), T(v.a, '-', v.d)], indirect: (v) => v.a + v.a + v.d },
  more_times: { mul: true, draw: (R) => ({ a: R.n(1, R.max), d: R.n(1, R.max), k: R.k() }), expr: (v) => T('(', v.a, '+', v.d, ')', '*', v.k),
    steps: (v) => [T(v.a, '+', v.d)], wrongs: (v) => [T(v.a, '+', v.d, '*', v.k), T('(', v.a, '+', v.d, ')', '+', v.k)], swap: (v) => v.a + v.d + v.k },
  price: { mul: true, draw: (R) => ({ n: R.k(), p: R.f() }), expr: (v) => T(v.n, '*', v.p), wrongs: (v) => [T(v.n, '+', v.p)] },
  // m: a round sum of money; for big numbers (grade IV) one of the three just above the price, so that change is possible
  price_change: { mul: true, draw: (R) => {
    const n = R.k(), p = R.f(), ms = [5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].filter((x) => x <= R.max);
    return { n, p, m: R.max > 1000 ? (ms.filter((x) => x > n * p).slice(0, 3).length ? R.pick(ms.filter((x) => x > n * p).slice(0, 3)) : R.max + 1) : R.pick(ms.filter((x) => x <= 500)) };
  },
    expr: (v) => T(v.m, '-', v.n, '*', v.p), steps: (v) => [T(v.n, '*', v.p)], wrongs: (v) => [T(v.n, '*', v.p), T(v.m, '-', v.n, '-', v.p)] },
  perimeter_fence: { draw: (R) => ({ a: R.n(3, Math.floor(R.max / 4)), b: R.n(2, Math.floor(R.max / 4)) }), expr: (v) => T('(', v.a, '+', v.b, ')', '*', 2),
    steps: (v) => [T(v.a, '+', v.b)], wrongs: (v) => [T(v.a, '+', v.b), T(v.a, '*', v.b)], ok: (v) => v.a > v.b },
  perimeter_square: { draw: (R) => ({ a: R.n(2, Math.floor(R.max / 4)) }), expr: (v) => T(v.a, '*', 4),
    wrongs: (v) => [T(v.a, '+', 4), T(v.a, '*', 2)] },
  // grade IV: area of a rectangle and a square, a side from the area (perim: the value of the area–perimeter mix-up)
  area_rect: { draw: (R) => ({ a: R.n(3, Math.min(R.max, 200)), b: R.n(2, Math.min(R.max, 120)) }), expr: (v) => T(v.a, '*', v.b),
    wrongs: (v) => [T('(', v.a, '+', v.b, ')', '*', 2), T(v.a, '+', v.b)], ok: (v) => v.a > v.b, perim: (v) => 2 * (v.a + v.b) },
  area_square: { draw: (R) => ({ a: R.n(2, Math.min(R.max, 100)) }), expr: (v) => T(v.a, '*', v.a),
    wrongs: (v) => [T(v.a, '*', 4), T(v.a, '+', v.a)], perim: (v) => 4 * v.a },
  area_side: { draw: (R) => { const a = R.n(3, Math.min(R.max, 200)), b = R.n(2, Math.min(R.max, 120)); return { a, b, e: a * b }; },
    expr: (v) => T(v.e, '/', v.a), wrongs: (v) => [T(v.e, '-', v.a)], ok: (v) => v.a > v.b },
};

/** Same rule as template_fits() in tools/build.py. */
export function templateFits(t, p) {
  if (t.minMax && (p.max || 0) < t.minMax) return false;
  if ((p.max || 0) > 1000 && (t.minMax || 0) < 10000) return false;   // big numbers: only templates made for them
  if (t.unit) return (p.units || []).includes(t.unit);
  return !p.measure;
}

const UNIT_WORD = { cm: 'см', kg: 'кг', eur: 'евро', m: 'м', m2: 'кв. м' };

/**
 * One word problem for the skill. Returns {template, text, ask, value, tokens, steps, wrongs, unit, answerText, hint}
 * or null when the template cannot be filled within the skill's ranges.
 */
export function makeProblem(skill, content, rng, { template = null, kinds = null } = {}) {
  const p = skill.params || {};
  const allowed = (kinds || p.kinds || []).filter((k) => KINDS[k]);
  const pool = content.templates.filter((t) => allowed.includes(t.kind) && templateFits(t, p));
  if (!pool.length) return null;
  const t = template || rng.pick(pool);
  const K = KINDS[t.kind];
  const [f0, f1] = p.factors || [2, 10];
  const item = t.items?.length ? pickNoun(content, t.items, rng) : null;
  const cont = t.cont?.length ? pickNoun(content, t.cont, rng) : null;
  if ((t.items?.length && !item) || (t.cont?.length && !cont)) return null;
  const cap = Math.max(5, Math.min(p.max, t.max || Infinity, (!t.unit && item?.max) || Infinity));
  const R = {
    max: cap, mul: !!(p.factors || p.table),
    n: (lo, hi) => lo + rng.int(Math.max(1, hi - lo + 1)),
    k: () => Math.max(2, f0) + rng.int(f1 - Math.max(2, f0) + 1),
    f: () => (p.table ? Math.max(2, f0) + rng.int(f1 - Math.max(2, f0) + 1) : 2 + rng.int(Math.max(1, Math.floor(cap / Math.max(2, f1)) - 1))),
    pick: (a) => rng.pick(a),
  };
  for (let tries = 0; tries < 200; tries++) {
    const v = K.draw(R);
    if (t.extra) {
      v.x = R.n(t.extra[0], t.extra[1]);
      if (Object.entries(v).some(([k, val]) => k !== 'x' && val === v.x)) continue;
    }
    if (t.min && Object.entries(t.min).some(([k, m]) => v[k] < m)) continue;
    if (K.ok && !K.ok(v)) continue;
    if (Object.values(v).some((x) => !Number.isInteger(x) || x < 1)) continue;
    if (!t.unit && Object.entries(v).some(([k, x]) => k !== 'x' && x > cap)) continue;
    const tokens = K.expr(v);
    const value = evaluate(tokens, cap);
    if (value == null || value < 1) continue;
    const steps = (K.steps ? K.steps(v) : []).map((s) => evaluate(s, cap));
    if (steps.some((s) => s == null || s < 1)) continue;
    if (K.cross && p.cross != null && tokens.length === 3 && crosses(tokens[0], tokens[1], tokens[2]) !== p.cross) continue;
    if (K.mul && p.table && !tableOk(tokens, f0, f1)) continue;
    const extraTrap = t.extra ? [T(...tokens, '+', v.x)] : [];
    const wrongs = [...extraTrap, ...K.wrongs(v, R)].filter((w) => { const x = evaluate(w, Infinity); return x != null && x !== value; });
    const seen = new Set([fmt(tokens)]);
    const distinct = wrongs.filter((w) => !seen.has(fmt(w)) && seen.add(fmt(w)));
    if (!distinct.length) continue;
    const names = pickNames(content.names, rng);
    const nouns = { item, cont };
    const text = fill(t.text, v, nouns, names), ask = fill(t.ask, v, nouns, names);
    const unit = t.unit ? UNIT_WORD[t.unit] : item ? item.count : null;
    return {
      template: t, v, nouns, names, text, ask, value, tokens, steps, wrongs: distinct, unit,
      answerText: item ? counted(value, item) : `${value} ${unit}`,
      hint: { ans: value, steps, timesSwap: K.swap ? K.swap(v) : null, indirect: K.indirect ? K.indirect(v) : null, areaWrong: K.perim ? K.perim(v) : null,
        extraWrong: t.extra ? value + v.x : null,
        wrongOp: evaluate(distinct[t.extra && distinct.length > 1 ? 1 : 0], Infinity), tokens },
    };
  }
  return null;
}

/** Table cases: every × has both factors in range; every ÷ has divisor and quotient in range. */
function tableOk(tok, f0, f1) {
  const inR = (x) => typeof x === 'number' && x >= f0 && x <= f1;
  for (let i = 1; i < tok.length - 1; i++) {
    if (tok[i] === '*' && typeof tok[i - 1] === 'number' && typeof tok[i + 1] === 'number' && !(inR(tok[i - 1]) && inR(tok[i + 1]))) return false;
    if (tok[i] === '/' && typeof tok[i - 1] === 'number' && !(inR(tok[i + 1]) && inR(tok[i - 1] / tok[i + 1]))) return false;
  }
  return true;
}

function pickNoun(content, tags, rng) {
  const pool = content.nouns.filter((n) => n.tags.some((t) => tags.includes(t)));
  return pool.length ? rng.pick(pool) : null;
}

function pickNames(names, rng) {
  return rng.sample(names, 3);
}

/** Replace the first occurrence of `part` (with or without brackets around it) in `tok` by `value`. */
function reduce(tok, part, value) {
  const n = part.length;
  for (let i = 0; i + n <= tok.length; i++) {
    if (part.every((x, j) => tok[i + j] === x)) {
      if (tok[i - 1] === '(' && tok[i + n] === ')') return [...tok.slice(0, i - 1), value, ...tok.slice(i + n + 1)];
      return [...tok.slice(0, i), value, ...tok.slice(i + n)];
    }
  }
  return tok;
}

/**
 * The lines of a written solution: one per calculation, each with its result, then the answer.
 * "1) 5 + 3 = 8", "2) 5 + 8 = 13", "Отговор: 13 ябълки."
 */
export function solutionLines(pr) {
  const K = KINDS[pr.template.kind];
  const stepTokens = K.steps ? K.steps(pr.v) : [];
  const lines = [];
  let tok = pr.tokens;
  stepTokens.forEach((s, i) => {
    lines.push({ tokens: s, value: pr.steps[i], text: `${i + 1}) ${fmt(s)} = ${num(pr.steps[i])}` });
    tok = reduce(tok, s, pr.steps[i]);
  });
  lines.push({ tokens: tok, value: pr.value, text: `${stepTokens.length + 1}) ${fmt(tok)} = ${num(pr.value)}` });
  lines.push({ text: `Отговор: ${pr.answerText}.` });
  return lines;
}
