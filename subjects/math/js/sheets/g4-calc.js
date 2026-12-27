/*! TeachMe — Математика · sheet: numbers and calculation, grade 4 · PolyForm Noncommercial 1.0.0 */
// Big numbers (words and digits, classes, comparing), Roman numerals, written + − (with and without crossing),
// × and : by one-digit and two-digit numbers, unknown subtrahend and divisor, area of a rectangle and area units.
// Every range comes from the grade-4 skills' params (curriculum/grade-4.yaml), so the sheet is made from the data:
// makeSheet({skills, content}) → the sheet definition (see shared/js/sheets/sheet.js). A task is {key, html, ans}
// plus the numbers the tests check.
import { operands, calc, num, SYM } from '../arith.js';
import { numberWords, toRoman } from '../games/grade4.js';
import { svgOpen, polygon, fit, rectPts } from './figures.js';

const ansSpan = (v) => (v === '' ? '' : `<span class="ans">${v}</span>`);
const blank = (v, cls = '') => `<span class="blank${cls ? ` ${cls}` : ''}">${ansSpan(v)}</span>`;
/** The sheet random source in the shape that arith.js expects (int(n): 0..n−1). */
const adapt = (r) => ({ int: (n) => r.int(0, Math.max(0, n - 1)), pick: r.pick, chance: r.chance, shuffle: r.shuffle, next: r.f });
const tryOperands = (skill, r, ops) => { try { return operands(skill, adapt(r), {}, ops); } catch { return null; } };

/* ---------- big numbers ---------- */
/** A number of 4 digits up to the digits of params.max − 1, often with zeros inside (the hard ones to read). */
function bigNum(r, max, zeros = 0.4) {
  const d = r.int(4, String(max - 1).length);
  let s = String(r.int(1, 9));
  for (let k = 1; k < d; k++) s += r.chance(zeros) ? '0' : String(r.int(0, 9));
  const n = Number(s);
  return n < max ? n : null;
}
/** A number close to n that a child may mix up with it: two digits swapped, one digit changed, a zero lost or added. */
function nearBig(r, n, max) {
  const s = String(n), k = r.int(0, s.length - 2);
  let t;
  switch (r.int(0, 3)) {
    case 0: t = s.slice(0, k) + s[k + 1] + s[k] + s.slice(k + 2); break;
    case 1: { const j = r.int(1, s.length - 1); t = s.slice(0, j) + String((Number(s[j]) + r.int(1, 9)) % 10) + s.slice(j + 1); break; }
    case 2: { const z = s.indexOf('0', 1); t = z > 0 ? s.slice(0, z) + s.slice(z + 1) : s + '0'; break; }
    default: t = s.slice(0, k + 1) + '0' + s.slice(k + 1);
  }
  const v = Number(t);
  return v >= 1000 && v < max && v !== n ? v : null;
}
const expanded = (n) => String(n).split('').map((d, i, a) => Number(d) * 10 ** (a.length - 1 - i)).filter((x) => x);

function readWrite(p) {
  return (r, i) => {
    const n = bigNum(r, p.max);
    if (n == null) return null;
    const words = numberWords(n);
    if (words.length > 58) return null;   // one line of the sheet
    if (i % 2 === 0) {
      return { key: `w${n}`, n, ans: n,
        html: `<div class="task tight"><span>${words}</span><span class="eqs">→</span>${blank(num(n), 'w')}</div>` };
    }
    return { key: `d${n}`, n, ans: words,
      html: `<div class="task tight"><span>${num(n)}</span><span class="eqs">→</span>${blank(words, 'fill')}</div>` };
  };
}

function classes(p) {
  return (r, i) => {
    const n = bigNum(r, p.max, 0.35);
    if (n == null) return null;
    const parts = expanded(n);
    if (parts.length < 3 || parts.length > 4) return null;   // the line must fit half the page
    if (i % 2 === 0) {
      return { key: `s${n}`, n, parts, ans: n,
        html: `<div class="task compact"><span>${parts.map(num).join(' + ')}</span><span class="eqs">=</span>${blank(num(n), 'g')}</div>` };
    }
    const k = r.int(0, parts.length - 1), shown = parts.map((x, j) => (j === k ? blank(num(x), 'g') : num(x)));
    return { key: `h${n}.${k}`, n, parts, ans: parts[k],
      html: `<div class="task compact"><span>${num(n)}</span><span class="eqs">=</span>${shown.join(' + ')}</div>` };
  };
}

function compare(p) {
  return (r) => {
    const a = bigNum(r, p.max, 0.25);
    if (a == null) return null;
    const b = r.chance(0.1) ? a : r.chance(0.75) ? nearBig(r, a, p.max) : bigNum(r, p.max, 0.25);
    if (b == null) return null;
    const ans = a > b ? '>' : a < b ? '<' : '=';
    return { key: `${a}:${b}`, a, b, ans,
      html: `<div class="task compact"><span>${num(a)}</span>${blank(ans, 's')}<span>${num(b)}</span></div>` };
  };
}

/* ---------- Roman numerals: the numbers the programme names (1 to 20, 50 and 100) ---------- */
function roman(p) {
  const nums = [...Array.from({ length: 20 }, (_, k) => k + 1), 50, 100].filter((n) => n <= p.max);
  return (r, i) => {
    const n = r.pick(nums);
    if (i % 2 === 0) return { key: `r${n}`, n, ans: n, html: `<div class="task compact"><span>${toRoman(n)}</span><span class="eqs">=</span>${blank(n, 'g')}</div>` };
    return { key: `a${n}`, n, ans: toRoman(n), html: `<div class="task compact"><span>${n}</span><span class="eqs">=</span>${blank(toRoman(n), 'g')}</div>` };
  };
}

/* ---------- written calculation ---------- */
/**
 * A column on squared paper, `w` cells wide (the first one for the sign). lines: [{text, sign, shift, ans, top, carry}]:
 * text is right-aligned (shifted left by `shift` cells), ans shows it only in the answers, top draws the line above.
 */
function colGrid(lines, w) {
  const tr = (l) => {
    const cells = Array(w).fill(''), s = l.text == null ? '' : String(l.text), at = w - (l.shift || 0) - s.length;
    for (let k = 0; k < s.length; k++) cells[at + k] = s[k];
    const tds = cells.map((c, k) => (k === 0 ? `<td>${l.sign ?? ''}</td>` : `<td${l.top ? ' class="d"' : ''}>${l.ans ? ansSpan(c) : c}</td>`));
    return `<tr${l.carry ? ' class="carry"' : l.top ? ' class="res"' : ''}>${tds.join('')}</tr>`;
  };
  return `<div class="colt"><table class="cg">${lines.map(tr).join('')}</table></div>`;
}
const len = (n) => String(n).length;

function column(a, op, b) {
  const ans = calc([a, op, b]), w = 1 + Math.max(len(a), len(b), len(ans));
  return { key: `${a}${op}${b}`, tokens: [a, op, b], ans,
    html: colGrid([{ carry: true }, { text: a }, { text: b, sign: SYM[op] }, { text: ans, ans: true, top: true }], w) };
}

/** × by a two-digit number: the two partial products and their sum (all in the answers). */
function column2(a, b) {
  const p1 = a * (b % 10), p2 = a * Math.floor(b / 10), ans = a * b;
  const w = 1 + Math.max(len(a), len(b), len(p1), len(p2) + 1, len(ans));
  return { key: `${a}*${b}`, tokens: [a, '*', b], ans, partial: [p1, p2],
    html: colGrid([{ carry: true }, { text: a }, { text: b, sign: SYM['*'] }, { text: p1, ans: true, top: true },
      { text: p2, ans: true, shift: 1 }, { text: ans, ans: true, top: true }], w) };
}

/** a : b = ___ on the first line, the rest of the cell to work in. */
function division(a, b) {
  const ans = a / b;
  return { key: `${a}/${b}`, tokens: [a, '/', b], ans,
    html: `<div class="task eq compact"><div class="ex"><span>${num(a)} : ${num(b)}</span><span class="eqs">=</span>${blank(num(ans), 'g')}</div></div>` };
}

// ± in a column: [skill, op] in turn, so a row mixes + and −, without and with crossing
function addSub(noCross, cross) {
  const kinds = [[noCross, '+'], [noCross, '-'], [cross, '+'], [cross, '-']];
  return (r, i) => {
    const [skill, op] = kinds[i % 4], e = tryOperands(skill, r, [op]);
    if (!e || e[0] < 1000 || e[2] < 100) return null;   // written calculation: big numbers on both lines
    return column(...e);
  };
}
function mulDiv(skill, kind) {
  return (r) => {
    const e = tryOperands(skill, r, [kind === 'div' ? '/' : '*']);
    if (!e) return null;
    const [a, , b] = e;
    if (kind === 'div') return calc(e) >= 10 ? division(a, b) : null;
    if (kind === 'mul2') return b % 10 ? column2(a, b) : null;   // ×30: no partial products to write
    return column(a, '*', b);
  };
}

/* ---------- unknown subtrahend and divisor ---------- */
function unknown(sub, div) {
  return (r, i) => {
    const op = i % 2 ? '/' : '-', e = tryOperands(op === '-' ? sub : div, r, [op]);
    if (!e) return null;
    const [a, , x] = e, c = calc(e);
    if (op === '-' && (a < 1000 || x < 10 || c < 10)) return null;
    const text = `${num(a)} ${SYM[op]} <span class="x">x</span> = ${num(c)}`;
    return { key: `${a}${op}${c}`, eq: { a, op, c }, ans: x,
      html: `<div class="task eq compact"><div class="ex"><span>${text}</span></div>` +
        `<div class="wl">${ansSpan(`<span class="x">x</span> = ${num(x)}`)}</div><div class="wl"></div></div>` };
  };
}

/* ---------- area ---------- */
const LEN = ['см', 'см', 'см', 'мм', 'дм', 'м'];
function area(p) {
  const W = 42, H = 25;
  return (r, i) => {
    const sq = i % 4 === 3, a = r.int(3, 40), b = sq ? a : r.int(2, a - 1), u = r.pick(LEN);
    if (a * b > p.max) return null;
    const pts = fit(rectPts(sq ? 1 : Math.max(a, b * 1.3), sq ? 1 : b), W, H, 8, 4.5);
    const o = { labels: sq ? [null, null, `${a} ${u}`, null] : [null, `${b} ${u}`, `${a} ${u}`, null], ticks: sq ? [1, 1, 1, 1] : null };
    return { key: `${sq ? 'q' : 'r'}${a}x${b}${u}`, a, b, ans: a * b,
      html: `<div class="cell">${svgOpen(W, H)}${polygon(pts, o)}</svg>` +
        `<div class="aline"><span>S =${blank(`${num(a * b)} кв. ${u}`)}</span></div></div>` };
  };
}

/** Neighbouring area units of params.units, with the factor from the units' base (content/units.yaml). */
function areaUnits(p, content) {
  const U = (p.units || []).map((id) => content.unit[id]).filter(Boolean);
  const pairs = U.slice(1).map((big, k) => ({ big, small: U[k], f: big.base / U[k].base }));
  const q = (n, u) => `${num(n)} ${u.symbol}`;
  return (r, i) => {
    if (!pairs.length) return null;
    const { big, small, f } = r.pick(pairs), n = r.chance(0.7) ? r.int(1, 9) : r.int(10, 99), m = r.int(1, f - 1);
    if (n * f > p.max) return null;
    let lhs, rhs, ans, base;
    switch (i % 4) {
      case 0: lhs = q(n, big); ans = n * f; rhs = `${blank(num(ans), 's')} ${small.symbol}`; base = [n * big.base, ans * small.base]; break;
      case 1: lhs = q(n * f, small); ans = n; rhs = `${blank(n, 's')} ${big.symbol}`; base = [n * f * small.base, n * big.base]; break;
      case 2: {
        const k = r.int(1, 9);
        lhs = `${q(k, big)} ${q(m, small)}`; ans = k * f + m; rhs = `${blank(num(ans), 's')} ${small.symbol}`;
        base = [k * big.base + m * small.base, ans * small.base]; break;
      }
      default: {
        const k = r.int(1, 9), v = k * f + m;
        lhs = q(v, small); ans = k; rhs = `${blank(k, 's')} ${big.symbol} ${blank(num(m), 's')} ${small.symbol}`;
        base = [v * small.base, k * big.base + m * small.base];
      }
    }
    return { key: `${i % 4}:${lhs}`, ans, base,
      html: `<div class="task compact"><span>${lhs}</span><span class="eqs">=</span>${rhs}</div>` };
  };
}

/* ---------- the sheet ---------- */
/** skills: {id: skill} from data/curriculum.json; content: makeContent(data/content.json). */
export function makeSheet({ skills, content }) {
  const S = (id) => {
    if (!skills[id]) throw new Error(`g4-calc: no skill ${id} in the curriculum`);
    return skills[id];
  };
  const P = (id) => S(id).params || {};
  return {
    id: 'g4-calc',
    defaults: ['rd', 'cmp', 'col', 'mul1', 'div1', 'unk', 'area'],
    core: ['col'],   // a random mix keeps written + −, and adds 3–5 other kinds
    extra: [3, 5],
    sections: [
      { id: 'rd', cols: 1, rowH: 9.5, weight: 1, make: readWrite(P('g4.num.big')) },
      { id: 'exp', cols: 2, rowH: 9.5, weight: 0.7, make: classes(P('g4.num.classes')) },
      { id: 'cmp', cols: 3, rowH: 9.5, weight: 0.8, make: compare(P('g4.num.compare_big')) },
      { id: 'rom', cols: 4, rowH: 9.5, weight: 0.6, make: roman(P('g4.num.roman')) },
      { id: 'col', cols: 3, rowH: 30, weight: 1, make: addSub(S('g4.num.addsub_big'), S('g4.num.addsub_big_cross')) },
      { id: 'mul1', cols: 3, rowH: 30, weight: 0.8, make: mulDiv(S('g4.num.mul_1digit_big'), 'mul1') },
      { id: 'div1', cols: 3, rowH: 24, weight: 0.8, make: mulDiv(S('g4.num.div_1digit_big'), 'div') },
      { id: 'mul2', cols: 3, rowH: 44, weight: 0.6, make: mulDiv(S('g4.num.mul_2digit'), 'mul2') },
      { id: 'div2', cols: 3, rowH: 30, weight: 0.6, make: mulDiv(S('g4.num.div_2digit'), 'div') },
      { id: 'unk', cols: 3, rowH: 26, weight: 0.8, make: unknown(S('g4.num.unknown_subtrahend'), S('g4.num.unknown_divisor')) },
      { id: 'area', cols: 4, rowH: 33, weight: 0.8, make: area(P('g4.meas.area')) },
      { id: 'aun', cols: 2, rowH: 9.5, weight: 0.7, make: areaUnits(P('g4.meas.area_units'), content) },
    ],
  };
}
