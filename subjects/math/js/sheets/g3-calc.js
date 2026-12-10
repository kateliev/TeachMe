/*! TeachMe — Математика · sheet: calculation, grade 3 · PolyForm Noncommercial 1.0.0 */
// Numbers to 100: addition and subtraction (in a line and written in a column), the multiplication table,
// one-digit × two-digit, order of operations, brackets and equations. Every step stays in the grade-3 range
// (see evaluate). A task is {key, html, ans} and, for checks, {tokens} or {eq}. The engine is shared/js/sheets/.

/* ---------- expressions ---------- */
export const SYM = { '+': '+', '-': '−', '*': '·', '/': ':' };

export function fmt(tokens) {
  return tokens.map((t) => SYM[t] || String(t)).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')');
}

/**
 * Evaluates with the usual order of operations. Throws if any step leaves the grade-3 range: integers 0..100,
 * multiplication and division only within the table (factors, divisor and quotient up to 10).
 */
export function evaluate(tok) {
  let i = 0;
  const chk = (v) => { if (!Number.isInteger(v) || v < 0 || v > 100) throw new RangeError(); return v; };
  function primary() {
    const t = tok[i++];
    if (t === '(') { const v = expr(); i++; return v; }
    return t;
  }
  function term() {
    let v = primary();
    while (tok[i] === '*' || tok[i] === '/') {
      const op = tok[i++], w = primary();
      if (op === '*') {
        if (v > 10 || w > 10) throw new RangeError();
        v = chk(v * w);
      } else {
        if (w < 2 || w > 10 || v % w) throw new RangeError();
        v = chk(v / w);
        if (v > 10) throw new RangeError();
      }
    }
    return v;
  }
  function expr() {
    let v = term();
    while (tok[i] === '+' || tok[i] === '-') {
      const op = tok[i++], w = term();
      v = chk(op === '+' ? v + w : v - w);
    }
    return v;
  }
  return expr();
}
export function tryEval(tok) { try { return evaluate(tok); } catch { return null; } }

/* ---------- rendering ---------- */
const ansSpan = (v) => (v === '' ? '' : `<span class="ans">${v}</span>`);
const digits = (n) => (n < 10 ? ['', String(n)] : [String(Math.floor(n / 10)), String(n % 10)]);

function inline(tokens, ans) {
  const text = fmt(tokens);
  return { key: text, tokens, ans,
    html: `<div class="task"><span class="ex">${text}</span><span class="eqs">=</span><span class="blank fill">${ansSpan(ans)}</span></div>` };
}

function column(t) {
  const a = digits(t.a), b = digits(t.b), c = digits(t.ans);
  return { key: `${t.a}${t.op}${t.b}`, tokens: [t.a, t.op, t.b], ans: t.ans,
    html: '<div class="colt"><table class="cg">' +
      '<tr class="carry"><td></td><td></td><td></td></tr>' +
      `<tr><td></td><td>${a[0]}</td><td>${a[1]}</td></tr>` +
      `<tr><td>${SYM[t.op]}</td><td>${b[0]}</td><td>${b[1]}</td></tr>` +
      `<tr class="res"><td></td><td class="d">${ansSpan(c[0])}</td><td class="d">${ansSpan(c[1])}</td></tr>` +
      '</table></div>' };
}

/* ---------- task builders ---------- */
// two-digit ± two-digit, with or without regrouping
function addSub2(r, op, regroup) {
  for (let k = 0; k < 500; k++) {
    let a, b;
    if (op === '+') {
      a = r.int(11, 88); b = r.int(11, 88);
      if (a + b > 99 || a % 10 === 0 || b % 10 === 0) continue;
      if (((a % 10) + (b % 10) >= 10) !== regroup) continue;
      return { a, b, op, ans: a + b };
    }
    a = r.int(23, 99); b = r.int(11, a - 6);
    if (b % 10 === 0 || a % 10 === b % 10 || a - b < 5) continue;
    if (((a % 10) < (b % 10)) !== regroup) continue;
    return { a, b, op, ans: a - b };
  }
  return null;
}
const AS_VARIANTS = [['+', false], ['-', false], ['+', true], ['-', true]];

// a split of s into "a + b" or "a - b"
function split(r, s) {
  if (s >= 4 && r.chance(0.6)) { const a = r.int(2, s - 2); return [a, '+', s - a]; }
  const b = r.int(2, 40); return [s + b, '-', b];
}
function M(r) {
  const x = r.int(2, 9), y = r.int(2, 9);
  return r.chance(0.5) ? [x, '*', y] : [x * y, '/', y];
}
const pm = (r) => (r.chance(0.5) ? '+' : '-');

const ORDER_PATTERNS = [
  (r) => [r.int(10, 90), pm(r), ...M(r)],
  (r) => [...M(r), pm(r), r.int(2, 40)],
  (r) => [...M(r), pm(r), ...M(r)],
  (r) => [r.int(10, 60), pm(r), ...M(r), pm(r), r.int(2, 30)],
  (r) => [r.int(10, 60), pm(r), r.int(2, 30), pm(r), ...M(r)],
  (r) => {
    if (r.chance(0.5)) {
      const x = r.int(2, 9), y = r.int(2, 9), p = x * y, ds = [];
      for (let d = 2; d <= 9; d++) if (p % d === 0 && p / d <= 10) ds.push(d);
      return ds.length ? [x, '*', y, '/', r.pick(ds)] : null;
    }
    const b = r.int(2, 9), q = r.int(2, 9);
    return [b * q, '/', b, '*', r.int(2, 9)];
  },
];

const BRACKET_PATTERNS = [
  (r) => {
    const s = r.int(2, 9), c = r.int(2, 9), e = ['(', ...split(r, s), ')'];
    return r.chance(0.5) ? [...e, '*', c] : [c, '*', ...e];
  },
  (r) => { const c = r.int(2, 9), q = r.int(2, 9); return ['(', ...split(r, c * q), ')', '/', c]; },
  (r) => { const a = r.int(40, 99), b = r.int(10, a - 15); return [a, '-', '(', b, '+', r.int(2, a - b - 1), ')']; },
  (r) => { const b = r.int(20, 80); return [r.int(10, 90), pm(r), '(', b, '-', r.int(5, b - 5), ')']; },
  (r) => ['(', r.int(10, 50), pm(r), r.int(5, 40), ')', '-', '(', r.int(5, 30), pm(r), r.int(2, 20), ')'],
  (r) => [...M(r), pm(r), '(', r.int(5, 40), pm(r), r.int(2, 20), ')'],
  (r) => { const d = r.int(2, 9), q = r.int(2, 9); return [d * q, '/', '(', ...split(r, d), ')']; },
  (r) => ['(', r.int(10, 60), pm(r), r.int(2, 30), ')', pm(r), ...M(r)],
];

// Tokens that evaluate to v (the right side of an equation). With tableOps = false only + and − are used,
// so that "x · 6 = 9 · 6" cannot give the answer away.
function exprFor(r, v, tableOps) {
  const opts = [];
  if (tableOps) {
    for (let x = 2; x <= 9; x++) if (v % x === 0 && v / x >= 2 && v / x <= 9) opts.push([x, '*', v / x]);
    if (v >= 2 && v <= 9) { const y = r.int(2, 9); opts.push([v * y, '/', y]); }
  }
  if (v >= 15) { const a = r.int(5, v - 5); opts.push([a, '+', v - a]); }
  if (v <= 80) { const b = r.int(5, Math.min(40, 99 - v)); opts.push([v + b, '-', b]); }
  return opts.length ? r.pick(opts) : null;
}

const EQ_TYPES = ['x+a', 'a+x', 'x-a', 'a-x', 'x*a', 'a*x', 'x/a', 'a/x'];
function equation(r, type, withExpr) {
  let x, a, b, left;
  switch (type) {
    case 'x+a': x = r.int(10, 80); a = r.int(5, 99 - x); b = x + a; left = ['x', '+', a]; break;
    case 'a+x': x = r.int(10, 80); a = r.int(5, 99 - x); b = x + a; left = [a, '+', 'x']; break;
    case 'x-a': x = r.int(20, 99); a = r.int(5, x - 5); b = x - a; left = ['x', '-', a]; break;
    case 'a-x': a = r.int(20, 99); x = r.int(5, a - 5); b = a - x; left = [a, '-', 'x']; break;
    case 'x*a': x = r.int(2, 9); a = r.int(2, 9); b = x * a; left = ['x', '*', a]; break;
    case 'a*x': x = r.int(2, 9); a = r.int(2, 9); b = x * a; left = [a, '*', 'x']; break;
    case 'x/a': a = r.int(2, 9); b = r.int(2, 9); x = a * b; left = ['x', '/', a]; break;
    default: x = r.int(2, 9); b = r.int(2, 9); a = x * b; left = [a, '/', 'x'];   // a/x
  }
  let right = [b];
  if (withExpr) {
    const e = exprFor(r, b, type.includes('+') || type.includes('-'));
    if (e && tryEval(e) === b) right = e;
  }
  const html = `${fmt(left).replace('x', '<span class="x">x</span>')} = ${fmt(right)}`;
  return { key: `${fmt(left)}=${fmt(right)}`, ans: x, eq: { left, right },
    html: `<div class="task eq"><div class="ex"><span>${html}</span></div>` +
      `<div class="wl">${ansSpan(`<span class="x">x</span> = ${x}`)}</div><div class="wl"></div></div>` };
}

/* ---------- sections ---------- */
export const sheet = {
  id: 'g3-calc',
  extra: [5, 6],   // a random mix: 5 or 6 of the 8 kinds
  sections: [
    { id: 'as2', cols: 4, rowH: 10, weight: 1, cls: 'short',
      make(r, i) { const v = AS_VARIANTS[i % 4], t = addSub2(r, v[0], v[1]); return t && inline([t.a, t.op, t.b], t.ans); } },
    { id: 'col', cols: 7, rowH: 29, weight: 0.8,
      make(r, i) { const v = AS_VARIANTS[i % 4], t = addSub2(r, v[0], v[1]); return t && column(t); } },
    { id: 'as1', cols: 4, rowH: 10, weight: 1, cls: 'short',
      make(r, i) {
        for (let k = 0; k < 500; k++) {
          const b = r.int(2, 9);
          if (i % 2 === 0) {
            const a = r.int(12, 89);
            if ((a % 10) + b < 10 || a + b > 99) continue;
            return inline([a, '+', b], a + b);
          }
          const a = r.int(20, 98);
          if ((a % 10) >= b) continue;
          return inline([a, '-', b], a - b);
        }
        return null;
      } },
    { id: 'tbl', cols: 5, rowH: 10, weight: 1.2, cls: 'short',
      make(r) { const a = r.int(2, 9), b = r.int(2, 9); return inline([a, '*', b], a * b); } },
    { id: 'mul', cols: 4, rowH: 10, weight: 1, cls: 'short',
      make(r, i) {
        let n, d;
        switch (i % 5) {
          case 0: case 3:   // 10, 20, 30 …
            d = r.int(2, 9); n = 10 * r.int(1, Math.floor(9 / d)); break;
          case 1: case 4: {   // 11, 22, 33, 44
            const k = r.int(1, 4); d = r.int(2, Math.max(2, Math.floor(9 / k)));
            if (k * d > 9) return null;
            n = 11 * k; break;
          }
          default: {   // other two-digit numbers without carry: 12, 21, 13, 32 …
            const t = r.int(1, 4), o = r.int(1, 4);
            if (t === o) return null;
            d = r.int(2, 9);
            if (t * d > 9 || o * d > 9) return null;
            n = 10 * t + o;
          }
        }
        return r.chance(0.5) ? inline([d, '*', n], d * n) : inline([n, '*', d], d * n);
      } },
    { id: 'ord', cols: 2, rowH: 11, weight: 1.2, cls: 'small',
      make(r, i) {
        const tok = ORDER_PATTERNS[i % ORDER_PATTERNS.length](r);
        const v = tok && tryEval(tok);
        return v == null ? null : inline(tok, v);
      } },
    { id: 'brk', cols: 2, rowH: 11, weight: 1.2, cls: 'small',
      make(r, i) {
        const tok = BRACKET_PATTERNS[i % BRACKET_PATTERNS.length](r);
        const v = tok && tryEval(tok);
        return v == null ? null : inline(tok, v);
      } },
    { id: 'eq', cols: 3, rowH: 26, weight: 0.8,
      make: (r, i) => equation(r, EQ_TYPES[i % EQ_TYPES.length], r.chance(0.35)) },
  ],
};
