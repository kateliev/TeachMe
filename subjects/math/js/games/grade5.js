/*! TeachMe — Математика · grade V modes: divisibility, fractions, decimals, percent, plane figures, solids · PolyForm Noncommercial 1.0.0 */
// G5 = {gameId: {skillId: (ctx) => item}}; games/index.js adds these modes to the games with the same id.
// Ranges come from the skills' params (curriculum/grade-5.yaml: max, dens, digits), as everywhere else.
// From grade V the units are written in Latin letters (the programme says so): cm, m², cm³, km/h.
// As in grade6.js, many skills have one "core" (an expression, its value, typical wrong values and why) that several
// games show in their own way: type the value, true or false, find the wrong line, pick the value.
// A value is a number, or a fraction [numerator, denominator] (shown reduced, improper ones as mixed numbers).
import { num } from '../arith.js';
import { numberLine, table, solid, barChart, gridPoly, fraction } from '../draw.js';
import { choice, P, uniq } from './util.js';
import { hunt, tf } from './calc.js';
import { compareItem } from './numbers.js';

// --- numbers and fractions as Bulgarian writes them ---------------------------------------------------------------
const clean = (x) => Math.round(x * 1e6) / 1e6;
/** 2,5 · 45 000 · 0,003 */
export const dn = (x) => { const v = clean(x); return Number.isInteger(v) ? num(v) : String(v).replace('.', ','); };
const NB = '\u00a0';
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const lcm = (a, b) => (a / gcd(a, b)) * b;
/** A fraction, reduced: [n, d] with d > 0. */
const F = (n, d = 1) => { const g = gcd(n, d) || 1; return d < 0 ? [-n / g, -d / g] : [n / g, d / g]; };
const fadd = ([a, b], [c, d]) => F(a * d + c * b, b * d);
const fsub = ([a, b], [c, d]) => F(a * d - c * b, b * d);
const fmul = ([a, b], [c, d]) => F(a * c, b * d);
const fdiv = ([a, b], [c, d]) => F(a * d, b * c);
const fv = ([a, b]) => a / b;
/** As written, not reduced: 6/8. */
const ft = (n, d) => `${n}/${d}`;
/** Reduced; a whole number without denominator; an improper fraction as a mixed number: 3/4, 2, 1 1/2. */
export function fs([n0, d0]) {
  const [n, d] = F(n0, d0);
  if (d === 1) return num(n);
  const w = Math.floor(n / d);
  return w ? `${w}${NB}${n % d}/${d}` : `${n}/${d}`;
}
/** A mixed number as written: 2 1/3. */
const mx = (w, n, d) => (w ? `${w}${NB}${n}/${d}` : `${n}/${d}`);
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (e) => String(e).split('').map((c) => SUP[c]).join('');
const rint = (rng, lo, hi) => lo + rng.int(hi - lo + 1);
const dens = (ctx, def = [2, 3, 4, 5, 6, 8, 10]) => P(ctx).dens || def;
const isPrime = (n) => { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; };
const divisors = (n) => { const out = []; for (let k = 1; k <= n; k++) if (n % k === 0) out.push(k); return out; };
/** 60 → [[2, 2], [3, 1], [5, 1]] */
function factor(n) {
  const out = [];
  for (let p = 2, m = n; m > 1; p++) {
    let e = 0;
    while (m % p === 0) { m /= p; e++; }
    if (e) out.push([p, e]);
  }
  return out;
}
const factText = (fs2) => fs2.map(([p, e]) => (e > 1 ? `${p}${sup(e)}` : String(p))).join(' · ');
/** A decimal with 1..digits digits after the comma (the last one not 0), whole part 0..max. */
function decimal(rng, max, digits = 2, minDigits = 1) {
  const k = rint(rng, minDigits, Math.max(minDigits, digits)), s = 10 ** k;
  let frac = rint(rng, 1, s - 1);
  if (frac % 10 === 0) frac += 1;
  return clean(rint(rng, 0, max) + frac / s);
}
const places = (x) => { const t = String(clean(x)); return t.includes('.') ? t.split('.')[1].length : 0; };

/** A number item: the pad has a decimal comma when the answer may be a decimal. No negative numbers in grade V. */
function nItem(ctx, { answer, wrongs = [], hint = null, decimal: dec = false, ...rest }) {
  const a = clean(answer), hints = {};
  if (hint) {
    for (const w of wrongs) {
      const k = clean(w);
      if (Number.isFinite(k) && k >= 0 && k !== a && hints[String(k)] == null) hints[String(k)] = typeof hint === 'function' ? hint(k) : hint;
    }
  }
  return { kind: 'number', answer: a, decimal: dec || !Number.isInteger(a), hints: Object.keys(hints).length ? hints : undefined, ...rest };
}

// --- one core, several games ------------------------------------------------------------------------------------------
// A core is (ctx) => {expr, value, wrongs, hint?, explain, key, question?, unit?, figure?} or null.
const show = (v) => (Array.isArray(v) ? fs(v) : dn(v));
const okValue = (w) => (Array.isArray(w) ? w[1] > 0 && w[0] >= 0 && Number.isInteger(w[0]) && Number.isInteger(w[1]) : Number.isFinite(w) && w >= 0);
const wrongTexts = (c) => { const r = show(c.value); return uniq((c.wrongs || []).filter((w) => w != null && okValue(w)).map(show)).filter((t) => t !== r); };
const U = (c) => (c.unit ? ` ${c.unit}` : '');

/** Type the value (number values only). */
const asNumber = (core, extra = {}) => (ctx) => {
  const c = core(ctx);
  if (!c || Array.isArray(c.value)) return null;
  return nItem(ctx, { answer: c.value, wrongs: (c.wrongs || []).filter((w) => !Array.isArray(w)), hint: c.hint, question: c.question || 'Пресметни.',
    display: `${c.expr} = _`, unit: c.unit, figure: c.figure, key: `n:${c.key}`, explain: c.explain, ...extra });
};
/** Fraction values: type the numerator, the (reduced) denominator is shown. */
const asNumerator = (core, extra = {}) => (ctx) => {
  const c = core(ctx);
  if (!c) return null;
  if (!Array.isArray(c.value)) return asNumber(() => c, extra)(ctx);
  const [n, d] = F(...c.value), hints = {};
  for (const w of c.wrongs || []) {
    if (!Array.isArray(w) || !okValue(w)) continue;
    const [wn, wd] = F(...w), k = wd === d ? wn : d % wd === 0 ? wn * (d / wd) : null;
    if (k != null && k !== n && k >= 0 && hints[String(k)] == null && c.hint) hints[String(k)] = typeof c.hint === 'function' ? c.hint(k) : c.hint;
  }
  return { kind: 'number', answer: n, question: c.question || (d > 1 ? 'Пресметни. Напиши числителя на несъкратимата дроб.' : 'Пресметни.'),
    display: `${c.expr} = ${d > 1 ? `_/${d}` : '_'}`, figure: c.figure, unit: c.unit, hints: Object.keys(hints).length ? hints : undefined,
    key: `nf:${c.key}`, explain: c.explain, ...extra };
};
const asTF = (core) => (ctx) => {
  const c = core(ctx);
  if (!c) return null;
  const ws = wrongTexts(c), ok = !ws.length || ctx.rng.chance(0.5);
  return tf(ctx, `${c.expr} = ${ok ? show(c.value) : ctx.rng.pick(ws)}${U(c)}`, ok, { explain: c.explain, figure: c.figure });
};
const asHunt = (core, question = null) => (ctx) => {
  const it = hunt(ctx, () => {
    const c = core(ctx), ws = c ? wrongTexts(c) : [];
    if (!ws.length) return null;
    return { text: `${c.expr} = ${show(c.value)}${U(c)}`, wrong: `${c.expr} = ${ctx.rng.pick(ws)}${U(c)}` };
  }, 3);
  return it && question ? { ...it, question } : it;
};
const asChoice = (core, question = null) => (ctx) => {
  const c = core(ctx);
  if (!c) return null;
  const ws = wrongTexts(c);
  if (ws.length < 2) return null;
  return choice(ctx.rng, show(c.value) + U(c), ctx.rng.shuffle(ws).slice(0, 3).map((w) => w + U(c)), { question: question || c.question || 'Колко е?',
    display: `${c.expr} = _`, figure: c.figure, key: `c:${c.key}`, explain: c.explain });
};
const sortItem = (ctx, question, bins, cards, explain, extra = {}) => {
  if (new Set(cards.map((c) => c.text)).size !== cards.length || bins.some((b, i) => !cards.some((c) => c.bin === i))) return null;
  return { kind: 'sort', question, bins, cards: ctx.rng.shuffle(cards), key: `sort:${cards.map((c) => c.text).sort().join('|')}`, explain, ...extra };
};
const orderItem = (ctx, question, answer, explain) => {
  if (new Set(answer).size !== answer.length) return null;
  return { kind: 'order', question, items: ctx.rng.shuffle(answer.slice()), answer, key: `ord:${answer.join('|')}`, explain };
};
const pickTFRow = (ctx, rows) => { const [s, ok, why, figure] = ctx.rng.pick(rows); return tf(ctx, s, ok, { explain: why, figure }); };

// =====================================================================================================================
// 1. Делимост
// =====================================================================================================================
const RICH = [12, 18, 20, 24, 30, 36, 40, 42, 48, 54, 56, 60, 63, 64, 72, 75, 80, 84, 90, 96, 100];

function divTF(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 100, a = rint(rng, 2, 12), q = rint(rng, 2, Math.max(2, Math.floor(max / a) - 1));
  const r = rng.chance(0.5) ? 0 : rint(rng, 1, a - 1), b = a * q + r;
  if (b > max) return null;
  const why = r ? `${b} : ${a} = ${q} (ост. ${r}) — не се дели без остатък.` : `${b} : ${a} = ${q} без остатък.`;
  const k = rng.int(3);
  if (k === 0) return tf(ctx, `${a} е делител на ${b}.`, r === 0, { explain: why });
  if (k === 1) return tf(ctx, `${b} е кратно на ${a}.`, r === 0, { explain: why });
  const shown = rng.chance(0.5) ? r : rng.pick(uniq([r + 1, r - 1, a, r + a].filter((x) => x >= 0 && x !== r)));
  return tf(ctx, `При деление на ${b} на ${a} остатъкът е ${shown}.`, shown === r,
    { explain: `${b} = ${a} · ${q} + ${r}. ${shown >= a ? 'Остатъкът винаги е по-малък от делителя.' : ''}`.trim() });
}

function divSort(ctx) {
  const rng = ctx.rng, n = rng.pick(RICH.filter((x) => x <= (P(ctx).max || 100)));
  const ds = divisors(n).filter((x) => x > 1 && x < n), non = [];
  for (let k = 2; k < n; k++) if (n % k) non.push(k);
  if (ds.length < 3) return null;
  const cards = [...rng.sample(ds, 3).map((x) => ({ text: String(x), bin: 0 })), ...rng.sample(non.filter((x) => x <= 30), 3).map((x) => ({ text: String(x), bin: 1 }))];
  return sortItem(ctx, 'Подреди числата в кутиите.', [`делители на ${n}`, `не са делители на ${n}`], cards, `Делителите на ${n} са ${divisors(n).join(', ')}.`);
}

function divFacts(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 100, k = rng.int(3);
  if (k === 0) {
    const a = rint(rng, 3, 12), b = rint(rng, a + 1, max), q = Math.floor(b / a), r = b % a;
    return nItem(ctx, { answer: r, wrongs: [q, a, r + 1], hint: (w) => (w === q ? 'Това е частното. Търсим остатъка.' : 'Остатъкът е това, което остава след деленето.'),
      question: 'Какъв е остатъкът?', display: `${b} : ${a} = ${q} (ост. _)`, key: `rem:${b}:${a}`, explain: `${a} · ${q} = ${a * q}, ${b} − ${a * q} = ${r}.` });
  }
  if (k === 1) {
    const n = rng.pick(RICH.filter((x) => x <= max)), c = divisors(n).length;
    return nItem(ctx, { answer: c, wrongs: [c - 2, c - 1], hint: 'Не забравяй 1 и самото число — и те са делители.', question: `Колко делителя има числото ${n}?`,
      key: `ndiv:${n}`, explain: `Делителите на ${n} са ${divisors(n).join(', ')}: ${c} на брой.` });
  }
  const a = rint(rng, 3, 15), m = rint(rng, a + 1, max - a), ans = (Math.floor(m / a) + 1) * a;
  return nItem(ctx, { answer: ans, wrongs: [ans - a, m + 1], hint: 'Кратните на числото са 1, 2, 3 … пъти числото. Провери дали се дели.',
    question: `Кое е най-малкото кратно на ${a}, което е по-голямо от ${m}?`, key: `mult:${a}:${m}`, explain: `${a} · ${ans / a} = ${ans} > ${m}, а ${a} · ${ans / a - 1} = ${ans - a} не е по-голямо от ${m}.` });
}

const digitSum = (n) => String(n).split('').reduce((s, d) => s + Number(d), 0);
const RULE = {
  2: (n) => `Последната цифра на ${num(n)} е ${n % 10}: ${n % 2 ? 'нечетна — не се дели на 2' : 'четна — дели се на 2'}.`,
  5: (n) => `Последната цифра на ${num(n)} е ${n % 10}: ${n % 5 ? 'не е 0 или 5 — не се дели на 5' : 'дели се на 5'}.`,
  3: (n) => `${String(n).split('').join(' + ')} = ${digitSum(n)}; ${digitSum(n) % 3 ? 'не се дели на 3 — числото не се дели на 3' : 'дели се на 3 — и числото се дели на 3'}.`,
};
function ruleNum(rng, max, d, yes) {
  for (let t = 0; t < 50; t++) {
    const n = rint(rng, 10, Math.min(max, 9999));
    if ((n % d === 0) === yes) return n;
  }
  return null;
}
function ruleSort(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 10000, d = rng.pick([2, 3, 3, 5]);
  const cards = [];
  for (let i = 0; i < 6; i++) {
    let n = ruleNum(rng, max, d, i < 3);
    if (d === 3 && i >= 3 && rng.chance(0.5)) n = ruleNum(rng, max, 3, false) - ((ruleNum(rng, max, 3, false) % 10) - 3);   // ends in 3, not divisible by 3
    if (n == null || n <= 0 || (n % d === 0) !== (i < 3)) return null;
    cards.push({ text: num(n), bin: i < 3 ? 0 : 1 });
  }
  return sortItem(ctx, `Кои числа се делят на ${d}? Подреди ги.`, [`дели се на ${d}`, `не се дели на ${d}`], cards,
    { 2: 'На 2 се делят числата с четна последна цифра.', 3: 'На 3 се делят числата, на които сборът от цифрите се дели на 3.', 5: 'На 5 се делят числата, които завършват на 0 или на 5.' }[d]);
}
function ruleTF(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 10000, d = rng.pick([2, 3, 3, 5]), yes = rng.chance(0.5);
  let n = ruleNum(rng, max, d, yes);
  if (n == null) return null;
  if (d === 3 && !yes && rng.chance(0.4)) { n = n - (n % 10) + 3; if (n % 3 === 0) n += 10; }   // 413: ends in 3 but is not divisible by 3
  if (n > max) return null;
  return tf(ctx, `${num(n)} се дели на ${d}.`, n % d === 0, { explain: RULE[d](n) });
}
function ruleHidden(ctx) {
  const rng = ctx.rng, d = rng.pick([3, 3, 6, 15, 5, 2]), len = rint(rng, 3, 4), pos = d === 2 || d === 5 ? len - 1 : rng.int(len);
  const digits = Array.from({ length: len }, (_, i) => (i === 0 ? rint(rng, 1, 9) : rint(rng, 0, 9)));
  const fits = [];
  for (let x = pos === 0 ? 1 : 0; x <= 9; x++) { const n = Number(digits.map((c, i) => (i === pos ? x : c)).join('')); if (n % d === 0) fits.push(x); }
  if (!fits.length) return null;
  const ans = fits[0], shown = digits.map((c, i) => (i === pos ? '*' : c)).join('');
  const what = { 3: 'на 3', 6: 'на 2 и на 3', 15: 'на 3 и на 5', 5: 'на 5', 2: 'на 2' }[d];
  return nItem(ctx, { answer: ans, wrongs: fits.slice(1), hint: 'Става, но търсим най-малката цифра.', question: `Коя е най-малката цифра, която можеш да напишеш вместо *, така че ${shown} да се дели ${what}?`,
    key: `rh:${shown}:${d}`, explain: `Стават цифрите ${fits.join(', ')}. Най-малката е ${ans}: ${digits.map((c, i) => (i === pos ? ans : c)).join('')}.` });
}

const TRICKY = [9, 15, 21, 25, 27, 33, 35, 39, 45, 49, 51, 55, 57, 63, 65, 69, 77, 81, 85, 87, 91, 93, 95, 99];
const smallFactor = (n) => { for (let k = 2; k * k <= n; k++) if (n % k === 0) return k; return n; };
const whyComposite = (n) => `${n} = ${smallFactor(n)} · ${n / smallFactor(n)}`;
function primeSort(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 100, pr = [], co = [];
  for (let n = 2; n <= max; n++) (isPrime(n) ? pr : co).push(n);
  const tricky = TRICKY.filter((n) => n <= max);
  const cards = [...rng.sample(pr, 3).map((n) => ({ text: String(n), bin: 0 })), ...rng.sample(rng.chance(0.7) ? tricky : co, 3).map((n) => ({ text: String(n), bin: 1 }))];
  return sortItem(ctx, 'Подреди числата в кутиите.', ['прости числа', 'съставни числа'], cards, 'Простото число има точно два делителя: 1 и самото число. Съставното има повече.');
}
function primeTF(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 100;
  if (rng.chance(0.25)) {
    return pickTFRow(ctx, [
      ['1 е просто число.', false, '1 има само един делител. То не е нито просто, нито съставно.'],
      ['2 е единственото четно просто число.', true, 'Всяко друго четно число се дели на 2 — то има поне три делителя.'],
      ['Всяко нечетно число е просто.', false, '9 е нечетно, но 9 = 3 · 3.'],
      ['Всяко просто число е нечетно.', false, '2 е просто и четно.'],
      ['Простото число има точно два делителя.', true, '1 и самото число.'],
    ]);
  }
  const n = rng.chance(0.5) ? rng.pick(TRICKY.filter((x) => x <= max)) : rng.pick(Array.from({ length: max - 1 }, (_, i) => i + 2).filter(isPrime)), ask = rng.chance(0.5);
  return tf(ctx, `${n} е ${ask ? 'просто' : 'съставно'} число.`, isPrime(n) === ask, { explain: isPrime(n) ? `${n} се дели само на 1 и на ${n}.` : `${whyComposite(n)}, затова е съставно.` });
}
function primeFacts(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 100;
  if (rng.chance(0.6)) {
    const m = rint(rng, 8, max - 10);
    let p = m + 1;
    while (!isPrime(p)) p++;
    const ws = []; for (let k = m + 1; k < p; k++) if (k % 2) ws.push(k);
    return nItem(ctx, { answer: p, wrongs: ws, hint: (w) => `${whyComposite(w)} — то е съставно.`, question: `Кое е най-малкото просто число, по-голямо от ${m}?`,
      key: `nextp:${m}`, explain: `${p} се дели само на 1 и на себе си.` });
  }
  const a = rint(rng, 1, Math.max(1, max - 20)), b = a + rint(rng, 8, 20), list = [];
  for (let k = a; k <= b; k++) if (isPrime(k)) list.push(k);
  return nItem(ctx, { answer: list.length, wrongs: [list.length + 1, list.length - 1], hint: 'Провери всяко число: дели ли се на 2, на 3, на 5, на 7?',
    question: `Колко прости числа има от ${a} до ${b} (включително)?`, key: `cntp:${a}:${b}`, explain: list.length ? `Това са ${list.join(', ')}.` : 'Няма нито едно.' });
}

function composite(rng, max, minFactors = 3) {
  for (let t = 0; t < 80; t++) {
    const n = rint(rng, 12, max), f = factor(n);
    if (f.reduce((s, [, e]) => s + e, 0) >= minFactors && f.every(([p]) => p <= 13)) return n;
  }
  return null;
}
function factHidden(ctx) {
  const n = composite(ctx.rng, P(ctx).max || 200);
  if (!n) return null;
  const f = factor(n), ones = f.map((x, i) => (x[1] === 1 ? i : -1)).filter((i) => i >= 0);
  let display, ans;
  if (ones.length) {
    const i = ctx.rng.pick(ones); ans = f[i][0];
    display = `${n} = ${f.map(([p, e], j) => (j === i ? '_' : e > 1 ? `${p}${sup(e)}` : p)).join(' · ')}`;
  } else {
    const flat = f.flatMap(([p, e]) => Array(e).fill(p)), i = ctx.rng.int(flat.length); ans = flat[i];
    display = `${n} = ${flat.map((p, j) => (j === i ? '_' : p)).join(' · ')}`;
  }
  return nItem(ctx, { answer: ans, wrongs: [ans * 2, ans + 1], hint: 'Търсим прост множител.', question: 'Кой прост множител липсва?', display,
    key: `fh:${display}`, explain: `${n} = ${factText(f)}.` });
}
function factWrong(rng, n) {
  const f = factor(n), k = rng.int(3);
  if (k === 0) { const g = f.map(([p, e]) => [p, e]), i = rng.int(g.length); g[i][1] += rng.chance(0.5) || g[i][1] === 1 ? 1 : -1; return factText(g.filter(([, e]) => e > 0)); }
  if (k === 1 && f.length > 1) { const g = f.map(([p, e]) => [p, e]); [g[0][1], g[1][1]] = [g[1][1], g[0][1]]; const t = factText(g); return t === factText(f) ? null : t; }
  const g = f.map(([p, e]) => [p, e]), i = rng.int(g.length); g[i][0] = g[i][0] === 2 ? 3 : g[i][0] - (g[i][0] === 3 ? 1 : 2); return isPrime(g[i][0]) ? factText(g) : null;
}
function factTF(ctx) {
  const rng = ctx.rng, n = composite(rng, P(ctx).max || 200);
  if (!n) return null;
  const f = factor(n);
  if (rng.chance(0.2)) {
    const a = divisors(n).find((x) => x > 3 && !isPrime(x) && n / x > 1);
    if (a) return tf(ctx, `Разложението на ${n} на прости множители е ${a} · ${n / a}.`, false, { explain: `${a} не е просто число. ${n} = ${factText(f)}.` });
  }
  const w = factWrong(rng, n), ok = !w || rng.chance(0.5);
  return tf(ctx, `${n} = ${ok ? factText(f) : w}`, ok, { explain: `${n} = ${factText(f)}.` });
}
function factHunt(ctx) {
  return hunt(ctx, () => {
    const n = composite(ctx.rng, P(ctx).max || 200), w = n && factWrong(ctx.rng, n);
    return w ? { text: `${n} = ${factText(factor(n))}`, wrong: `${n} = ${w}` } : null;
  }, 3);
}
function powCore(ctx) {
  const rng = ctx.rng, b = rint(rng, 2, 10), e = b <= 3 ? rint(rng, 2, 5) : b <= 5 ? rint(rng, 2, 3) : 2;
  if (rng.chance(0.3)) {
    const c = rint(rng, 2, 9), v = b ** e * c;
    if (v > 2000) return null;
    return { expr: `${b}${sup(e)} · ${c}`, value: v, wrongs: [b * e * c, (b * c) ** e], hint: 'Първо степента, после умножението.', key: `pw:${b}:${e}:${c}`,
      explain: `${b}${sup(e)} = ${Array(e).fill(b).join(' · ')} = ${b ** e}; ${b ** e} · ${c} = ${v}.` };
  }
  return { expr: `${b}${sup(e)}`, value: b ** e, wrongs: [b * e, e ** b], hint: (w) => (w === b * e ? `${b}${sup(e)} не е ${b} · ${e}.` : 'Основата е долу, показателят — горе.'),
    key: `pw:${b}:${e}`, explain: `${b}${sup(e)} = ${Array(e).fill(b).join(' · ')} = ${b ** e}.` };
}
function powCompare(ctx) {
  const rng = ctx.rng, a = rint(rng, 2, 5), e = rint(rng, 2, 4), b = rng.chance(0.5) ? e : rint(rng, 2, 5), f = rng.chance(0.5) ? a : rint(rng, 2, 4);
  if (a === b && e === f) return null;
  return compareItem(ctx, `${a}${sup(e)}`, `${b}${sup(f)}`, a ** e, b ** f, `${a}^${e}:${b}^${f}`, `${a}${sup(e)} = ${a ** e}, ${b}${sup(f)} = ${b ** f}.`);
}

function gcdPair(rng, max) {
  for (let t = 0; t < 60; t++) {
    const g = rng.chance(0.15) ? 1 : rint(rng, 2, 15), x = rint(rng, 1, 9), y = rint(rng, 2, 9);
    if (x === y || gcd(x, y) !== 1 || g * Math.max(x, y) > max || g * Math.min(x, y) < 4) continue;
    return [g * x, g * y];
  }
  return null;
}
function gcdCore(ctx) {
  const p = gcdPair(ctx.rng, P(ctx).max || 100);
  if (!p) return null;
  const [a, b] = p, g = gcd(a, b), common = divisors(g);
  return { expr: `НОД(${a}, ${b})`, value: g, wrongs: [...common.slice(0, -1), lcm(a, b), Math.min(a, b)], key: `gcd:${a}:${b}`,
    hint: (w) => (w === lcm(a, b) ? 'Това е НОК. Търсим най-големия общ делител.' : w < g ? 'Това е общ делител, но има и по-голям.' : 'Това число не дели и двете.'),
    explain: `${a} = ${factText(factor(a))}, ${b} = ${factText(factor(b))}. Общите делители са ${common.join(', ')}; най-големият е ${g}.${g === 1 ? ` ${a} и ${b} са взаимно прости.` : ''}` };
}
function gcdTF(ctx) {
  if (ctx.rng.chance(0.3)) {
    const p = gcdPair(ctx.rng, P(ctx).max || 100);
    if (!p) return null;
    const [a, b] = p, g = gcd(a, b);
    return tf(ctx, `${a} и ${b} са взаимно прости числа.`, g === 1, { explain: g === 1 ? `НОД(${a}, ${b}) = 1.` : `И двете се делят на ${g}.` });
  }
  return asTF(gcdCore)(ctx);
}
function gcdProblem(ctx) {
  const p = gcdPair(ctx.rng, P(ctx).max || 100);
  if (!p || gcd(...p) < 2) return null;
  const [a, b] = p, g = gcd(a, b), k = ctx.rng.int(2);
  const question = k ? `Имаме ${a} химикалки и ${b} тетрадки. Искаме да ги разпределим в еднакви пакети, без да остане нищо. Най-много колко пакета можем да направим?`
    : `Две ленти са дълги ${a} cm и ${b} cm. Разрязваме ги на парчета с еднаква дължина, без да остане нищо. Колко сантиметра е най-дългото възможно парче?`;
  return nItem(ctx, { answer: g, wrongs: [lcm(a, b), ...divisors(g).slice(1, -1)], hint: (w) => (w === lcm(a, b) ? 'Търсим общ делител, а не общо кратно.' : 'Има и по-голям общ делител.'),
    question, unit: k ? undefined : 'cm', key: `gcdp:${k}:${a}:${b}`, explain: `Търсим НОД(${a}, ${b}) = ${g}.` });
}

function lcmTriple(rng, max) {
  for (let t = 0; t < 60; t++) {
    const three = rng.chance(0.3), xs = uniq(Array.from({ length: three ? 3 : 2 }, () => rint(rng, 2, max)));
    if (xs.length < (three ? 3 : 2)) continue;
    const L = xs.reduce(lcm);
    if (L <= 360 && !xs.includes(L)) return xs;
  }
  return null;
}
function lcmCore(ctx) {
  const xs = lcmTriple(ctx.rng, P(ctx).max || 30);
  if (!xs) return null;
  const L = xs.reduce(lcm), prod = xs.reduce((s, x) => s * x, 1);
  return { expr: `НОК(${xs.join(', ')})`, value: L, wrongs: [prod, xs.reduce(gcd), L * 2], key: `lcm:${xs.join(':')}`,
    hint: (w) => (w === prod ? 'Произведението е общо кратно, но не винаги най-малкото.' : w < Math.max(...xs) ? 'Това е делител, а търсим кратно.' : 'Има по-малко общо кратно.'),
    explain: `${xs.map((x) => `${x} = ${factText(factor(x))}`).join(', ')}. НОК = ${factText(factor(L))} = ${L}.` };
}
function lcmProblem(ctx) {
  const xs = lcmTriple(ctx.rng, Math.min(P(ctx).max || 30, 30));
  if (!xs || xs.length !== 2) return null;
  const [a, b] = xs, L = lcm(a, b), k = ctx.rng.int(2);
  const question = k ? `Два автобуса тръгват заедно от спирката. Първият тръгва отново на всеки ${a} минути, вторият — на всеки ${b} минути. След колко минути пак ще тръгнат заедно?`
    : `Кой е най-малкият брой бонбони, които можем да разделим поравно и между ${a} деца, и между ${b} деца, без да остане нищо?`;
  return nItem(ctx, { answer: L, wrongs: [a * b, gcd(a, b)], hint: (w) => (w === a * b ? 'Това е общо кратно, но има и по-малко.' : 'Търсим общо кратно, а не делител.'),
    question, unit: k ? 'min' : undefined, key: `lcmp:${k}:${a}:${b}`, explain: `Търсим НОК(${a}, ${b}) = ${L}.` });
}

// --- логика ---
const divs = (n, d) => n % d === 0;
const S = (n, d, neg = false) => `${n} ${neg ? 'не се дели' : 'се дели'} на ${d}`;
const IFS = [
  ['Ако едно число се дели на 6, то се дели на 3.', true, '6 = 2 · 3: всяко кратно на 6 е кратно и на 3.'],
  ['Ако едно число се дели на 3, то се дели на 6.', false, 'Например 9 се дели на 3, но не се дели на 6.'],
  ['Ако едно число се дели на 10, то се дели на 5.', true, 'Завършва на 0 — значи се дели на 5.'],
  ['Ако едно число се дели на 5, то се дели на 10.', false, 'Например 15 се дели на 5, но не на 10.'],
  ['Ако едно число се дели на 2, то се дели на 4.', false, 'Например 6 се дели на 2, но не на 4.'],
  ['Ако едно число се дели на 4, то се дели на 2.', true, '4 = 2 · 2.'],
  ['Ако едно число се дели на 9, то се дели на 3.', true, '9 = 3 · 3.'],
  ['Ако едно число завършва на 0, то се дели на 2 и на 5.', true, 'Последната цифра 0 е четна и е 0.'],
  ['Ако сборът от цифрите на едно число се дели на 3, то числото се дели на 3.', true, 'Това е признакът за делимост на 3.'],
  ['Ако едно число завършва на 3, то се дели на 3.', false, 'Например 13 не се дели на 3.'],
];
function statement(rng, max) {
  const n = rint(rng, 10, max), d1 = rng.pick([2, 3, 4, 5, 6, 9, 10]), d2 = rng.pick([2, 3, 4, 5, 6, 9, 10].filter((d) => d !== d1)), k = rng.int(4);
  const why = (d) => `${n} : ${d} = ${Math.floor(n / d)}${n % d ? ` (ост. ${n % d})` : ''}`;
  if (k === 0) return [`${S(n, d1)} и на ${d2}.`, divs(n, d1) && divs(n, d2), `„и“ е вярно, когато и двете са верни. ${why(d1)}; ${why(d2)}.`];
  if (k === 1) return [`${S(n, d1)} или на ${d2}.`, divs(n, d1) || divs(n, d2), `„или“ е вярно, когато поне едното е вярно. ${why(d1)}; ${why(d2)}.`];
  if (k === 2) return [`${S(n, d1, true)}.`, !divs(n, d1), `${why(d1)}.`];
  return rng.pick(IFS);
}
const logicTF = (ctx) => { const [s, ok, why] = statement(ctx.rng, P(ctx).max || 100); return tf(ctx, s, ok, { explain: why }); };
function logicSort(ctx) {
  const cards = [];
  for (let t = 0; t < 40 && cards.length < 5; t++) {
    const [s, ok] = statement(ctx.rng, P(ctx).max || 100);
    if (!cards.some((c) => c.text === s)) cards.push({ text: s, bin: ok ? 0 : 1 });
  }
  return sortItem(ctx, 'Кои съждения са верни?', ['вярно', 'невярно'], cards, '„и“ — трябва и двете да са верни; „или“ — поне едното; „не“ обръща верността.');
}
function negation(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 100;
  if (rng.chance(0.5)) {
    const a = rint(rng, 2, max), b = rint(rng, 2, max), [rel, neg, w1, w2] = rng.pick([['<', '≥', '>', '≤'], ['>', '≤', '<', '≥'], ['≤', '>', '≥', '<'], ['≥', '<', '≤', '>']]);
    return choice(rng, `${a} ${neg} ${b}`, [`${a} ${w1} ${b}`, `${a} ${w2} ${b}`], { question: 'Кое е отрицанието на съждението?', display: `${a} ${rel} ${b}`, key: `neg:${a}${rel}${b}`,
      explain: `Отрицанието на „${a} ${rel} ${b}“ е вярно точно когато то е невярно: ${a} ${neg} ${b}.` });
  }
  const n = rint(rng, 10, max), d = rng.pick([2, 3, 4, 5, 6, 7, 9]), neg = rng.chance(0.4);
  return choice(rng, `${S(n, d, !neg)}`, [`${S(d, n, !neg)}`, `${S(n, d + 1, neg)}`, `${S(n, d * 2, !neg)}`], { question: 'Кое е отрицанието на съждението?', display: `${S(n, d, neg)}`,
    key: `negd:${n}:${d}:${neg}`, explain: `Отрицанието казва точно обратното: „${S(n, d, !neg)}“.` });
}

// =====================================================================================================================
// 2. Обикновени дроби
// =====================================================================================================================
function partsChoice(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx).filter((x) => x <= 12)), n = rint(rng, 1, d - 1);
  const wrongs = uniq([ft(d - n, d), ft(n, d - n), ft(d, n)]).filter((w) => w !== ft(n, d)).slice(0, 3);
  return choice(rng, ft(n, d), wrongs, { question: 'Каква част от фигурата е оцветена?', figure: fraction(d, n, d <= 8 && rng.chance(0.6) ? 'circle' : 'bar'), key: `parts:${n}/${d}`,
    explain: `Фигурата е разделена на ${d} равни части (знаменател), оцветени са ${n} (числител): ${ft(n, d)}.` });
}
function meaningSort(ctx) {
  const rng = ctx.rng, cards = [];
  for (let t = 0; t < 60 && cards.length < 6; t++) {
    const d = rng.pick(dens(ctx)), proper = cards.filter((c) => c.bin === 0).length < 3, n = proper ? rint(rng, 1, d - 1) : rint(rng, d, 3 * d);
    if (!cards.some((c) => c.text === ft(n, d))) cards.push({ text: ft(n, d), bin: proper ? 0 : 1 });
  }
  return sortItem(ctx, 'Подреди дробите в кутиите.', ['правилни дроби', 'неправилни дроби'], cards, 'Правилната дроб има числител, по-малък от знаменателя. Неправилната — по-голям или равен.');
}
function meaningTF(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx)), n = rint(rng, 1, 2 * d), k = rng.int(4);
  if (k === 0) { const ask = rng.chance(0.5); const shown = ask ? n : d; return tf(ctx, `В дробта ${ft(n, d)} числителят е ${shown}.`, shown === n || n === d, { explain: `Числителят е над чертата (${n}), знаменателят — под нея (${d}).` }); }
  if (k === 1) { const ask = rng.chance(0.5); const shown = ask ? d : n; return tf(ctx, `В дробта ${ft(n, d)} знаменателят е ${shown}.`, shown === d || n === d, { explain: `Знаменателят е под чертата: ${d}.` }); }
  if (k === 2) { const ask = rng.chance(0.5); return tf(ctx, `${ft(n, d)} е ${ask ? 'правилна' : 'неправилна'} дроб.`, (n < d) === ask, { explain: n < d ? `${n} < ${d}: правилна дроб, по-малка от 1.` : `${n} ≥ ${d}: неправилна дроб, поне 1.` }); }
  const m = rng.pick([d, d + 1, d - 1]);
  return tf(ctx, `${ft(m, d)} = 1`, m === d, { explain: m === d ? 'Числителят и знаменателят са равни — това е цялото.' : `За да е 1, числителят трябва да е ${d}.` });
}
function fracPoint(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx).filter((x) => x <= 10)), k = rng.chance(0.4) ? 2 : 1, n = rint(rng, 1, k * d - 1);
  if (n === d) return null;
  const marks = Array.from({ length: k + 1 }, (_, i) => ({ v: i * d, text: String(i) }));
  const right = ft(n, d), wrongs = uniq([ft(n, k * d), ft(n + 1, d), ft(n - 1, d), ft(d, n), ft(n, d + 1)]).filter((w) => w !== right && !w.startsWith('0/') && w !== ft(n, k * d === d ? -1 : k * d));
  if (wrongs.length < 2) return null;
  return choice(rng, right, rng.shuffle(wrongs).slice(0, 3), { question: 'Коя дроб е отбелязана на числовия лъч?', figure: numberLine({ from: 0, to: k * d, step: 1, marks, point: n }), key: `fpt:${n}/${d}:${k}`,
    explain: `Отсечката от 0 до 1 е разделена на ${d} равни части. Точката е на ${n}-тото деление: ${right}${n > d ? ` = ${fs([n, d])}` : ''}.` });
}

function mixedHidden(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx)), w = rint(rng, 1, P(ctx).max || 5), r = rint(rng, 1, d - 1), a = w * d + r;
  if (gcd(r, d) > 1) return null;
  if (rng.chance(0.5)) {
    return nItem(ctx, { answer: w, wrongs: [w + 1, w - 1, r], hint: `Колко пъти ${d} се съдържа в ${a}?`, question: 'Запиши неправилната дроб като смесено число. Колко е цялата част?',
      display: `${ft(a, d)} = _${NB}${r}/${d}`, key: `mxw:${a}/${d}`, explain: `${a} : ${d} = ${w} (ост. ${r}), затова ${ft(a, d)} = ${mx(w, r, d)}.` });
  }
  return nItem(ctx, { answer: a, wrongs: [w * d, w * r + d, w + r], hint: (x) => (x === w * d ? 'Не забравяй да прибавиш числителя.' : `Умножи цялата част по знаменателя и прибави числителя: ${w} · ${d} + ${r}.`),
    question: 'Запиши смесеното число като неправилна дроб. Колко е числителят?', display: `${mx(w, r, d)} = _/${d}`, key: `mxa:${w}:${r}/${d}`,
    explain: `${w} · ${d} + ${r} = ${a}, затова ${mx(w, r, d)} = ${ft(a, d)}.` });
}
function mixedPair(rng, ctx) {
  let d, r;
  do { d = rng.pick(dens(ctx)); r = rint(rng, 1, d - 1); } while (gcd(r, d) > 1);
  const w = rint(rng, 1, P(ctx).max || 5), a = w * d + r;
  const wrongs = [mx(w + 1, r, d), mx(w, d - r, d), mx(Math.floor(a / 10) || w + 2, a % 10 || r, d), mx(w, r, a)].filter((x) => x !== mx(w, r, d));
  return { left: ft(a, d), right: mx(w, r, d), wrongs, why: `${a} : ${d} = ${w} (ост. ${r}).` };
}
function mixedTF(ctx) {
  const p = mixedPair(ctx.rng, ctx), ok = ctx.rng.chance(0.5), flip = ctx.rng.chance(0.5), r = ok ? p.right : ctx.rng.pick(p.wrongs);
  return tf(ctx, flip ? `${r} = ${p.left}` : `${p.left} = ${r}`, ok, { explain: `${p.why} ${p.left} = ${p.right}.` });
}
function mixedHunt(ctx) {
  return hunt(ctx, () => { const p = mixedPair(ctx.rng, ctx); return { text: `${p.left} = ${p.right}`, wrong: `${p.left} = ${ctx.rng.pick(p.wrongs)}` }; }, 3);
}
function mixedPoint(ctx) {
  const rng = ctx.rng, d = rng.pick([2, 3, 4, 5].filter((x) => dens(ctx).includes(x))), n = rint(rng, d + 1, 3 * d - 1);
  if (n % d === 0 || gcd(n % d, d) > 1) return null;
  const w = Math.floor(n / d), r = n % d, right = mx(w, r, d);
  const wrongs = uniq([mx(w + 1, r, d), mx(w, r + 1 < d ? r + 1 : r - 1, d), mx(w, r, d + 1), mx(r, w, d)]).filter((x) => x !== right && !/^0/.test(x));
  return choice(rng, right, rng.shuffle(wrongs).slice(0, 3), { question: 'Кое число е отбелязано на числовия лъч?',
    figure: numberLine({ from: 0, to: 3 * d, step: 1, marks: [0, 1, 2, 3].map((i) => ({ v: i * d, text: String(i) })), point: n }), key: `mxp:${n}/${d}`,
    explain: `Всяка единица е разделена на ${d} части. Точката е ${w} цели и още ${r} части: ${right} = ${ft(n, d)}.` });
}

function reduceHidden(ctx) {
  const rng = ctx.rng, b = rng.pick(dens(ctx).filter((x) => x > 2)), a = rint(rng, 1, b - 1), k = rint(rng, 2, P(ctx).max || 6);
  if (gcd(a, b) !== 1) return null;
  if (rng.chance(0.5)) {
    return nItem(ctx, { answer: a * k, wrongs: [a + (b * k - b), a, a * k + 1], hint: (x) => (x === a + b * k - b ? 'Не прибавяме, а умножаваме числителя и знаменателя с едно и също число.' : `Знаменателят е умножен по ${k}. Умножи и числителя.`),
      question: 'Разшири дробта.', display: `${ft(a, b)} = _/${b * k}`, key: `rx:${a}/${b}:${k}`, explain: `${b} · ${k} = ${b * k}, значи и ${a} · ${k} = ${a * k}.` });
  }
  return nItem(ctx, { answer: b, wrongs: [b * k - (a * k - a), b * k, b + 1], hint: (x) => (x === b * k - (a * k - a) ? 'Не изваждаме, а делим числителя и знаменателя на едно и също число.' : `Числителят е разделен на ${k}. Раздели и знаменателя.`),
    question: 'Съкрати дробта.', display: `${ft(a * k, b * k)} = ${a}/_`, key: `rr:${a}/${b}:${k}`, explain: `${a * k} : ${k} = ${a}, затова и ${b * k} : ${k} = ${b}.` });
}
function reducible(rng, ctx) {
  const b = rng.pick(dens(ctx).filter((x) => x > 2)), a = rint(rng, 1, b - 1), k = rint(rng, 2, P(ctx).max || 6);
  return gcd(a, b) === 1 ? [a * k, b * k, a, b, k] : null;
}
function reduceTF(ctx) {
  const rng = ctx.rng, r = reducible(rng, ctx);
  if (!r) return null;
  const [A, B, a, b] = r;
  if (rng.chance(0.3)) { const irr = rng.chance(0.5); return tf(ctx, `${irr ? ft(a, b) : ft(A, B)} е несъкратима дроб.`, irr, { explain: irr ? `НОД(${a}, ${b}) = 1.` : `${A} и ${B} се делят на ${gcd(A, B)}.` }); }
  const ok = rng.chance(0.5), d = rint(rng, 1, Math.min(A, B) - 1), shown = ok ? ft(a, b) : ft(A - d, B - d);
  if (!ok && (A - d) * b === a * (B - d)) return null;
  return tf(ctx, `${ft(A, B)} = ${shown}`, ok, { explain: `Делим числителя и знаменателя на ${gcd(A, B)}: ${ft(A, B)} = ${ft(a, b)}. Изваждането на едно и също число променя дробта.` });
}
function reduceSort(ctx) {
  const rng = ctx.rng, cards = [];
  for (let t = 0; t < 80 && cards.length < 6; t++) {
    const red = cards.filter((c) => c.bin === 0).length < 3, d = rint(rng, 4, 30), n = rint(rng, 2, d - 1), g = gcd(n, d);
    if ((g > 1) === red && !cards.some((c) => c.text === ft(n, d))) cards.push({ text: ft(n, d), bin: red ? 0 : 1 });
  }
  return sortItem(ctx, 'Подреди дробите в кутиите.', ['съкратими дроби', 'несъкратими дроби'], cards, 'Съкратима е дробта, когато числителят и знаменателят имат общ делител, по-голям от 1.');
}
function reduceChoice(ctx) {
  const rng = ctx.rng, r = reducible(rng, ctx);
  if (!r) return null;
  const [A, B, a, b, k] = r, part = divisors(k).filter((x) => x > 1 && x < k).map((x) => ft(A / x, B / x));
  const wrongs = uniq([...part, ft(A - 1, B - 1), ft(b, a), ft(a, b * 2), ft(A / k, B)]).filter((w) => w !== ft(a, b) && !w.startsWith('0/'));
  return choice(rng, ft(a, b), rng.shuffle(wrongs).slice(0, 3), { question: 'Съкрати дробта докрай.', display: `${ft(A, B)} = _`, key: `rc:${A}/${B}`,
    explain: `НОД(${A}, ${B}) = ${gcd(A, B)}. ${A} : ${gcd(A, B)} = ${a}, ${B} : ${gcd(A, B)} = ${b}.` });
}

function denPair(rng, ctx) {
  for (let t = 0; t < 40; t++) {
    const [b, d] = rng.sample(dens(ctx), 2), a = rint(rng, 1, b - 1), c = rint(rng, 1, d - 1);
    if (gcd(a, b) === 1 && gcd(c, d) === 1 && b !== d) return [a, b, c, d, lcm(b, d)];
  }
  return null;
}
function commonFacts(ctx) {
  const p = denPair(ctx.rng, ctx);
  if (!p) return null;
  const [a, b, c, d, L] = p;
  return nItem(ctx, { answer: L, wrongs: [b * d, b + d, Math.max(b, d)], hint: (x) => (x === b * d ? 'Това е общ знаменател, но има и по-малък.' : x === b + d ? 'Не събираме знаменателите — търсим общо кратно.' : `${x} не се дели и на ${b}, и на ${d}.`),
    question: `Кой е най-малкият общ знаменател на ${ft(a, b)} и ${ft(c, d)}?`, key: `cd:${b}:${d}`, explain: `Най-малкият общ знаменател е НОК(${b}, ${d}) = ${L}.` });
}
function commonHidden(ctx) {
  const p = denPair(ctx.rng, ctx);
  if (!p) return null;
  const [a, b, c, d, L] = p, first = ctx.rng.chance(0.5), [x, y] = first ? [a, b] : [c, d];
  return nItem(ctx, { answer: x * (L / y), wrongs: [x, x + L - y], hint: `Знаменателят ${y} е умножен по ${L / y}. Умножи и числителя.`, question: `Приведи ${ft(a, b)} и ${ft(c, d)} под общ знаменател ${L}.`,
    display: `${ft(x, y)} = _/${L}`, key: `ch:${a}/${b}:${c}/${d}:${first}`, explain: `${L} : ${y} = ${L / y} (допълнителен множител); ${x} · ${L / y} = ${x * (L / y)}.` });
}
function commonTF(ctx) {
  const p = denPair(ctx.rng, ctx);
  if (!p) return null;
  const [a, b, c, d, L] = p, ok = ctx.rng.chance(0.5), x = a * (L / b), y = c * (L / d), wy = ok ? y : ctx.rng.pick([c, y + 1, c + L - d].filter((v) => v !== y));
  return tf(ctx, `${ft(a, b)} и ${ft(c, d)} под общ знаменател са ${ft(x, L)} и ${ft(wy, L)}.`, ok, { explain: `${ft(a, b)} = ${ft(x, L)}, ${ft(c, d)} = ${ft(y, L)}.` });
}
function commonHunt(ctx) {
  return hunt(ctx, () => {
    const p = denPair(ctx.rng, ctx);
    if (!p) return null;
    const [a, b, , , L] = p, k = L / b;
    return k > 1 ? { text: `${ft(a, b)} = ${ft(a * k, L)}`, wrong: `${ft(a, b)} = ${ft(ctx.rng.chance(0.5) ? a : a + L - b, L)}` } : null;
  }, 3);
}

function fracCmp(ctx) {
  const rng = ctx.rng, k = rng.int(3);
  let a, b, c, d;
  if (k === 0) { b = d = rng.pick(dens(ctx)); a = rint(rng, 1, 2 * b); c = rint(rng, 1, 2 * b); }
  else if (k === 1) { a = c = rint(rng, 1, 7); [b, d] = rng.sample(dens(ctx), 2); }
  else { const p = denPair(rng, ctx); if (!p) return null; [a, b, c, d] = p; }
  const L = lcm(b, d), why = k === 0 ? 'При равни знаменатели по-голяма е дробта с по-голям числител.'
    : k === 1 ? 'При равни числители по-голяма е дробта с по-малък знаменател (частите са по-големи).'
      : `Под общ знаменател: ${ft(a * (L / b), L)} и ${ft(c * (L / d), L)}.`;
  return compareItem(ctx, ft(a, b), ft(c, d), a / b, c / d, `${a}/${b}:${c}/${d}`, why);
}
function fracSet(rng, ctx, n = 4) {
  const out = [];
  for (let t = 0; t < 60 && out.length < n; t++) {
    const d = rng.pick(dens(ctx)), a = rint(rng, 1, Math.floor(1.5 * d));
    if (gcd(a, d) === 1 && !out.some(([x, y]) => x * d === a * y)) out.push([a, d]);
  }
  return out.length === n ? out : null;
}
function fracOrder(ctx) {
  const s = fracSet(ctx.rng, ctx);
  if (!s) return null;
  const up = s.slice().sort((x, y) => fv(x) - fv(y)).map(([a, b]) => ft(a, b));
  return orderItem(ctx, 'Подреди дробите от най-малката до най-голямата.', up, 'Приведи дробите под общ знаменател и сравни числителите.');
}
function cmpTF(ctx) {
  const s = fracSet(ctx.rng, ctx, 2);
  if (!s) return null;
  const [[a, b], [c, d]] = s, gt = ctx.rng.chance(0.5), L = lcm(b, d);
  return tf(ctx, `${ft(a, b)} ${gt ? '>' : '<'} ${ft(c, d)}`, gt ? a / b > c / d : a / b < c / d, { explain: `${ft(a, b)} = ${ft(a * (L / b), L)}, ${ft(c, d)} = ${ft(c * (L / d), L)}.` });
}

function fracAddsubCore(ctx) {
  const rng = ctx.rng, k = rng.int(5), max = P(ctx).max || 3;
  if (k === 0) {   // same denominator
    const d = rng.pick(dens(ctx)), a = rint(rng, 1, d - 1), b = rint(rng, 1, d - 1), plus = rng.chance(0.5) || a <= b;
    const [x, y] = plus ? [a, b] : [Math.max(a, b), Math.min(a, b)];
    const v = F(plus ? x + y : x - y, d);
    return { expr: `${ft(x, d)} ${plus ? '+' : '−'} ${ft(y, d)}`, value: v, wrongs: plus ? [F(x + y, 2 * d)] : [F(x - y, 1)], key: `fas:${x}${plus}${y}/${d}`,
      hint: 'Знаменателят остава същият — събираме (изваждаме) само числителите.', explain: `${ft(x, d)} ${plus ? '+' : '−'} ${ft(y, d)} = ${ft(plus ? x + y : x - y, d)}${fs(v) !== ft(plus ? x + y : x - y, d) ? ` = ${fs(v)}` : ''}.` };
  }
  if (k <= 2) {   // different denominators
    const p = denPair(rng, ctx);
    if (!p) return null;
    let [a, b, c, d, L] = p;
    const plus = k === 1 || a / b === c / d;
    if (!plus && a / b < c / d) [a, b, c, d] = [c, d, a, b];
    const v = plus ? fadd([a, b], [c, d]) : fsub([a, b], [c, d]), x = a * (L / b), y = c * (L / d);
    const wr = plus ? [F(a + c, b + d), F(a + c, L), F(x + y, L * 2)] : [F(Math.abs(a - c), Math.abs(b - d) || 1), F(Math.abs(a - c), L)];
    return { expr: `${ft(a, b)} ${plus ? '+' : '−'} ${ft(c, d)}`, value: v, wrongs: wr, key: `fad:${a}/${b}${plus}${c}/${d}`,
      hint: 'Първо приведи дробите под общ знаменател. Знаменателите не се събират.', explain: `${ft(x, L)} ${plus ? '+' : '−'} ${ft(y, L)} = ${ft(plus ? x + y : x - y, L)}${fs(v) !== ft(plus ? x + y : x - y, L) ? ` = ${fs(v)}` : ''}.` };
  }
  if (k === 3) {   // mixed numbers, same denominator
    const d = rng.pick(dens(ctx).filter((x) => x <= 8)), w1 = rint(rng, 1, max), w2 = rint(rng, 1, max), a = rint(rng, 1, d - 1), b = rint(rng, 1, d - 1);
    if (gcd(a, d) > 1 || gcd(b, d) > 1) return null;
    const plus = rng.chance(0.5) || w1 * d + a <= w2 * d + b;
    const A = [w1 * d + a, d], B = [w2 * d + b, d];
    const [X, Y, xs, ys] = plus || fv(A) > fv(B) ? [A, B, mx(w1, a, d), mx(w2, b, d)] : [B, A, mx(w2, b, d), mx(w1, a, d)];
    const v = plus ? fadd(X, Y) : fsub(X, Y), wx = Math.floor(X[0] / d), wy = Math.floor(Y[0] / d), rx = X[0] % d, ry = Y[0] % d;
    const wr = plus ? [F((wx + wy) * d + ((rx + ry) % d), d), F((wx + wy) * (2 * d) + rx + ry, 2 * d)] : [F((wx - wy) * d + Math.abs(rx - ry), d)];
    return { expr: `${xs} ${plus ? '+' : '−'} ${ys}`, value: v, wrongs: wr, key: `fam:${xs}${plus}${ys}`,
      hint: plus ? 'Събери отделно целите части и дробните части. Ако дробта стане неправилна, превърни я в цяло.' : 'Ако дробната част на умаляемото е по-малка, вземи 1 цяло от цялата част.',
      explain: `${xs} ${plus ? '+' : '−'} ${ys} = ${ft(X[0], d)} ${plus ? '+' : '−'} ${ft(Y[0], d)} = ${ft(plus ? X[0] + Y[0] : X[0] - Y[0], d)} = ${fs(v)}.` };
  }
  const d = rng.pick(dens(ctx)), w = rint(rng, 1, max), a = rint(rng, 1, d - 1), v = F(w * d - a, d);   // whole minus a fraction
  return { expr: `${w} − ${ft(a, d)}`, value: v, wrongs: [F((w - 1) * d + a, d), F(w * d + d - a, d), F(Math.abs(w - a), d)], key: `faw:${w}-${a}/${d}`,
    hint: `Запиши ${w} като дроб със знаменател ${d}: ${ft(w * d, d)}.`, explain: `${w} = ${ft(w * d, d)}; ${ft(w * d, d)} − ${ft(a, d)} = ${ft(w * d - a, d)} = ${fs(v)}.` };
}
function fracAddsubHidden(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx)), a = rint(rng, 1, d - 1), c = rint(rng, a + 1, 2 * d), plus = rng.chance(0.5);
  if (plus) return nItem(ctx, { answer: c - a, wrongs: [c + a], hint: 'Търсим неизвестно събираемо: извади.', question: 'Кой числител липсва?', display: `_/${d} + ${ft(a, d)} = ${ft(c, d)}`, key: `fah:+${a}:${c}/${d}`, explain: `${c} − ${a} = ${c - a}: ${ft(c - a, d)} + ${ft(a, d)} = ${ft(c, d)}.` });
  return nItem(ctx, { answer: c - a, wrongs: [c + a], hint: 'Умалителят е умаляемото минус разликата.', question: 'Кой числител липсва?', display: `${ft(c, d)} − _/${d} = ${ft(a, d)}`, key: `fah:-${a}:${c}/${d}`, explain: `${c} − ${a} = ${c - a}: ${ft(c, d)} − ${ft(c - a, d)} = ${ft(a, d)}.` });
}

function fracMuldivCore(ctx) {
  const rng = ctx.rng, D = dens(ctx), k = rng.int(5), pick = () => { for (;;) { const d = rng.pick(D), n = rint(rng, 1, d - 1); if (gcd(n, d) === 1) return [n, d]; } };
  const [a, b] = pick(), [c, d] = pick();
  if (k === 0) { const v = fmul([a, b], [c, d]); return { expr: `${ft(a, b)} · ${ft(c, d)}`, value: v, wrongs: [F(a * d, b * c), F(a * c, b + d), F(a + c, b * d)], key: `fm:${a}/${b}*${c}/${d}`,
    hint: 'Умножаваме числител по числител и знаменател по знаменател.', explain: `${ft(a, b)} · ${ft(c, d)} = ${ft(a * c, b * d)}${fs(v) !== ft(a * c, b * d) ? ` = ${fs(v)}` : ''}.` }; }
  if (k === 1) { const n = rint(rng, 2, P(ctx).max || 9), v = fmul([n, 1], [a, b]); return { expr: `${n} · ${ft(a, b)}`, value: v, wrongs: [F(a, n * b), F(n * a, b * n * n), F(n + a, b)], key: `fn:${n}*${a}/${b}`,
    hint: 'Умножаваме само числителя по цялото число.', explain: `${n} · ${ft(a, b)} = ${ft(n * a, b)}${fs(v) !== ft(n * a, b) ? ` = ${fs(v)}` : ''}.` }; }
  if (k === 2) { const v = fdiv([a, b], [c, d]); return { expr: `${ft(a, b)} : ${ft(c, d)}`, value: v, wrongs: [F(a * c, b * d), F(b * c, a * d)], key: `fd:${a}/${b}:${c}/${d}`,
    hint: 'Делим, като умножим по реципрочното число на делителя.', explain: `${ft(a, b)} : ${ft(c, d)} = ${ft(a, b)} · ${ft(d, c)} = ${ft(a * d, b * c)}${fs(v) !== ft(a * d, b * c) ? ` = ${fs(v)}` : ''}.` }; }
  if (k === 3) { const n = rint(rng, 2, P(ctx).max || 9), v = F(a, b * n); return { expr: `${ft(a, b)} : ${n}`, value: v, wrongs: [F(a * n, b), F(n, a * b)], key: `fdn:${a}/${b}:${n}`,
    hint: `Делим на ${n} — умножаваме по ${ft(1, n)}.`, explain: `${ft(a, b)} : ${n} = ${ft(a, b)} · ${ft(1, n)} = ${fs(v)}.` }; }
  const n = rint(rng, 2, P(ctx).max || 9), v = fdiv([n, 1], [a, b]);   // n : a/b
  return { expr: `${n} : ${ft(a, b)}`, value: v, wrongs: [F(n * a, b), F(a, n * b)], key: `fnd:${n}:${a}/${b}`,
    hint: 'Умножи по реципрочното число на делителя.', explain: `${n} : ${ft(a, b)} = ${n} · ${ft(b, a)} = ${ft(n * b, a)}${fs(v) !== ft(n * b, a) ? ` = ${fs(v)}` : ''}.` };
}
function reciprocal(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx)), a = rint(rng, 1, 2 * d);
  if (gcd(a, d) !== 1 || a === d) return null;
  const right = ft(d, a), wrongs = uniq([ft(a, d), ft(d - a > 0 ? d - a : a + 1, d), ft(1, a * d)]).filter((w) => w !== right);
  return choice(rng, right, wrongs, { question: `Кое е реципрочното число на ${ft(a, d)}?`, key: `rcp:${a}/${d}`, explain: `${ft(a, d)} · ${ft(d, a)} = 1: разменяме числителя и знаменателя.` });
}

/** Two more wrong values next to a fraction: one part more, a bigger denominator. */
const nearF = ([n, d]) => [F(n + 1, d), F(n, d + 1)];
function fracExprCore(ctx) {
  const c = fracExprRaw(ctx);
  return c && { ...c, wrongs: [...c.wrongs, ...nearF(c.value)] };
}
function fracExprRaw(ctx) {
  const rng = ctx.rng, D = dens(ctx), pick = () => { const d = rng.pick(D); return F(rint(rng, 1, d - 1), d); }, T = ([a, b]) => (b === 1 ? String(a) : ft(a, b));
  const x = pick(), y = pick(), z = pick(), k = rng.int(4);
  if (k === 0) { const v = fadd(x, fmul(y, z)), w = fmul(fadd(x, y), z); return { expr: `${T(x)} + ${T(y)} · ${T(z)}`, value: v, wrongs: [w], hint: 'Първо умножението.', key: `fe0:${T(x)}+${T(y)}*${T(z)}`, explain: `${T(y)} · ${T(z)} = ${fs(fmul(y, z))}; ${T(x)} + ${fs(fmul(y, z))} = ${fs(v)}.` }; }
  if (k === 1) { const v = fmul(fadd(x, y), z), w = fadd(x, fmul(y, z)); return { expr: `(${T(x)} + ${T(y)}) · ${T(z)}`, value: v, wrongs: [w], hint: 'Първо скобите.', key: `fe1:${T(x)}+${T(y)}*${T(z)}`, explain: `${T(x)} + ${T(y)} = ${fs(fadd(x, y))}; ${fs(fadd(x, y))} · ${T(z)} = ${fs(v)}.` }; }
  if (k === 2) {
    const q = fdiv(x, y);
    if (fv(q) <= fv(z)) return null;
    const v = fsub(q, z), w = fdiv(x, fsub(y, z));
    return { expr: `${T(x)} : ${T(y)} − ${T(z)}`, value: v, wrongs: fv(y) > fv(z) ? [w] : [fmul(x, y)], hint: 'Първо делението.', key: `fe2:${T(x)}:${T(y)}-${T(z)}`, explain: `${T(x)} : ${T(y)} = ${fs(q)}; ${fs(q)} − ${T(z)} = ${fs(v)}.` };
  }
  const n = rint(rng, 2, 12), [a, b] = x, c = rint(rng, 1, b - 1);   // rational: a/b · n + c/b · n = (a + c)/b · n
  if (b < 3 || gcd(c, b) > 1) return null;
  const v = fmul(F(a + c, b), [n, 1]);
  return { expr: `${ft(a, b)} · ${n} + ${ft(c, b)} · ${n}`, value: v, wrongs: [fmul(F(a + c, 2 * b), [n, 1]), F((a + c) * n, b * n)], hint: 'Изнеси общия множител пред скоби.', key: `fe3:${a}/${b}+${c}*${n}`,
    explain: `= (${ft(a, b)} + ${ft(c, b)}) · ${n} = ${fs(F(a + c, b))} · ${n} = ${fs(v)}.` };
}

function fracUnknownCore(ctx) {
  const rng = ctx.rng, D = dens(ctx), pick = () => { const d = rng.pick(D); return F(rint(rng, 1, d - 1), d); }, T = ([a, b]) => (b === 1 ? String(a) : ft(a, b));
  const x = pick(), p = pick(), k = rng.int(4);
  if (k === 0) { const q = fadd(x, p); return { expr: `x + ${T(p)} = ${T(q)}, x`, value: x, wrongs: [fadd(q, p)], key: `fu0:${T(p)}:${T(q)}`, hint: 'Неизвестното събираемо = сборът минус другото събираемо.', explain: `x = ${T(q)} − ${T(p)} = ${fs(x)}.` }; }
  if (k === 1) { const q = fsub(fadd(x, p), p); const qq = fsub(x, p); if (fv(qq) <= 0) return null; return { expr: `x − ${T(p)} = ${T(qq)}, x`, value: x, wrongs: [fsub(qq, p)].filter((w) => w[0] > 0), key: `fu1:${T(p)}:${T(qq)}`, hint: 'Неизвестното умаляемо = разликата плюс умалителя.', explain: `x = ${T(qq)} + ${T(p)} = ${fs(q)}.` }; }
  if (k === 2) { const q = fmul(p, x); return { expr: `${T(p)} · x = ${T(q)}, x`, value: x, wrongs: [fmul(q, p)], key: `fu2:${T(p)}:${T(q)}`, hint: 'Неизвестният множител = произведението : другия множител.', explain: `x = ${T(q)} : ${T(p)} = ${fs(x)}.` }; }
  const q = fdiv(x, p);
  return { expr: `x : ${T(p)} = ${T(q)}, x`, value: x, wrongs: [fdiv(q, p)], key: `fu3:${T(p)}:${T(q)}`, hint: 'Неизвестното делимо = частното · делителя.', explain: `x = ${T(q)} · ${T(p)} = ${fs(x)}.` };
}

function partCore(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx)), a = rint(rng, 1, d - 1), max = P(ctx).max || 200, m = rint(rng, 1, Math.max(1, Math.floor(max / d))), T = m * d;
  if (gcd(a, d) !== 1) return null;
  if (rng.chance(0.65)) return { expr: `${ft(a, d)} от ${T}`, value: (T / d) * a, wrongs: [T / d, T * a, T - (T / d) * a], key: `pt:${a}/${d}:${T}`,
    hint: (w) => (w === T / d ? `Това е ${ft(1, d)} от числото. Умножи и по ${a}.` : 'Делим на знаменателя и умножаваме по числителя.'), explain: `${T} : ${d} = ${T / d}; ${T / d} · ${a} = ${(T / d) * a}.` };
  const part = (T / d) * a;
  return { expr: `${ft(a, d)} от числото е ${part}. Числото`, value: T, wrongs: [part / a, (part * a) / d, part * d], key: `ptr:${a}/${d}:${part}`,
    hint: 'Намери първо колко е една част: раздели на числителя. После умножи по знаменателя.', explain: `${part} : ${a} = ${T / d} (една ${d}-та част); ${T / d} · ${d} = ${T}.` };
}
const partFacts = (ctx) => { const c = partCore(ctx); return c && nItem(ctx, { answer: c.value, wrongs: c.wrongs, hint: c.hint, question: `Колко е ${c.expr.includes('Числото') ? 'числото' : c.expr}?`,
  display: c.expr.includes('Числото') ? `${c.expr.replace('. Числото', '')}. Числото е _` : `${c.expr} = _`, key: `ptn:${c.key}`, explain: c.explain }); };
const PART_STORIES = [
  (T, a, d) => [`В класа има ${T} ученици. ${ft(a, d)} от тях са момичета. Колко са момичетата?`, (T / d) * a, ''],
  (T, a, d) => [`Пътят е ${T} km. Изминали сме ${ft(a, d)} от него. Колко километра остават?`, T - (T / d) * a, 'km'],
  (T, a, d) => [`Книгата има ${T} страници. Мария прочете ${ft(a, d)} от тях. Колко страници прочете?`, (T / d) * a, ''],
  (T, a, d) => [`Тетрадка струва ${T} цента. Цената намаля с ${ft(a, d)}. Колко цента струва сега?`, T - (T / d) * a, ''],
  (T, a, d) => [`Иван прочете ${ft(a, d)} от книгата — това са ${(T / d) * a} страници. Колко страници има книгата?`, T, ''],
  (T, a, d) => [`В градината има ${T} дървета. ${ft(a, d)} от тях са ябълки. Колко дървета не са ябълки?`, T - (T / d) * a, ''],
];
function partProblem(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx)), a = rint(rng, 1, d - 1), T = d * rint(rng, 2, Math.max(2, Math.floor((P(ctx).max || 200) / d)));
  if (gcd(a, d) !== 1) return null;
  const k = rng.int(PART_STORIES.length), [question, answer, unit] = PART_STORIES[k](T, a, d), one = T / d, part = one * a;
  return nItem(ctx, { answer, wrongs: [one, part, T - part, T * a].filter((w) => w !== answer), hint: 'Една част е цялото, разделено на знаменателя. Прочети пак какво питат.',
    question, unit: unit || undefined, key: `pp:${k}:${T}:${a}/${d}`, explain: `${ft(1, d)} от ${T} е ${one}; ${ft(a, d)} от ${T} е ${part}.${answer !== part ? ` Отговорът е ${answer}.` : ''}` });
}
function partFig(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx).filter((x) => x <= 10)), a = rint(rng, 1, d - 1), T = d * rint(rng, 2, 12);
  return nItem(ctx, { answer: (T / d) * a, wrongs: [T / d, T - (T / d) * a], hint: 'Колко е една част? Колко части са оцветени?', question: `Цялата лента е ${T}. Колко е оцветената част?`,
    figure: fraction(d, a, 'bar'), key: `pf:${a}/${d}:${T}`, explain: `Лентата е ${d} равни части по ${T / d}. Оцветени са ${a}: ${T / d} · ${a} = ${(T / d) * a}.` });
}

// =====================================================================================================================
// 3. Десетични дроби
// =====================================================================================================================
const DG = (ctx) => P(ctx).digits || 2;

function decPoint(ctx) {
  const rng = ctx.rng, w = rint(rng, 0, Math.min(P(ctx).max || 20, 20)), k = rint(rng, 1, 9), v = clean(w + k / 10);
  return nItem(ctx, { answer: v, wrongs: [clean(w + k / 100), clean(w + 1 - k / 10), k], hint: (x) => (x === clean(w + k / 100) ? 'Всяко деление е една десета (0,1), не една стотна.' : 'Преброй деленията от числото вляво.'),
    question: 'Коя десетична дроб е отбелязана?', figure: numberLine({ from: 0, to: 10, step: 1, marks: [{ v: 0, text: String(w) }, { v: 10, text: String(w + 1) }], point: k }),
    key: `dpt:${w}:${k}`, explain: `От ${w} до ${w + 1} има 10 деления по 0,1. Точката е на ${k}-тото: ${dn(v)}.` });
}
function decTrapPair(rng, ctx) {
  const max = Math.min(P(ctx).max || 100, 100), k = rng.int(5), w = rint(rng, 0, max);
  if (k === 0) { const a = rint(rng, 1, 9), b = rint(rng, 10, 99); return [clean(w + a / 10), clean(w + b / 100)]; }       // 3,5 и 3,45
  if (k === 1) { const a = rint(rng, 1, 9); return [clean(w + a / 10), clean(w + a / 10)]; }                                  // 0,7 и 0,70
  if (k === 2) { const a = rint(rng, 1, 9); return [clean(w + a / 100), clean(w + a / 10)]; }                                 // 2,08 и 2,8
  return [decimal(rng, max, DG(ctx)), decimal(rng, max, DG(ctx))];
}
function decCmp(ctx) {
  const rng = ctx.rng, [x, y] = decTrapPair(rng, ctx), pad = rng.chance(0.5) && places(x) === places(y) && x === y;
  const left = dn(x), right = pad ? `${dn(y)}0` : dn(y);
  return compareItem(ctx, left, right, x, y, `${left}:${right}`, 'Сравняваме цялата част, после десетите, после стотните … Нулите в края не променят числото.');
}
function decOrder(ctx) {
  const rng = ctx.rng, max = Math.min(P(ctx).max || 100, 30), w = rint(rng, 0, max), set = new Set();
  for (let t = 0; t < 40 && set.size < 4; t++) set.add(rng.chance(0.6) ? clean(w + rint(rng, 1, 99) / (rng.chance(0.5) ? 10 : 100)) : decimal(rng, max, DG(ctx)));
  const xs = [...set].filter((x) => x * 100 === Math.round(x * 100) || DG(ctx) > 2);
  if (xs.length < 4) return null;
  const up = rng.chance(0.6);
  return orderItem(ctx, up ? 'Подреди числата от най-малкото до най-голямото.' : 'Подреди числата от най-голямото до най-малкото.', xs.sort((a, b) => (up ? a - b : b - a)).map(dn),
    'Сравняваме цялата част, после десетите, после стотните. По-дългият запис не значи по-голямо число.');
}
const PLACE_NAMES = ['десетите', 'стотните', 'хилядните'];
function decTF(ctx) {
  const rng = ctx.rng, k = rng.int(3);
  if (k === 0) {
    const x = decimal(rng, P(ctx).max || 100, Math.max(2, DG(ctx)), 2), s = String(x).split('.')[1], i = rng.int(s.length), ask = rng.chance(0.5) ? s[i] : String((Number(s[i]) + rint(rng, 1, 8)) % 10);
    return tf(ctx, `В ${dn(x)} цифрата на ${PLACE_NAMES[i]} е ${ask}.`, s[i] === ask, { explain: `След запетаята: ${s.split('').map((c, j) => `${c} ${PLACE_NAMES[j]}`).join(', ')}.` });
  }
  if (k === 1) { const a = rint(rng, 1, 9), w = rint(rng, 0, 20); return pickTFRow(ctx, [[`${w},${a} = ${w},${a}0`, true, 'Нулите в края на дробната част не променят числото.'], [`${w},0${a} = ${w},${a}`, false, `В ${w},0${a} цифрата ${a} е на стотните, а в ${w},${a} — на десетите.`], [`${w},${a} = ${w},0${a}`, false, `В ${w},${a} цифрата ${a} е на десетите, а в ${w},0${a} — на стотните.`]]); }
  const [x, y] = decTrapPair(rng, ctx), gt = rng.chance(0.5);
  if (x === y) return null;
  return tf(ctx, `${dn(x)} ${gt ? '>' : '<'} ${dn(y)}`, gt ? x > y : x < y, { explain: 'Сравняваме цялата част, после десетите, после стотните.' });
}
function decBuild(ctx) {
  const rng = ctx.rng, w = rint(rng, 0, Math.min(P(ctx).max || 100, 100)), k = rng.int(3);
  if (k === 0) {
    const i = rint(rng, 1, Math.min(3, DG(ctx))), a = rint(rng, 1, 9), v = clean(w + a / 10 ** i), word = ['', 'десети', 'стотни', 'хилядни'][i];
    return nItem(ctx, { answer: v, wrongs: [clean(w + a / 10), clean(w + a / 100)].filter((x) => x !== v), hint: `${word[0].toUpperCase()}${word.slice(1)} са ${i}-рата цифра след запетаята.`, question: `Запиши с десетична дроб: ${w} цели и ${a} ${word}.`,
      key: `db0:${w}:${a}:${i}`, explain: `${w} цели и ${a} ${word} = ${dn(v)}.` });
  }
  if (k === 1) {
    const s = rng.pick([10, 100, 1000].filter((x) => x <= 10 ** DG(ctx))), n = rint(rng, 1, 3 * s - 1);
    if (n % 10 === 0) return null;
    return nItem(ctx, { answer: clean(n / s), wrongs: [clean(n / (s * 10)), clean(n / (s / 10))], hint: `Знаменателят ${s} има ${String(s).length - 1} нули — толкова цифри след запетаята.`,
      question: 'Запиши с десетична дроб.', display: `${ft(n, s)} = _`, key: `db1:${n}/${s}`, explain: `${ft(n, s)} = ${dn(n / s)}.` });
  }
  const a = rint(rng, 1, 9), b = rint(rng, 1, 9), v = clean(w + a / 10 + b / 100);
  return nItem(ctx, { answer: v, wrongs: [clean(w + a / 100 + b / 10), clean(w + a + b)], hint: 'Десетите са първата цифра след запетаята, стотните — втората.', question: 'Колко е?', display: `${w} + ${dn(a / 10)} + ${dn(b / 100)} = _`,
    key: `db2:${w}:${a}:${b}`, explain: `${w} цели, ${a} десети и ${b} стотни: ${dn(v)}.` });
}

function roundTo(x, i) { const s = 10 ** i; return clean(Math.round(clean(x * s) + 1e-9) / s); }
function roundFacts(ctx) {
  const rng = ctx.rng, x = decimal(rng, P(ctx).max || 100, Math.max(2, DG(ctx)), 2), i = rng.int(Math.min(places(x), 3)), r = roundTo(x, i);
  if (places(x) <= i) return null;
  const trunc = clean(Math.floor(clean(x * 10 ** i)) / 10 ** i), up = clean(trunc + 1 / 10 ** i);
  return nItem(ctx, { answer: r, wrongs: [trunc, up, roundTo(x, i + 1)].filter((w) => w !== r), hint: (w) => (w === trunc || w === up ? 'Гледай първата цифра, която махаш: 0–4 — оставяме, 5–9 — увеличаваме.' : 'До коя цифра закръгляме?'),
    question: `Закръгли до ${['цели', 'десети', 'стотни'][i]}.`, display: `${dn(x)} ≈ _`, key: `rnd:${x}:${i}`,
    explain: `Първата махната цифра е ${String(x).split('.')[1][i]}: ${Number(String(x).split('.')[1][i]) >= 5 ? 'увеличаваме' : 'оставяме'}. ${dn(x)} ≈ ${dn(r)}.` });
}
function roundTF(ctx) {
  const rng = ctx.rng, x = decimal(rng, P(ctx).max || 100, Math.max(2, DG(ctx)), 2), i = rng.int(Math.min(places(x), 2)), r = roundTo(x, i);
  const trunc = clean(Math.floor(clean(x * 10 ** i)) / 10 ** i), shown = rng.chance(0.5) ? r : rng.pick(uniq([trunc, clean(trunc + 1 / 10 ** i)]).filter((w) => w !== r).concat([r]));
  return tf(ctx, `${dn(x)} ≈ ${dn(shown)} (закръглено до ${['цели', 'десети', 'стотни'][i]})`, shown === r, { explain: `${dn(x)} ≈ ${dn(r)}.` });
}
function roundSort(ctx) {
  const rng = ctx.rng, a = rint(rng, 1, Math.min(P(ctx).max || 50, 50)), cards = [];
  for (let t = 0; t < 60 && cards.length < 6; t++) {
    const x = clean(a - 0.5 + rint(rng, 0, 199) / 100);
    if (Number.isInteger(x) || x >= a + 1.5 || x < a - 0.5) continue;
    if (!cards.some((c) => c.text === dn(x))) cards.push({ text: dn(x), bin: Math.round(x + 1e-9) === a ? 0 : 1 });
  }
  return sortItem(ctx, 'Закръгли до цели и подреди.', [`≈ ${a}`, `≈ ${a + 1}`], cards, 'Гледаме десетите: 0–4 — цялата част остава, 5–9 — увеличаваме я с 1.');
}

function decAddsubCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 100, dg = DG(ctx);
  let a = decimal(rng, max, dg), b = rng.chance(0.2) ? rint(rng, 1, 20) : decimal(rng, Math.floor(max / 2), dg);
  const plus = rng.chance(0.5);
  if (!plus && b > a) [a, b] = [b, a];
  if (!plus && a === b) return null;
  const v = clean(plus ? a + b : a - b), pa = places(a), pb = places(b), pm = Math.max(pa, pb);
  const wr = [];
  if (pa !== pb) {   // the digits aligned to the right, as if there were no commas
    const ia = Math.round(a * 10 ** pa), ib = Math.round(b * 10 ** pb), m = plus ? ia + ib : ia - ib;
    if (m > 0) wr.push(clean(m / 10 ** pm));
  }
  wr.push(clean(v + 1 / 10 ** pm), clean(v - 1 / 10 ** Math.max(1, pm - 1)), clean(v + 1));
  return { expr: `${dn(a)} ${plus ? '+' : '−'} ${dn(b)}`, value: v, wrongs: wr, key: `das:${a}${plus}${b}`, decimal: true,
    hint: (w) => (w === wr[0] && pa !== pb ? 'Подреди числата запетая под запетая: десети под десети, стотни под стотни.' : 'Провери преминаването през десетицата.'),
    explain: `Пишем запетая под запетая: ${dn(a)} ${plus ? '+' : '−'} ${dn(b)} = ${dn(v)}.` };
}
function decAddsubHidden(ctx) {
  const c = decAddsubCore(ctx);
  if (!c) return null;
  const [l, r] = c.expr.split(/ [+−] /), plus = c.expr.includes('+'), a = Number(l.replace(',', '.').replace(/\s/g, '')), b = Number(r.replace(',', '.').replace(/\s/g, ''));
  if (ctx.rng.chance(0.5)) return nItem(ctx, { answer: a, wrongs: [clean(plus ? c.value + b : c.value - b)], hint: plus ? 'Неизвестното събираемо: сборът минус другото събираемо.' : 'Неизвестното умаляемо: разликата плюс умалителя.',
    question: 'Кое число липсва?', display: `_ ${plus ? '+' : '−'} ${r} = ${dn(c.value)}`, key: `dah:${c.key}:0`, explain: `${plus ? `${dn(c.value)} − ${r}` : `${dn(c.value)} + ${r}`} = ${l}.` });
  return nItem(ctx, { answer: b, wrongs: [clean(plus ? c.value + a : c.value + a)], hint: plus ? 'Неизвестното събираемо: сборът минус другото събираемо.' : 'Неизвестният умалител: умаляемото минус разликата.',
    question: 'Кое число липсва?', display: `${l} ${plus ? '+' : '−'} _ = ${dn(c.value)}`, key: `dah:${c.key}:1`, explain: `${plus ? `${dn(c.value)} − ${l}` : `${l} − ${dn(c.value)}`} = ${r}.` });
}

function decMuldivCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 50, k = rng.int(7);
  if (k <= 1) {   // × or : 10, 100, 1000
    const s = rng.pick([10, 100, 1000]), x = decimal(rng, max, 2), mul = k === 0, v = clean(mul ? x * s : x / s), z = String(s).length - 1;
    return { expr: `${dn(x)} ${mul ? '·' : ':'} ${num(s)}`, value: v, wrongs: [clean(mul ? x / s : x * s), clean(mul ? x * s * 10 : x / s / 10), clean(mul ? x * s / 10 : x / s * 10)], key: `dm10:${x}${mul}${s}`,
      hint: `${mul ? 'Умножаваме' : 'Делим'} на ${num(s)} — местим запетаята с ${z} ${z === 1 ? 'място' : 'места'} ${mul ? 'надясно' : 'наляво'}.`, explain: `${dn(x)} ${mul ? '·' : ':'} ${num(s)} = ${dn(v)}: запетаята се мести с ${z} ${mul ? 'надясно' : 'наляво'}.` };
  }
  if (k === 2) { const x = decimal(rng, Math.floor(max / 5), 2), n = rint(rng, 2, 9), v = clean(x * n); return { expr: `${dn(x)} · ${n}`, value: v, wrongs: [clean(v * 10), clean(v / 10), clean(x + n)], key: `dmn:${x}*${n}`,
    hint: 'След запетаята в произведението има толкова цифри, колкото в множителя.', explain: `${dn(x)} · ${n} = ${dn(v)}.` }; }
  if (k === 3) { const a = rint(rng, 1, 9), b = rint(rng, 1, 9), w = rint(rng, 0, 3), x = clean(w + a / 10), y = clean(b / 10), v = clean(x * y);
    return { expr: `${dn(x)} · ${dn(y)}`, value: v, wrongs: [clean(v * 10), clean(v * 100)], key: `dmd:${x}*${y}`,
      hint: 'Двата множителя имат общо две цифри след запетаята — и произведението има две.', explain: `${Math.round(x * 10)} · ${b} = ${Math.round(v * 100)}; две цифри след запетаята: ${dn(v)}.` }; }
  if (k === 4) { const n = rint(rng, 2, 9), q = decimal(rng, Math.floor(max / 5), 1), x = clean(q * n); return { expr: `${dn(x)} : ${n}`, value: q, wrongs: [clean(q * 10), clean(q / 10)], key: `ddn:${x}:${n}`,
    hint: 'Когато в делението стигнеш запетаята на делимото, сложи запетая и в частното.', explain: `${dn(x)} : ${n} = ${dn(q)}, защото ${dn(q)} · ${n} = ${dn(x)}.` }; }
  if (k === 5) { const y = clean(rint(rng, 1, 9) / 10), q = rint(rng, 2, 40), x = clean(q * y); if (!Number.isInteger(x)) return null; return { expr: `${dn(x)} : ${dn(y)}`, value: q, wrongs: [clean(q / 10), clean(q / 100)], key: `did:${x}:${y}`,
    hint: 'Умножи делимото и делителя по 10, за да делиш на цяло число.', explain: `${dn(x)} : ${dn(y)} = ${dn(x * 10)} : ${dn(y * 10)} = ${q}.` }; }
  const y = clean(rint(rng, 11, 25) / 10), q = clean(rint(rng, 2, 30) / 10), x = clean(q * y);
  if (places(x) > 3) return null;
  return { expr: `${dn(x)} : ${dn(y)}`, value: q, wrongs: [clean(q * 10), clean(q / 10)], key: `ddd:${x}:${y}`,
    hint: 'Премести запетаята в делимото и в делителя с толкова места, че делителят да стане цяло число.', explain: `${dn(x)} : ${dn(y)} = ${dn(x * 10)} : ${dn(y * 10)} = ${dn(q)}.` };
}
function decMuldivHidden(ctx) {
  const rng = ctx.rng, s = rng.pick([10, 100, 1000]), x = decimal(rng, P(ctx).max || 50, 2), mul = rng.chance(0.5), v = clean(mul ? x * s : x / s);
  if (rng.chance(0.5)) return nItem(ctx, { answer: s, wrongs: [s * 10, s / 10].filter((w) => w >= 10), hint: 'С колко места се е преместила запетаята?', question: 'С кое число е умножено или разделено?', display: `${dn(x)} ${mul ? '·' : ':'} _ = ${dn(v)}`,
    key: `dmh:${x}${mul}${s}`, explain: `Запетаята се е преместила с ${String(s).length - 1} ${mul ? 'надясно' : 'наляво'}: ${num(s)}.` });
  return nItem(ctx, { answer: x, wrongs: [clean(mul ? v * s : v / s)], hint: mul ? `Неизвестният множител: раздели на ${num(s)}.` : `Неизвестното делимо: умножи по ${num(s)}.`, question: 'Кое число липсва?',
    display: `_ ${mul ? '·' : ':'} ${num(s)} = ${dn(v)}`, key: `dmh2:${x}${mul}${s}`, explain: `${dn(v)} ${mul ? ':' : '·'} ${num(s)} = ${dn(x)}.` });
}

function decExprCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 20, a = decimal(rng, max, 1), b = decimal(rng, 5, 1), n = rint(rng, 2, 9), k = rng.int(4);
  if (k === 0) { const v = clean(a + b * n), w = clean((a + b) * n); return { expr: `${dn(a)} + ${dn(b)} · ${n}`, value: v, wrongs: [w], hint: 'Първо умножението, после събирането.', key: `de0:${a}:${b}:${n}`, explain: `${dn(b)} · ${n} = ${dn(b * n)}; ${dn(a)} + ${dn(b * n)} = ${dn(v)}.` }; }
  if (k === 1) { const v = clean((a + b) * n), w = clean(a + b * n); return { expr: `(${dn(a)} + ${dn(b)}) · ${n}`, value: v, wrongs: [w], hint: 'Първо скобите.', key: `de1:${a}:${b}:${n}`, explain: `${dn(a)} + ${dn(b)} = ${dn(a + b)}; ${dn(a + b)} · ${n} = ${dn(v)}.` }; }
  if (k === 2) { const q = decimal(rng, 5, 1), x = clean(q * n); if (x <= b || q <= b) return null; const v = clean(x / n - b), w = clean(x / (n - b)); return { expr: `${dn(x)} : ${n} − ${dn(b)}`, value: v, wrongs: n > b ? [w] : [clean(x - b)], hint: 'Първо делението, после изваждането.', key: `de2:${x}:${n}:${b}`, explain: `${dn(x)} : ${n} = ${dn(q)}; ${dn(q)} − ${dn(b)} = ${dn(v)}.` }; }
  const c = clean(10 - b), m = rint(rng, 2, 9);   // rational: b · m + c · m = (b + c) · m = 10 · m
  if (c <= 0) return null;
  return { expr: `${dn(b)} · ${m} + ${dn(c)} · ${m}`, value: 10 * m, wrongs: [clean(b * m + c), clean((b + c) * m * 2)], hint: 'Изнеси общия множител пред скоби.', key: `de3:${b}:${c}:${m}`,
    explain: `= (${dn(b)} + ${dn(c)}) · ${m} = 10 · ${m} = ${10 * m}.` };
}
function decUnknownCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 50, x = decimal(rng, Math.floor(max / 2), DG(ctx)), a = decimal(rng, 10, 1), k = rng.int(5);
  if (k === 0) { const b = clean(x + a); return { expr: `x + ${dn(a)} = ${dn(b)}, x`, value: x, wrongs: [clean(b + a)], key: `du0:${a}:${b}`, hint: 'Неизвестното събираемо = сборът минус другото събираемо.', explain: `x = ${dn(b)} − ${dn(a)} = ${dn(x)}.` }; }
  if (k === 1) { if (x <= a) return null; const b = clean(x - a); return { expr: `x − ${dn(a)} = ${dn(b)}, x`, value: x, wrongs: [clean(b - a)].filter((w) => w > 0), key: `du1:${a}:${b}`, hint: 'Неизвестното умаляемо = разликата плюс умалителя.', explain: `x = ${dn(b)} + ${dn(a)} = ${dn(x)}.` }; }
  if (k === 2) { const A = clean(x + a); return { expr: `${dn(A)} − x = ${dn(a)}, x`, value: x, wrongs: [clean(A + a)], key: `du2:${A}:${a}`, hint: 'Неизвестният умалител = умаляемото минус разликата.', explain: `x = ${dn(A)} − ${dn(a)} = ${dn(x)}.` }; }
  const n = rint(rng, 2, 9), y = clean(rint(rng, 1, 99) / 10);
  if (k === 3) { const b = clean(y * n); return { expr: `x · ${n} = ${dn(b)}, x`, value: y, wrongs: [clean(b * n), clean(b - n)].filter((w) => w > 0), key: `du3:${n}:${b}`, hint: 'Неизвестният множител = произведението : другия множител.', explain: `x = ${dn(b)} : ${n} = ${dn(y)}.` }; }
  const q = clean(y / n);
  if (places(q) > 3) return null;
  return { expr: `x : ${n} = ${dn(q)}, x`, value: y, wrongs: [clean(q / n)], key: `du4:${n}:${q}`, hint: 'Неизвестното делимо = частното · делителя.', explain: `x = ${dn(q)} · ${n} = ${dn(y)}.` };
}

const TERMINATING = (d) => { let m = d; while (m % 2 === 0) m /= 2; while (m % 5 === 0) m /= 5; return m === 1; };
function convFacts(ctx) {
  const rng = ctx.rng, d = rng.pick(dens(ctx).filter(TERMINATING)), n = rint(rng, 1, 2 * d - 1);
  if (gcd(n, d) !== 1) return null;
  const v = clean(n / d), wrong = Number(`${n}.${d}`);
  return nItem(ctx, { answer: v, wrongs: [wrong, clean(d / n)], hint: (w) => (w === wrong ? 'Чертата на дробта значи деление: числителят : знаменателя.' : 'Раздели числителя на знаменателя.'),
    question: 'Запиши като десетична дроб.', display: `${ft(n, d)} = _`, key: `cv:${n}/${d}`, explain: `${n} : ${d} = ${dn(v)}${100 % d === 0 ? ` (${ft(n, d)} = ${ft((n * 100) / d, 100)})` : ''}.` });
}
function convHidden(ctx) {
  const rng = ctx.rng, s = rng.pick([10, 100]), m = rint(rng, 1, s - 1), [a, b] = F(m, s);
  if (b === s) return null;
  if (rng.chance(0.5)) return nItem(ctx, { answer: b, wrongs: [s], hint: 'Съкрати дробта докрай.', question: 'Запиши като несъкратима обикновена дроб. Колко е знаменателят?', display: `${dn(m / s)} = ${a}/_`, key: `cvh:${m}/${s}:d`, explain: `${dn(m / s)} = ${ft(m, s)} = ${ft(a, b)}.` });
  return nItem(ctx, { answer: a, wrongs: [m], hint: 'Съкрати дробта докрай.', question: 'Запиши като несъкратима обикновена дроб. Колко е числителят?', display: `${dn(m / s)} = _/${b}`, key: `cvh:${m}/${s}:n`, explain: `${dn(m / s)} = ${ft(m, s)} = ${ft(a, b)}.` });
}
function convSort(ctx) {
  const rng = ctx.rng, cards = [];
  for (let t = 0; t < 80 && cards.length < 6; t++) {
    const fin = cards.filter((c) => c.bin === 0).length < 3, d = rint(rng, 2, 25), n = rint(rng, 1, d - 1);
    if (gcd(n, d) === 1 && TERMINATING(d) === fin && !cards.some((c) => c.text === ft(n, d))) cards.push({ text: ft(n, d), bin: fin ? 0 : 1 });
  }
  return sortItem(ctx, 'Каква десетична дроб се получава? Подреди.', ['крайна десетична дроб', 'безкрайна периодична дроб'], cards,
    'Несъкратима дроб дава крайна десетична дроб, когато знаменателят ѝ има само прости множители 2 и 5.');
}
const periodic = (n, d) => {   // 1/3 → 0,(3); 1/6 → 0,1(6)
  const w = Math.floor(n / d); let r = n % d; const digits = [], seen = new Map();
  while (r && !seen.has(r)) { seen.set(r, digits.length); r *= 10; digits.push(Math.floor(r / d)); r %= d; }
  if (!r) return `${w},${digits.join('')}`;
  const i = seen.get(r);
  return `${w},${digits.slice(0, i).join('')}(${digits.slice(i).join('')})`;
};
function convTF(ctx) {
  const rng = ctx.rng, d = rng.pick([3, 6, 9, 11, 12, 15]), n = rint(rng, 1, d - 1);
  if (gcd(n, d) !== 1) return null;
  const right = periodic(n, d), digits = right.replace(/[()]/g, '').split(',')[1], wrong = `0,${digits.slice(0, 2)}`, ok = rng.chance(0.5);
  return tf(ctx, `${ft(n, d)} = ${ok ? right : wrong}`, ok, { explain: `${n} : ${d} = ${right}: цифрите в скобите се повтарят безкрайно.` });
}

function pctCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 1000, p = rng.pick([1, 2, 5, 10, 20, 25, 30, 40, 50, 60, 75, 80, 15, 35]), k = rng.int(4);
  const base = rng.pick([20, 40, 50, 60, 80, 100, 120, 150, 200, 240, 300, 400, 500, 600, 800, 1000].filter((b) => b <= max && (b * p) % 100 === 0));
  if (!base) return null;
  const part = (base * p) / 100;
  if (k === 0) return { expr: `${p} % от ${base}`, value: part, wrongs: [base / p, base - part, p], key: `pc0:${p}:${base}`, hint: 'Намери 1 % (раздели на 100) и умножи по процентите.', explain: `1 % от ${base} е ${dn(base / 100)}; ${p} % е ${dn(part)}.` };
  if (k === 1) return { ask: `Колко процента от ${base} е ${part}?`, expr: `${part} от ${base}`, value: p, unit: '%', wrongs: [part, 100 - p, (base / part)], key: `pc1:${part}:${base}`, hint: `Каква част е ${part} от ${base}? Запиши я със знаменател 100.`, explain: `${ft(part, base)} = ${ft(p, 100)} = ${p} %.` };
  if (k === 2) return { ask: `${p} % от едно число е ${part}. Кое е числото?`, expr: `${p} % от числото е ${part}. Числото`, value: base, wrongs: [(part * p) / 100, part * p], key: `pc2:${p}:${part}`, hint: 'Намери 1 % от числото (раздели на процентите) и умножи по 100.', explain: `1 % е ${dn(part / p)}; 100 % е ${dn((part / p) * 100)}.` };
  return { expr: `${p} %`, value: clean(p / 100), wrongs: [clean(p / 10), clean(p / 1000)], key: `pc3:${p}`, hint: '1 % = 0,01 — една стотна.', explain: `${p} % = ${ft(p, 100)} = ${dn(p / 100)}.` };
}
const pctFacts = (ctx) => { const c = pctCore(ctx); if (!c) return null; return nItem(ctx, { answer: c.value, wrongs: c.wrongs, hint: c.hint, unit: c.unit,
  question: c.ask || 'Колко е?', display: c.ask ? undefined : `${c.expr} = _`, key: `pcn:${c.key}`, explain: c.explain }); };
function pctTF(ctx) {
  if (ctx.rng.chance(0.3)) return pickTFRow(ctx, [['1/2 = 50 %', true, '1/2 = 50/100.'], ['1/4 = 25 %', true, '1/4 = 25/100.'], ['1/5 = 15 %', false, '1/5 = 20/100 = 20 %.'],
    ['100 % от едно число е самото число.', true, '100 % = 100/100 = 1.'], ['20 % = 0,02', false, '20 % = 20/100 = 0,2.'], ['3/4 = 75 %', true, '3/4 = 75/100.'], ['1/10 = 1 %', false, '1/10 = 10/100 = 10 %.']]);
  const c = pctCore(ctx);
  if (!c || c.ask) return null;
  return asTF(() => c)(ctx);
}
const PCT_STORIES = [
  (b, p) => [`Обувки струват ${b} €. Цената им намаля с ${p} %. Колко евро струват сега?`, b - (b * p) / 100, '€'],
  (b, p) => [`Колело струва ${b} €. Цената му се повиши с ${p} %. Колко евро струва сега?`, b + (b * p) / 100, '€'],
  (b, p) => [`В училището има ${b} ученици. ${p} % от тях са момчета. Колко са момичетата?`, b - (b * p) / 100, ''],
  (b, p) => [`Яна имаше ${b} €. Похарчи ${p} % от тях за книги. Колко евро похарчи?`, (b * p) / 100, '€'],
  (b, p) => [`От ${b} семена покълнаха ${(b * p) / 100}. Колко процента от семената покълнаха?`, p, '%'],
];
function pctProblem(ctx) {
  const rng = ctx.rng, p = rng.pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75]), b = rng.pick([20, 40, 60, 80, 100, 120, 160, 200, 240, 300, 400, 500, 600].filter((x) => (x * p) % 100 === 0 && x <= (P(ctx).max || 1000)));
  if (!b) return null;
  const k = rng.int(PCT_STORIES.length), [question, answer, unit] = PCT_STORIES[k](b, p), part = (b * p) / 100;
  return nItem(ctx, { answer, wrongs: [part, b - part, b + part, b - p].filter((w) => w !== answer), hint: 'Намери първо колко е 1 % (раздели на 100). Прочети пак какво питат.', question, unit: unit || undefined,
    key: `pcp:${k}:${b}:${p}`, explain: `${p} % от ${b} е ${dn(part)}.${answer !== part ? ` Отговорът е ${dn(answer)}${unit ? ` ${unit}` : ''}.` : ''}` });
}
function pctFig(ctx) {
  const rng = ctx.rng, d = rng.pick([2, 4, 5, 10, 20]), n = rint(rng, 1, d - 1);
  return nItem(ctx, { answer: (100 / d) * n, wrongs: [n, (100 / d)], hint: `Цялото е 100 %. Всяка част е ${100 / d} %.`, question: 'Колко процента от фигурата са оцветени?', unit: '%',
    figure: fraction(d, n, d <= 10 && rng.chance(0.5) ? 'circle' : 'bar'), key: `pcf:${n}/${d}`, explain: `${ft(n, d)} = ${ft((100 / d) * n, 100)} = ${(100 / d) * n} %.` });
}

function speedCore(ctx) {
  const rng = ctx.rng, v = rng.chance(0.5) ? rint(rng, 3, 90) : clean(rint(rng, 30, 200) / 10 + 0.5), t = rng.pick([2, 3, 4, 1.5, 2.5, 0.5, 5, 6]), s = clean(v * t), k = rng.int(4);
  if (s > (P(ctx).max || 120) * 4 || places(s) > 2) return null;
  const who = v <= 6 ? ['Пешеходец', 'пешеходец', 'върви'] : v <= 30 ? ['Колоездач', 'колоездач', 'кара'] : ['Кола', 'кола', 'се движи'];
  if (k === 0) return { question: `${who[0]} ${who[2]} със скорост ${dn(v)} km/h. Колко километра ще измине за ${dn(t)} h?`, value: s, unit: 'km', wrongs: [clean(v / t), clean(v + t)], key: `sp0:${v}:${t}`,
    hint: 'Път = скорост · време.', explain: `${dn(v)} · ${dn(t)} = ${dn(s)} km.`, tfText: `За ${dn(t)} h със скорост ${dn(v)} km/h се изминават ${dn(s)} km.` };
  if (k === 1) return { question: `${v > 30 ? 'Влак' : who[0]} измина ${dn(s)} km за ${dn(t)} h. С каква скорост се е движил?`, value: v, unit: 'km/h', wrongs: [clean(s * t), clean(s - t)], key: `sp1:${s}:${t}`,
    hint: 'Скорост = път : време.', explain: `${dn(s)} : ${dn(t)} = ${dn(v)} km/h.`, tfText: `Който изминава ${dn(s)} km за ${dn(t)} h, се движи със скорост ${dn(v)} km/h.` };
  if (k === 2) return { question: `Разстоянието между две села е ${dn(s)} km. За колко часа ще го измине ${who[1]} със скорост ${dn(v)} km/h?`, value: t, unit: 'h', wrongs: [clean(s * v), clean(v / s)], key: `sp2:${s}:${v}`,
    hint: 'Време = път : скорост.', explain: `${dn(s)} : ${dn(v)} = ${dn(t)} h.`, tfText: `Със скорост ${dn(v)} km/h пътят от ${dn(s)} km се изминава за ${dn(t)} h.` };
  const v2 = rint(rng, 2, 40), S2 = clean((v + v2) * t);
  if (places(S2) > 2) return null;
  return { question: `Две коли тръгват едновременно една срещу друга от два града на разстояние ${dn(S2)} km. Скоростите им са ${dn(v)} km/h и ${v2} km/h. След колко часа ще се срещнат?`, value: t, unit: 'h',
    wrongs: [clean(S2 / v), clean(S2 / Math.abs(v - v2) || 1)], key: `sp3:${S2}:${v}:${v2}`, hint: 'За 1 час двете коли се приближават с толкова километра, колкото е сборът от скоростите им.',
    explain: `За 1 h се приближават с ${dn(v)} + ${v2} = ${dn(v + v2)} km; ${dn(S2)} : ${dn(v + v2)} = ${dn(t)} h.`, tfText: `Две коли на ${dn(S2)} km една от друга, със скорости ${dn(v)} km/h и ${v2} km/h, тръгват една срещу друга. Срещат се след ${dn(t)} h.` };
}
function speedProblem(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.3)) {
    const kg = clean(rint(rng, 3, 30) / 2), pr = clean(rint(rng, 8, 40) / 10), sum = clean(kg * pr);
    if (places(sum) > 2) return null;
    return nItem(ctx, { answer: sum, wrongs: [clean(kg + pr), clean(sum * 10)], hint: 'Цената на всичко = цената на 1 kg · броя килограми.', question: `Купих ${dn(kg)} kg ябълки по ${dn(pr)} € за килограм. Колко евро платих?`, unit: '€',
      key: `buy:${kg}:${pr}`, explain: `${dn(kg)} · ${dn(pr)} = ${dn(sum)} €.` });
  }
  const c = speedCore(ctx);
  return c && nItem(ctx, { answer: c.value, wrongs: c.wrongs, hint: c.hint, question: c.question, unit: c.unit, key: `spn:${c.key}`, explain: c.explain });
}
function speedTF(ctx) {
  const c = speedCore(ctx);
  if (!c) return null;
  const ok = ctx.rng.chance(0.5), w = ctx.rng.pick([clean(c.value + 1), clean(c.value * 2), clean(c.value / 2)].filter((x) => places(x) <= 2 && x !== c.value));
  return tf(ctx, ok ? c.tfText : c.tfText.replace(new RegExp(`${dn(c.value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}( ${c.unit.replace('/', '\\/')})`), `${dn(w)}$1`), ok, { explain: c.explain });
}
function speedHidden(ctx) {
  const rng = ctx.rng, v = rint(rng, 4, 90), t = rng.pick([2, 3, 4, 5, 1.5, 2.5]), s = clean(v * t);
  if (places(s) > 1) return null;
  const k = rng.int(2);
  if (k === 0) return nItem(ctx, { answer: v, wrongs: [clean(s * t)], hint: 'Скорост = път : време.', question: 'Път = скорост · време. Колко е скоростта?', display: `_ km/h · ${dn(t)} h = ${dn(s)} km`, key: `sh0:${s}:${t}`, explain: `${dn(s)} : ${dn(t)} = ${v} km/h.` });
  return nItem(ctx, { answer: t, wrongs: [clean(s * v)], hint: 'Време = път : скорост.', question: 'Път = скорост · време. Колко е времето?', display: `${v} km/h · _ h = ${dn(s)} km`, key: `sh1:${s}:${v}`, explain: `${dn(s)} : ${v} = ${dn(t)} h.` });
}

const DATA = [
  { title: 'Продадени книги', names: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт'], long: ['понеделник', 'вторник', 'сряда', 'четвъртък', 'петък'],
    at: (r) => `${/^[вф]/.test(r.long) ? 'във' : 'в'} ${r.long}`, how: (x) => `Колко книги са продадени ${x}?`, more: (x, y) => `С колко повече книги са продадени ${x}, отколкото ${y}?`,
    total: 'Колко книги са продадени общо?', top: (x) => `Най-много книги са продадени ${x}.`, times: (x, k, y) => `${x[0].toUpperCase()}${x.slice(1)} са продадени ${k} пъти повече книги, отколкото ${y}.` },
  { title: 'Оценки в класа', names: ['2', '3', '4', '5', '6'], long: ['Слаб 2', 'Среден 3', 'Добър 4', 'Много добър 5', 'Отличен 6'],
    at: (r) => `с оценка ${r.long}`, how: (x) => `Колко ученици са ${x}?`, more: (x, y) => `С колко повече са учениците ${x}, отколкото ${y}?`,
    total: 'Колко са учениците общо?', top: (x) => `Най-много ученици са ${x}.`, times: (x, k, y) => `Учениците ${x} са ${k} пъти повече от тези ${y}.` },
  { title: 'Любим спорт', names: ['фут.', 'баск.', 'вол.', 'тенис', 'плув.'], long: ['футбол', 'баскетбол', 'волейбол', 'тенис', 'плуване'],
    at: (r) => `за ${r.long}`, how: (x) => `Колко деца са гласували ${x}?`, more: (x, y) => `С колко повече деца са гласували ${x}, отколкото ${y}?`,
    total: 'Колко деца са гласували общо?', top: (x) => `Най-много деца са гласували ${x}.`, times: (x, k, y) => `Гласувалите ${x} са ${k} пъти повече от гласувалите ${y}.` },
];
function dataSet(ctx) {
  const rng = ctx.rng, D = rng.pick(DATA), max = P(ctx).max || 50, step = max > 30 ? 5 : 2, n = rint(rng, 4, 5);
  const vals = uniq(Array.from({ length: 12 }, () => step * rint(rng, 1, Math.floor(max / step)))).slice(0, n);
  if (vals.length < n) return null;
  const rows = vals.map((v, i) => ({ name: D.names[i], long: D.long[i], v }));
  return { D, rows, step, key: `${D.title}:${vals.join(',')}` };
}
const chartOf = (ds) => barChart(ds.rows.map((r) => ({ name: r.name, v: r.v })), ds.step);
function chartRead(ctx) {
  const ds = dataSet(ctx);
  if (!ds) return null;
  const { D, rows, step } = ds, rng = ctx.rng, [x, y] = rng.sample(rows, 2), k = rng.int(3), figure = chartOf(ds);
  if (k === 0) return nItem(ctx, { answer: x.v, wrongs: [y.v, x.v + step, x.v - step], hint: 'Намери стълбчето и виж до коя линия стига.', question: `${D.title}. ${D.how(D.at(x))}`, figure, key: `ch0:${ds.key}:${x.name}`, explain: `Стълбчето ${D.at(x)} стига до ${x.v}.` });
  if (k === 1) { const hi = x.v > y.v ? x : y, lo = hi === x ? y : x; return nItem(ctx, { answer: hi.v - lo.v, wrongs: [hi.v + lo.v, hi.v], hint: 'Намери двете стойности и ги извади.', question: `${D.title}. ${D.more(D.at(hi), D.at(lo))}`, figure, key: `ch1:${ds.key}:${hi.name}:${lo.name}`, explain: `${hi.v} − ${lo.v} = ${hi.v - lo.v}.` }); }
  const tot = rows.reduce((s2, r) => s2 + r.v, 0);
  return nItem(ctx, { answer: tot, wrongs: [tot - rows[0].v, Math.max(...rows.map((r) => r.v))], hint: 'Събери стойностите на всички стълбчета.', question: `${D.title}. ${D.total}`, figure, key: `ch2:${ds.key}`, explain: `${rows.map((r) => r.v).join(' + ')} = ${tot}.` });
}
function chartTF(ctx) {
  const ds = dataSet(ctx);
  if (!ds) return null;
  const { D, rows } = ds, rng = ctx.rng, top = rows.reduce((a2, b2) => (b2.v > a2.v ? b2 : a2)), r = rng.pick(rows), figure = chartOf(ds);
  if (rng.chance(0.5)) return tf(ctx, `${D.title}. ${D.top(D.at(r))}`, r === top, { figure, explain: `Най-високото стълбче е ${D.at(top)} (${top.v}).` });
  const [x, y] = rng.sample(rows, 2), k = y.v * 2 === x.v || rng.chance(0.5) ? 2 : 3, ok = x.v === k * y.v;
  return tf(ctx, `${D.title}. ${D.times(D.at(x), k, D.at(y))}`, ok, { figure, explain: `${D.at(y)}: ${y.v}; ${k} · ${y.v} = ${k * y.v}${ok ? '.' : `, а ${D.at(x)} са ${x.v}.`}` });
}
function chartOrder(ctx) {
  const ds = dataSet(ctx);
  if (!ds) return null;
  const it = orderItem(ctx, `${ds.D.title}: подреди от най-голямата до най-малката стойност.`, ds.rows.slice().sort((a2, b2) => b2.v - a2.v).map((r) => r.long), 'Сравни височините на стълбчетата.');
  return it && { ...it, figure: chartOf(ds) };
}
function tableFacts(ctx) {
  const ds = dataSet(ctx);
  if (!ds) return null;
  const { D, rows } = ds, rng = ctx.rng, tot = rows.reduce((s2, r) => s2 + r.v, 0), figure = table([D.title, ...rows.map((r) => r.name)], [['брой', ...rows.map((r) => r.v)]]);
  if (rng.chance(0.5)) {
    const [x, y] = rng.sample(rows, 2), hi = x.v >= y.v ? x : y, lo = hi === x ? y : x;
    if (hi.v === lo.v) return null;
    return nItem(ctx, { answer: hi.v - lo.v, wrongs: [hi.v + lo.v], hint: 'Намери двете числа в таблицата и ги извади.', question: D.more(D.at(hi), D.at(lo)), figure, key: `tb0:${ds.key}:${hi.name}:${lo.name}`, explain: `${hi.v} − ${lo.v} = ${hi.v - lo.v}.` });
  }
  return nItem(ctx, { answer: tot, wrongs: [tot - rows[0].v], hint: 'Събери всички числа от таблицата.', question: D.total, figure, key: `tb1:${ds.key}`, explain: `${rows.map((r) => r.v).join(' + ')} = ${tot}.` });
}

// =====================================================================================================================
// 4. Основни геометрични фигури
// =====================================================================================================================
const RECT = ['A', 'B', 'C', 'D'];
function linesTF(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.4)) {
    const a = rint(rng, 1, P(ctx).max || 12), b = rint(rng, 1, P(ctx).max || 12), other = rng.chance(0.5), right = other ? a + b : Math.abs(a - b), shown = rng.chance(0.5) ? right : other ? Math.abs(a - b) : a + b;
    if (a === b && !other) return null;
    return tf(ctx, `Правите a, b и c са успоредни. Разстоянието от a до b е ${a} cm, от b до c е ${b} cm, като ${other ? 'a и c са от двете страни на b' : 'a и c са от една и съща страна на b'}. Разстоянието между a и c е ${shown} cm.`,
      shown === right, { explain: other ? `${a} + ${b} = ${a + b} cm.` : `${Math.max(a, b)} − ${Math.min(a, b)} = ${Math.abs(a - b)} cm.` });
  }
  return pickTFRow(ctx, [
    ['Две прави, които се пресичат под прав ъгъл, са перпендикулярни.', true, 'Това е определението.'],
    ['Две прави, перпендикулярни на една и съща права, са успоредни помежду си.', true, 'Като двете срещуположни страни на правоъгълника.'],
    ['Две успоредни прави имат една обща точка.', false, 'Успоредните прави нямат обща точка.'],
    ['Разстоянието от точка до права е дължината на перпендикуляра от точката до правата.', true, 'Перпендикулярът е най-късата отсечка от точката до правата.'],
    ['В правоъгълника ABCD страните AB и BC са перпендикулярни.', true, 'Ъгълът при B е прав.'],
    ['В правоъгълника ABCD страните AB и CD са перпендикулярни.', false, 'AB и CD са успоредни.'],
    ['В правоъгълника ABCD страните AD и BC са успоредни.', true, 'Срещу една друга са.'],
    ['Разстоянието между две успоредни прави е навсякъде еднакво.', true, 'Затова релсите не се събират.'],
    ['Всяка отсечка от точка до права е перпендикулярна на правата.', false, 'Само една — перпендикулярът.'],
  ]);
}
function linesFacts(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 12, a = rint(rng, 1, max), b = rint(rng, 1, max), k = rng.int(3);
  if (k === 0) return nItem(ctx, { answer: a + b, wrongs: [Math.abs(a - b)], hint: 'Двете прави са от двете страни — разстоянията се събират.', question: `Правите a ∥ b ∥ c. Разстоянието от a до b е ${a} cm, от b до c е ${b} cm, а b е между a и c. Колко сантиметра е разстоянието между a и c?`, unit: 'cm', key: `lf0:${a}:${b}`, explain: `${a} + ${b} = ${a + b} cm.` });
  if (k === 1 && a !== b) return nItem(ctx, { answer: Math.abs(a - b), wrongs: [a + b], hint: 'a и c са от една страна на b — извади.', question: `Правите a ∥ b ∥ c. Разстоянието от b до a е ${Math.max(a, b)} cm, а от b до c е ${Math.min(a, b)} cm. Правите a и c са от една и съща страна на b. Колко сантиметра е разстоянието между a и c?`, unit: 'cm', key: `lf1:${a}:${b}`, explain: `${Math.max(a, b)} − ${Math.min(a, b)} = ${Math.abs(a - b)} cm.` });
  const w = rint(rng, 2, 10), h = rint(rng, 2, 6);
  if (w === h) return null;
  const pts = [[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]], toBC = rng.chance(0.5);
  return nItem(ctx, { answer: toBC ? w : h, wrongs: [toBC ? h : w, w + h], hint: 'Разстоянието е перпендикулярът към правата — по страната, която е перпендикулярна на нея.',
    question: `Едно квадратче е 1 cm. Колко сантиметра е разстоянието от точка A до правата ${toBC ? 'BC' : 'CD'}?`, unit: 'cm', figure: gridPoly(pts, { cols: w + 2, rows: h + 2, letters: RECT }), key: `lf2:${w}:${h}:${toBC}`,
    explain: `Перпендикулярът от A до ${toBC ? 'BC' : 'CD'} е страната ${toBC ? 'AB' : 'AD'} = ${toBC ? w : h} cm.` });
}
function linesShapes(ctx) {
  const rng = ctx.rng, w = rint(rng, 3, 9), h = rint(rng, 2, 6);
  if (w === h) return null;
  const perp = rng.chance(0.5), P2 = [['AB', 'BC'], ['BC', 'CD'], ['CD', 'DA'], ['DA', 'AB']], PAR = [['AB', 'CD'], ['BC', 'DA']];
  const right = rng.pick(perp ? P2 : PAR), wrongs = [...rng.sample(perp ? PAR : P2, 2), ['AC', 'BD']].map(([x, y]) => `${x} и ${y}`);
  return choice(rng, `${right[0]} и ${right[1]}`, wrongs, { question: `Кои отсечки в правоъгълника ABCD са ${perp ? 'перпендикулярни' : 'успоредни'}?`, figure: gridPoly([[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]], { cols: w + 2, rows: h + 2, letters: RECT }),
    key: `ls:${w}:${h}:${right.join('')}`, explain: perp ? 'Съседните страни на правоъгълника са перпендикулярни (ъглите са прави).' : 'Срещуположните страни на правоъгълника са успоредни.' });
}
function linesSort(ctx) {
  const rng = ctx.rng, P2 = ['AB и BC', 'BC и CD', 'CD и DA', 'DA и AB'], PAR = ['AB и CD', 'BC и DA'];
  const cards = [...rng.sample(P2, 2).map((t) => ({ text: t, bin: 0 })), ...PAR.map((t) => ({ text: t, bin: 1 }))], w = rint(rng, 3, 9), h = rint(rng, 2, 6);
  return sortItem(ctx, 'Правоъгълник ABCD: подреди двойките страни.', ['перпендикулярни', 'успоредни'], cards, 'Съседните страни са перпендикулярни, срещуположните — успоредни.',
    { figure: gridPoly([[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]], { cols: w + 2, rows: h + 2, letters: RECT }) });
}

function segFacts(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 20, ab = rint(rng, 2, max), bc = rint(rng, 1, max), ac = ab + bc, k = rng.int(3);
  if (k === 0) return nItem(ctx, { answer: ac, wrongs: [Math.abs(ab - bc)], hint: 'B е между A и C: AC = AB + BC.', question: `Точка B лежи на отсечката AC. AB = ${ab} cm, BC = ${bc} cm. Колко сантиметра е AC?`, unit: 'cm',
    figure: ac <= 30 ? numberLine({ from: 0, to: ac, step: 1, marks: [{ v: 0, text: 'A' }, { v: ab, text: 'B' }, { v: ac, text: 'C' }], jumps: [{ from: 0, to: ab, text: `${ab}` }, { from: ab, to: ac, text: `${bc}` }] }) : undefined,
    key: `sg0:${ab}:${bc}`, explain: `AC = AB + BC = ${ab} + ${bc} = ${ac} cm.` });
  if (k === 1) return nItem(ctx, { answer: bc, wrongs: [ac + ab], hint: 'BC е разликата на AC и AB.', question: `Точка B лежи на отсечката AC. AC = ${ac} cm, AB = ${ab} cm. Колко сантиметра е BC?`, unit: 'cm', key: `sg1:${ac}:${ab}`, explain: `BC = AC − AB = ${ac} − ${ab} = ${bc} cm.` });
  const cm = clean(rint(rng, 11, 99) / 10), mm = rint(rng, 5, 95), tot = clean(cm * 10 + mm);
  return nItem(ctx, { answer: tot, wrongs: [clean(cm + mm), clean(cm * 100 + mm)], hint: '1 cm = 10 mm. Превърни в милиметри и събери.', question: `Точка B лежи на отсечката AC. AB = ${dn(cm)} cm, BC = ${mm} mm. Колко милиметра е AC?`, unit: 'mm', key: `sg2:${cm}:${mm}`, explain: `${dn(cm)} cm = ${dn(cm * 10)} mm; ${dn(cm * 10)} + ${mm} = ${dn(tot)} mm.` });
}
function segHidden(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 20, ab = rint(rng, 2, max), bc = rint(rng, 1, max), ac = ab + bc, k = rng.int(2);
  if (k === 0) return nItem(ctx, { answer: bc, wrongs: [ac + ab], hint: 'Извади.', question: 'Кое число липсва?', display: `AB + BC = AC: ${ab} cm + _ cm = ${ac} cm`, key: `sgh0:${ab}:${ac}`, explain: `${ac} − ${ab} = ${bc}.` });
  return nItem(ctx, { answer: ab, wrongs: [ac + bc], hint: 'Извади.', question: 'Кое число липсва?', display: `AC − BC = AB: ${ac} cm − ${bc} cm = _ cm`, key: `sgh1:${ac}:${bc}`, explain: `${ac} − ${bc} = ${ab}.` });
}
function segTF(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 20, ab = rint(rng, 2, max), bc = rint(rng, 1, max), ac = ab + bc, ok = rng.chance(0.5), k = rng.int(2);
  if (k === 0) { const shown = ok ? bc : ac + ab; return tf(ctx, `Точка B лежи на AC. Ако AC = ${ac} cm и AB = ${ab} cm, то BC = ${shown} cm.`, shown === bc, { explain: `BC = ${ac} − ${ab} = ${bc} cm.` }); }
  const L = 2 * rint(rng, 2, max), shown = ok ? L / 2 : rng.pick([L * 2, L / 2 + 1, L - 2]);
  return tf(ctx, `M е средата на отсечката AB = ${L} cm. Тогава AM = ${shown} cm.`, shown === L / 2, { explain: `Средата дели отсечката на две равни части: ${L} : 2 = ${L / 2} cm.` });
}

// Quadrilaterals on squared paper: [points, name].
function quad(rng, kind) {
  const w = rint(rng, 3, 7), h = rint(rng, 2, 5), s = rint(rng, 1, 3), x = 1, y = 1;
  if (kind === 'квадрат') { const a = rint(rng, 2, 5); return [[x, y], [x + a, y], [x + a, y + a], [x, y + a]]; }
  if (kind === 'правоъгълник') return w === h ? null : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  if (kind === 'успоредник') return w * w === s * s + h * h ? null : [[x + s, y], [x + s + w, y], [x + w, y + h], [x, y + h]];   // not a rhombus
  if (kind === 'ромб') { const p = rint(rng, 2, 3), q = rint(rng, 2, 4); return p === q ? null : [[x + q, y], [x + 2 * q, y + p], [x + q, y + 2 * p], [x, y + p]]; }
  if (kind === 'трапец') { const b2 = rint(rng, 1, w - 1); return [[x + s, y], [x + s + b2, y], [x + w + 1, y + h], [x, y + h]]; }
  return [[x + 1, y], [x + w, y + 1], [x + w - 1, y + h], [x, y + h - 1]];   // no special name
}
const QUADS = ['квадрат', 'правоъгълник', 'успоредник', 'ромб', 'трапец'];
function kindShapes(ctx) {
  const rng = ctx.rng, kind = rng.pick(QUADS), pts = quad(rng, kind);
  if (!pts) return null;
  const cols = Math.max(...pts.map((p) => p[0])) + 2, rows = Math.max(...pts.map((p) => p[1])) + 2;
  return choice(rng, kind, rng.shuffle(QUADS.filter((k) => k !== kind)).slice(0, 3), { question: 'Какъв е четириъгълникът? Избери най-точното име.', figure: gridPoly(pts, { cols, rows, letters: RECT }),
    key: `qk:${kind}:${JSON.stringify(pts)}`, explain: { квадрат: 'Четири равни страни и четири прави ъгъла.', правоъгълник: 'Четири прави ъгъла, съседните страни са различни.',
      успоредник: 'Срещуположните страни са успоредни, ъглите не са прави.', ромб: 'Четири равни страни, ъглите не са прави. Диагоналите са перпендикулярни.', трапец: 'Точно две успоредни страни (основите).' }[kind] });
}
function kindTF(ctx) {
  return pickTFRow(ctx, [
    ['Всеки квадрат е ромб.', true, 'Квадратът има четири равни страни.'], ['Всеки ромб е квадрат.', false, 'Ромбът може да няма прави ъгли.'],
    ['Всеки правоъгълник е успоредник.', true, 'Срещуположните му страни са успоредни.'], ['Всеки успоредник е правоъгълник.', false, 'Ъглите на успоредника може да не са прави.'],
    ['Трапецът има точно две успоредни страни.', true, 'Това са основите му.'], ['Срещуположните страни на успоредника са равни.', true, 'И са успоредни.'],
    ['Диагоналите на ромба са перпендикулярни.', true, 'Пресичат се под прав ъгъл.'], ['Четириъгълникът има три диагонала.', false, 'Има два: AC и BD.'],
    ['Съседните страни на ромба са равни.', true, 'Всички страни на ромба са равни.'], ['Срещуположните страни на трапеца винаги са равни.', false, 'Основите на трапеца са различни.'],
    ['AB и BC са съседни страни на четириъгълника ABCD.', true, 'Имат общ връх B.'], ['AB и CD са съседни страни на четириъгълника ABCD.', false, 'Те са срещуположни.'],
    ['Диагоналите на правоъгълника са равни.', true, 'AC = BD.'],
  ]);
}
function kindFacts(ctx) {
  const rng = ctx.rng, a = rint(rng, 3, 15), b = rint(rng, 2, 14), k = rng.int(3);
  if (k === 0 && a !== b) { const ask = rng.pick(['CD', 'DA']); return nItem(ctx, { answer: ask === 'CD' ? a : b, wrongs: [ask === 'CD' ? b : a, a + b], hint: 'Срещуположните страни на успоредника са равни.', question: `В успоредника ABCD AB = ${a} cm, BC = ${b} cm. Колко сантиметра е ${ask}?`, unit: 'cm', key: `kf0:${a}:${b}:${ask}`, explain: `${ask} е срещу ${ask === 'CD' ? 'AB' : 'BC'}: ${ask === 'CD' ? a : b} cm.` }); }
  if (k === 1) return nItem(ctx, { answer: a, wrongs: [4 * a, 2 * a], hint: 'Всички страни на ромба са равни.', question: `В ромба ABCD AB = ${a} cm. Колко сантиметра е CD?`, unit: 'cm', key: `kf1:${a}`, explain: `Всички страни на ромба са по ${a} cm.` });
  return nItem(ctx, { answer: 2, wrongs: [4, 1, 3], hint: 'Диагоналът свързва върхове, които не са съседни.', question: 'Колко диагонала има четириъгълникът?', key: 'kf2', explain: 'Два: AC и BD.' });
}

const LEN = [['mm', 1], ['cm', 10], ['dm', 100], ['m', 1000], ['km', 1000000]];
const AREA = [['mm²', 1], ['cm²', 100], ['dm²', 10000], ['m²', 1000000], ['km²', 1e12]];
const VOL = [['mm³', 1], ['cm³', 1000], ['dm³', 1e6], ['m³', 1e9]];
function unitPair(rng, list, digits = 2) {
  for (let t = 0; t < 40; t++) {
    const i = rint(rng, 0, list.length - 2), j = rng.chance(0.7) ? i + 1 : rint(rng, 0, list.length - 1);
    if (i === j || Math.abs(i - j) > 2) continue;
    const [from, to] = rng.chance(0.5) ? [list[i], list[j]] : [list[j], list[i]], r = from[1] / to[1];
    const x = rng.chance(0.5) ? rint(rng, 1, 99) : clean(rint(rng, 1, 999) / 10 ** rint(rng, 1, digits)), v = clean(x * r);
    if (places(v) > 3 || v >= 1e7 || v < 0.001 || clean(v) === 0) continue;
    return { x, from: from[0], to: to[0], v, r };
  }
  return null;
}
function unitFactsFor(list, label) {
  return (ctx) => {
    const p = unitPair(ctx.rng, list, DG(ctx));
    if (!p) return null;
    const step = list === LEN ? 10 : list === AREA ? 100 : 1000, wrongs = [clean(p.r > 1 ? (p.x * p.r) / (step / 10) : (p.x * p.r) * (step / 10)), clean(p.x / p.r)];
    return nItem(ctx, { answer: p.v, wrongs, hint: (w) => (w === wrongs[0] && list !== LEN ? `При ${label} съседните мерни единици са през ${step}, а не през 10.` : 'По-голяма мерна единица → по-малко число, по-малка → по-голямо число.'),
      question: 'Превърни.', display: `${dn(p.x)} ${p.from} = _ ${p.to}`, key: `u:${p.x}:${p.from}:${p.to}`, explain: `1 ${p.r > 1 ? p.from : p.to} = ${num(p.r > 1 ? p.r : 1 / p.r)} ${p.r > 1 ? p.to : p.from}; ${dn(p.x)} ${p.from} = ${dn(p.v)} ${p.to}.` });
  };
}
const unitLen = unitFactsFor(LEN, 'дължина'), unitArea = unitFactsFor(AREA, 'лице');
function unitCompareFor(list) {
  return (ctx) => {
    const p = unitPair(ctx.rng, list, DG(ctx));
    if (!p) return null;
    const rng = ctx.rng, k = rng.pick([1, 1, 10, 0.1]), shown = clean(p.v * k);
    if (places(shown) > 3) return null;
    return compareItem(ctx, `${dn(p.x)} ${p.from}`, `${dn(shown)} ${p.to}`, p.v, shown, `${p.x}${p.from}:${shown}${p.to}`, `${dn(p.x)} ${p.from} = ${dn(p.v)} ${p.to}.`);
  };
}
function unitTFFor(list) {
  return (ctx) => {
    const p = unitPair(ctx.rng, list, DG(ctx));
    if (!p) return null;
    const ok = ctx.rng.chance(0.5), shown = ok ? p.v : clean(p.v * ctx.rng.pick([10, 0.1]));
    if (places(shown) > 3) return null;
    return tf(ctx, `${dn(p.x)} ${p.from} = ${dn(shown)} ${p.to}`, ok, { explain: `${dn(p.x)} ${p.from} = ${dn(p.v)} ${p.to}.` });
  };
}
function unitOrderFor(list) {
  return (ctx) => {
    const rng = ctx.rng, base = list[rint(rng, 1, list.length - 2)], out = [], vals = new Set();
    for (let t = 0; t < 40 && out.length < 4; t++) {
      const u = rng.pick(list.filter((x) => Math.abs(Math.log10(x[1] / base[1])) <= 3)), v = clean((rint(rng, 1, 40) / 10) * (base[1] / u[1]));
      const w = clean(v * u[1]);
      if (places(v) > 2 || vals.has(w)) continue;
      vals.add(w); out.push([`${dn(v)} ${u[0]}`, w]);
    }
    if (out.length < 4) return null;
    return orderItem(ctx, 'Подреди от най-малката до най-голямата величина.', out.sort((a, b) => a[1] - b[1]).map((x) => x[0]), 'Превърни всички в една и съща мерна единица и сравни.');
  };
}

function perimCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 40, k = rng.int(4), a = rint(rng, 2, max), b = rint(rng, 2, max);
  if (k === 0) return a === b ? null : { expr: `Успоредник със страни ${a} cm и ${b} cm: P`, value: 2 * (a + b), unit: 'cm', wrongs: [a + b, a * b, 4 * a], key: `pm0:${a}:${b}`, hint: 'Успоредникът има две двойки равни страни: P = 2(a + b).', explain: `P = 2 · (${a} + ${b}) = ${2 * (a + b)} cm.` };
  if (k === 1) return { expr: `Ромб със страна ${a} cm: P`, value: 4 * a, unit: 'cm', wrongs: [2 * a, a * a], key: `pm1:${a}`, hint: 'Всички четири страни на ромба са равни: P = 4a.', explain: `P = 4 · ${a} = ${4 * a} cm.` };
  if (k === 2) { const c = rint(rng, 2, max), d = rint(rng, 2, max), s = a + b + c + d; return { expr: `Трапец със страни ${a} cm, ${b} cm, ${c} cm и ${d} cm: P`, value: s, unit: 'cm', wrongs: [s - d, 2 * (a + b)], key: `pm2:${a}:${b}:${c}:${d}`, hint: 'Събери и четирите страни.', explain: `P = ${a} + ${b} + ${c} + ${d} = ${s} cm.` }; }
  const dm = clean(rint(rng, 5, 30) / 10), cm = rint(rng, 3, 20), P2 = clean(2 * (dm * 10 + cm));
  return { expr: `Успоредник със страни ${dn(dm)} dm и ${cm} cm: P`, value: P2, unit: 'cm', wrongs: [clean(2 * (dm + cm)), clean(2 * (dm * 100 + cm))], key: `pm3:${dm}:${cm}`, hint: 'Първо превърни в една и съща мерна единица: 1 dm = 10 cm.', explain: `${dn(dm)} dm = ${dn(dm * 10)} cm; P = 2 · (${dn(dm * 10)} + ${cm}) = ${dn(P2)} cm.` };
}
function perimHidden(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 40, a = rint(rng, 2, max), b = rint(rng, 2, max), k = rng.int(3);
  if (k === 0) return nItem(ctx, { answer: a, wrongs: [4 * a * 4, 2 * a, (4 * a) / 2], hint: 'P = 4a, значи a = P : 4.', question: `Ромб има обиколка ${4 * a} cm. Колко сантиметра е страната му?`, unit: 'cm', key: `ph0:${a}`, explain: `${4 * a} : 4 = ${a} cm.` });
  if (k === 1) return a === b ? null : nItem(ctx, { answer: b, wrongs: [2 * (a + b) - a, a + b], hint: 'Полуобиколката a + b е P : 2.', question: `Успоредник има обиколка ${2 * (a + b)} cm и страна ${a} cm. Колко сантиметра е другата му страна?`, unit: 'cm', key: `ph1:${a}:${b}`, explain: `${2 * (a + b)} : 2 = ${a + b}; ${a + b} − ${a} = ${b} cm.` });
  const c = rint(rng, 2, max), d = rint(rng, 2, max), s = a + b + c + d;
  return nItem(ctx, { answer: d, wrongs: [s - a - b, s + d], hint: 'Извади от обиколката трите известни страни.', question: `Трапец има обиколка ${s} cm и страни ${a} cm, ${b} cm и ${c} cm. Колко сантиметра е четвъртата страна?`, unit: 'cm', key: `ph2:${a}:${b}:${c}:${d}`, explain: `${s} − ${a} − ${b} − ${c} = ${d} cm.` });
}

function parGrid(rng) {
  const rh = rng.chance(0.35);
  if (rh) { const p = rint(rng, 1, 3), q = rint(rng, 2, 5), pts = [[1 + q, 1], [1 + 2 * q, 1 + p], [1 + q, 1 + 2 * p], [1, 1 + p]]; return { pts, S: 2 * p * q, cols: 2 * q + 2, rows: 2 * p + 2, why: `Диагоналите са ${2 * q} и ${2 * p}: S = ${2 * q} · ${2 * p} : 2 = ${2 * p * q} cm².`, name: 'ромба' }; }
  const a = rint(rng, 3, 7), h = rint(rng, 2, 5), s = rint(rng, 1, 3), pts = [[1 + s, 1], [1 + s + a, 1], [1 + a, 1 + h], [1, 1 + h]];
  return { pts, S: a * h, cols: a + s + 2, rows: h + 2, why: `Основа ${a} cm, височина ${h} cm: S = ${a} · ${h} = ${a * h} cm².`, name: 'успоредника', wrong: (a + Math.hypot(s, h)) * 2 };
}
function parShapes(ctx) {
  const g = parGrid(ctx.rng);
  return nItem(ctx, { answer: g.S, wrongs: [g.S * 2, g.S + 2], hint: 'Намери основата и височината по квадратчетата (височината е перпендикулярна на основата).', question: `Едно квадратче е 1 cm. Колко квадратни сантиметра е лицето на ${g.name}?`, unit: 'cm²',
    figure: gridPoly(g.pts, { cols: g.cols, rows: g.rows, letters: RECT }), key: `pg:${JSON.stringify(g.pts)}`, explain: g.why });
}
function parCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 20, a = rint(rng, 3, max), h = rint(rng, 2, max), k = rng.int(3);
  if (k === 0) { const b = rint(rng, h + 1, h + 8); return { expr: `Успоредник: a = ${a} cm, b = ${b} cm, hₐ = ${h} cm. S`, value: a * h, unit: 'cm²', wrongs: [a * b, 2 * (a + b), (a * h) / 2], key: `ap0:${a}:${b}:${h}`, hint: (w) => (w === a * b ? 'Лицето е основа · височина, а не произведение на страните.' : 'S = a · hₐ.'), explain: `S = a · hₐ = ${a} · ${h} = ${a * h} cm².` }; }
  if (k === 1) { const d1 = 2 * rint(rng, 2, max), d2 = rint(rng, 2, max); return { expr: `Ромб с диагонали ${d1} cm и ${d2} cm: S`, value: (d1 * d2) / 2, unit: 'cm²', wrongs: [d1 * d2, d1 + d2], key: `ap1:${d1}:${d2}`, hint: 'Лицето на ромба е половината от произведението на диагоналите.', explain: `S = ${d1} · ${d2} : 2 = ${(d1 * d2) / 2} cm².` }; }
  const dm = clean(rint(rng, 5, 25) / 10), S2 = clean(dm * 10 * h);
  return { expr: `Успоредник: a = ${dn(dm)} dm, hₐ = ${h} cm. S`, value: S2, unit: 'cm²', wrongs: [clean(dm * h), clean(dm * 100 * h)], key: `ap2:${dm}:${h}`, hint: 'Първо превърни в сантиметри: 1 dm = 10 cm.', explain: `${dn(dm)} dm = ${dn(dm * 10)} cm; S = ${dn(dm * 10)} · ${h} = ${dn(S2)} cm².` };
}

function triGrid(rng) {
  if (rng.chance(0.4)) {
    const b1 = rint(rng, 3, 8), b2 = rint(rng, 1, b1 - 1), h = rint(rng, 2, 5), s = rint(rng, 0, b1 - b2), pts = [[1 + s, 1], [1 + s + b2, 1], [1 + b1, 1 + h], [1, 1 + h]];
    return { pts, S: ((b1 + b2) * h) / 2, cols: b1 + 2, rows: h + 2, name: 'трапеца', why: `Основи ${b1} и ${b2}, височина ${h}: S = (${b1} + ${b2}) · ${h} : 2 = ${dn(((b1 + b2) * h) / 2)} cm².`, wrongs: [(b1 + b2) * h, b1 * h] };
  }
  const b = rint(rng, 2, 8), h = rint(rng, 2, 5), top = rint(rng, 0, b + 2), pts = [[1, 1 + h], [1 + b, 1 + h], [1 + top, 1]];
  return { pts, S: (b * h) / 2, cols: Math.max(b, top) + 2, rows: h + 2, name: 'триъгълника', why: `Основа ${b} cm, височина ${h} cm${top > b || top < 0 ? ' (извън триъгълника)' : ''}: S = ${b} · ${h} : 2 = ${dn((b * h) / 2)} cm².`, wrongs: [b * h, b + h] };
}
function triShapes(ctx) {
  const g = triGrid(ctx.rng);
  return nItem(ctx, { answer: g.S, wrongs: g.wrongs, hint: (w) => (w === g.wrongs[0] ? 'Не забравяй да разделиш на 2.' : 'Намери основата и височината по квадратчетата.'), question: `Едно квадратче е 1 cm. Колко квадратни сантиметра е лицето на ${g.name}?`, unit: 'cm²',
    figure: gridPoly(g.pts, { cols: g.cols, rows: g.rows, letters: g.pts.length === 3 ? ['A', 'B', 'C'] : RECT }), key: `tg:${JSON.stringify(g.pts)}`, explain: g.why });
}
function triCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 20, a = rint(rng, 2, max), h = rint(rng, 2, max), k = rng.int(3);
  if (k === 0) return { expr: `Триъгълник: a = ${a} cm, hₐ = ${h} cm. S`, value: (a * h) / 2, unit: 'cm²', wrongs: [a * h, a + h], key: `at0:${a}:${h}`, hint: (w) => (w === a * h ? 'Лицето на триъгълника е половината от a · hₐ.' : 'S = a · hₐ : 2.'), explain: `S = ${a} · ${h} : 2 = ${dn((a * h) / 2)} cm².` };
  if (k === 1) { const b = rint(rng, 2, max); return a === b ? null : { expr: `Правоъгълен триъгълник с катети ${a} cm и ${b} cm: S`, value: (a * b) / 2, unit: 'cm²', wrongs: [a * b, a + b], key: `at1:${a}:${b}`, hint: 'Единият катет е височина към другия.', explain: `S = ${a} · ${b} : 2 = ${dn((a * b) / 2)} cm².` }; }
  const b = rint(rng, 2, max);
  if (a === b) return null;
  return { expr: `Трапец с основи ${a} cm и ${b} cm и височина ${h} cm: S`, value: ((a + b) * h) / 2, unit: 'cm²', wrongs: [(a + b) * h, a * b * h, ((a + b) / 2) + h], key: `at2:${a}:${b}:${h}`, hint: 'S = (a + b) · h : 2.', explain: `S = (${a} + ${b}) · ${h} : 2 = ${dn(((a + b) * h) / 2)} cm².` };
}

function elHidden(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 20, a = rint(rng, 2, max), h = rint(rng, 2, max), k = rng.int(4);
  if (k === 0) return nItem(ctx, { answer: h, wrongs: [a * h * a], hint: 'hₐ = S : a.', question: `Успоредник има лице ${a * h} cm² и страна a = ${a} cm. Колко сантиметра е височината hₐ?`, unit: 'cm', key: `eh0:${a}:${h}`, explain: `hₐ = ${a * h} : ${a} = ${h} cm.` });
  if (k === 1) { const S2 = (a * h) / 2; if (!Number.isInteger(S2)) return null; return nItem(ctx, { answer: h, wrongs: [S2 / a], hint: 'S = a · hₐ : 2, значи hₐ = 2S : a.', question: `Триъгълник има лице ${S2} cm² и страна a = ${a} cm. Колко сантиметра е височината hₐ?`, unit: 'cm', key: `eh1:${a}:${h}`, explain: `hₐ = 2 · ${S2} : ${a} = ${h} cm.` }); }
  if (k === 2) return nItem(ctx, { answer: h, wrongs: [a * h - a, 2 * (a * h)], hint: 'b = S : a.', question: `Правоъгълник има лице ${a * h} cm² и дължина ${a} cm. Колко сантиметра е ширината му?`, unit: 'cm', key: `eh2:${a}:${h}`, explain: `${a * h} : ${a} = ${h} cm.` });
  const b = rint(rng, 2, max), S2 = ((a + b) * h) / 2;
  if (!Number.isInteger(S2) || a === b) return null;
  return nItem(ctx, { answer: h, wrongs: [S2 / (a + b)], hint: 'S = (a + b) · h : 2, значи h = 2S : (a + b).', question: `Трапец има лице ${S2} cm² и основи ${a} cm и ${b} cm. Колко сантиметра е височината му?`, unit: 'cm', key: `eh3:${a}:${b}:${h}`, explain: `h = 2 · ${S2} : (${a} + ${b}) = ${h} cm.` });
}
function elProblem(ctx) {
  const rng = ctx.rng, a = 5 * rint(rng, 4, 20), b = 5 * rint(rng, 2, 12), k = rng.int(3);
  if (k === 0) return nItem(ctx, { answer: b, wrongs: [a * b - a, a + b], hint: 'Ширина = лице : дължина.', question: `Нива с форма на правоъгълник има лице ${num(a * b)} m² и дължина ${a} m. Колко метра е ширината ѝ?`, unit: 'm', key: `ep0:${a}:${b}`, explain: `${num(a * b)} : ${a} = ${b} m.` });
  if (k === 1) { const s = rint(rng, 3, 25); return nItem(ctx, { answer: 4 * s, wrongs: [s * s, 2 * s], hint: 'Намери първо страната от лицето.', question: `Квадратна градина има лице ${s * s} m². Колко метра ограда трябват, за да я оградим?`, unit: 'm', key: `ep1:${s}`, explain: `Страната е ${s} m (${s} · ${s} = ${s * s}); P = 4 · ${s} = ${4 * s} m.` }); }
  const c = rint(rng, 2, 9), p = rint(rng, 2, 9), S2 = c * p;
  return nItem(ctx, { answer: S2 * 3, wrongs: [S2, (c + p) * 2 * 3], hint: 'Намери лицето и го умножи по цената за 1 m².', question: `Килим с форма на успоредник има основа ${c} m и височина ${p} m. Почистването струва 3 € за 1 m². Колко евро ще струва почистването?`, unit: '€', key: `ep2:${c}:${p}`, explain: `S = ${c} · ${p} = ${S2} m²; ${S2} · 3 = ${S2 * 3} €.` });
}
function elTF(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 20, a = rint(rng, 2, max), h = rint(rng, 2, max), ok = rng.chance(0.5), k = rng.int(2);
  if (k === 0) { const shown = ok ? h : 2 * h; return tf(ctx, `Успоредник с лице ${a * h} cm² и страна ${a} cm има височина към нея ${shown} cm.`, shown === h, { explain: `hₐ = ${a * h} : ${a} = ${h} cm.` }); }
  const S2 = a * h, shown = ok ? 2 * h : h;
  return tf(ctx, `Триъгълник с лице ${S2} cm² и страна ${a} cm има височина към нея ${shown} cm.`, shown === 2 * h, { explain: `hₐ = 2 · ${S2} : ${a} = ${2 * h} cm.` });
}

// =====================================================================================================================
// 5. Геометрични тела
// =====================================================================================================================
function boxDims(rng, max) {
  for (let t = 0; t < 30; t++) { const a = rint(rng, 2, max), b = rint(rng, 1, max), c = rint(rng, 1, max); if (new Set([a, b, c]).size === 3) return [a, b, c]; }
  return [3, 2, 1];
}
function solFacts(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 15, k = rng.int(3);
  if (k === 0) { const [a, b, c] = boxDims(rng, max), s = 4 * (a + b + c); return nItem(ctx, { answer: s, wrongs: [a + b + c, 2 * (a + b + c), 12 * a], hint: 'Паралелепипедът има по 4 ръба с всяка от трите дължини.', question: `Правоъгълен паралелепипед има измерения ${a} cm, ${b} cm и ${c} cm. Колко сантиметра е сборът от дължините на всичките му ръбове?`, unit: 'cm', figure: solid('box'), key: `se0:${a}:${b}:${c}`, explain: `4 · (${a} + ${b} + ${c}) = ${s} cm.` }); }
  if (k === 1) { const a = rint(rng, 2, max); return nItem(ctx, { answer: 12 * a, wrongs: [6 * a, 8 * a, 4 * a], hint: 'Кубът има 12 равни ръба.', question: `Колко сантиметра е сборът от дължините на всички ръбове на куб с ръб ${a} cm?`, unit: 'cm', figure: solid('cube'), key: `se1:${a}`, explain: `12 · ${a} = ${12 * a} cm.` }); }
  const a = rint(rng, 2, max);
  return nItem(ctx, { answer: a, wrongs: [12 * a * 12, 6 * a], hint: 'Кубът има 12 равни ръба: раздели на 12.', question: `Сборът от дължините на всички ръбове на един куб е ${12 * a} cm. Колко сантиметра е ръбът му?`, unit: 'cm', figure: solid('cube'), key: `se2:${a}`, explain: `${12 * a} : 12 = ${a} cm.` });
}
function solTF(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.35)) { const [a, b, c] = boxDims(rng, P(ctx).max || 15), n = rng.pick([4, 2, 3, 6]); return tf(ctx, `Правоъгълен паралелепипед ${a} cm × ${b} cm × ${c} cm има ${n} ръба с дължина ${a} cm.`, n === 4, { explain: 'Ръбовете са три групи по 4 равни ръба.', figure: solid('box') }); }
  return pickTFRow(ctx, [
    ['Всички стени на куба са еднакви квадрати.', true, 'Кубът има 6 еднакви квадратни стени.'], ['Кубът е правоъгълен паралелепипед.', true, 'С три равни измерения.'],
    ['Всеки правоъгълен паралелепипед е куб.', false, 'Измеренията му може да са различни.'], ['Развивката на куба се състои от 8 квадрата.', false, 'От 6 квадрата — по един за всяка стена.'],
    ['Правоъгълният паралелепипед има 6 стени, 12 ръба и 8 върха.', true, 'Като кутия.'], ['Срещуположните стени на правоъгълния паралелепипед са еднакви.', true, 'По две еднакви стени.'],
    ['Развивката на правоъгълния паралелепипед се състои от 6 правоъгълника.', true, 'По един за всяка стена.'], ['В един връх на куба се събират 4 ръба.', false, 'Събират се 3 ръба.'],
    ['Кубът има 6 върха.', false, 'Кубът има 8 върха.'],
  ]);
}
function solSort(ctx) {
  const rng = ctx.rng, cube = ['зарче', 'кубче лед', 'кубче захар', 'кубче на Рубик'], box = ['кибритена кутия', 'тухла', 'обувна кутия', 'аквариум', 'книга', 'хладилник', 'гардероб', 'кутия за мляко'];
  const cards = [...rng.sample(cube, 2).map((t) => ({ text: t, bin: 0 })), ...rng.sample(box, 4).map((t) => ({ text: t, bin: 1 }))];
  return sortItem(ctx, 'Каква форма има предметът? Подреди.', ['куб', 'правоъгълен паралелепипед'], cards, 'Кубът има всички ръбове равни; паралелепипедът — три различни измерения.');
}

function surfCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 12, k = rng.int(3);
  if (k === 0) { const [a, b, c] = boxDims(rng, max), S2 = 2 * (a * b + b * c + c * a); return { expr: `Паралелепипед ${a} cm × ${b} cm × ${c} cm: S`, value: S2, unit: 'cm²', wrongs: [a * b + b * c + c * a, a * b * c, 2 * (a + b) * c], key: `sf0:${a}:${b}:${c}`,
    hint: (w) => (w === a * b * c ? 'Това е обемът. Лицето на повърхнината е сборът от лицата на стените.' : w === a * b + b * c + c * a ? 'Всяка стена има еднаква срещуположна: умножи по 2.' : 'S = 2(ab + bc + ca).'), explain: `S = 2 · (${a * b} + ${b * c} + ${c * a}) = ${S2} cm².` }; }
  if (k === 1) { const a = rint(rng, 2, max); return { expr: `Куб с ръб ${a} cm: S`, value: 6 * a * a, unit: 'cm²', wrongs: [a * a * a, 4 * a * a, 6 * a], key: `sf1:${a}`, hint: (w) => (w === a ** 3 ? 'Това е обемът.' : 'Кубът има 6 стени, всяка с лице a².'), explain: `S = 6 · ${a}² = 6 · ${a * a} = ${6 * a * a} cm².` }; }
  const [a, b, c] = boxDims(rng, max), L = 2 * (a + b) * c;
  return { expr: `Паралелепипед ${a} cm × ${b} cm, висок ${c} cm: околна повърхнина S₁`, value: L, unit: 'cm²', wrongs: [2 * (a * b + b * c + c * a), (a + b) * c], key: `sf2:${a}:${b}:${c}`, hint: 'Околната повърхнина е без двете основи: S₁ = 2(a + b) · c.', explain: `S₁ = 2 · (${a} + ${b}) · ${c} = ${L} cm².` };
}
function surfProblem(ctx) {
  const rng = ctx.rng, k = rng.int(3);
  if (k === 0) { const a = rint(rng, 3, 7), b = rint(rng, 3, 6), c = 3, L = 2 * (a + b) * c; return nItem(ctx, { answer: L, wrongs: [2 * (a * b + b * c + c * a), a * b * c], hint: 'Стените без пода и тавана — околната повърхнина.', question: `Стая е дълга ${a} m, широка ${b} m и висока ${c} m. Колко квадратни метра са стените ѝ (без прозорците и вратата)?`, unit: 'm²', key: `spb0:${a}:${b}`, explain: `S₁ = 2 · (${a} + ${b}) · ${c} = ${L} m².` }); }
  if (k === 1) { const a = rint(rng, 3, 12); return nItem(ctx, { answer: 6 * a * a, wrongs: [a ** 3, 4 * a * a], hint: 'Кубът има 6 квадратни стени.', question: `Колко квадратни сантиметра хартия са нужни, за да облепим кубче с ръб ${a} cm?`, unit: 'cm²', key: `spb1:${a}`, explain: `6 · ${a}² = 6 · ${a * a} = ${6 * a * a} cm².` }); }
  const [a, b, c] = boxDims(rng, P(ctx).max || 12), S2 = 2 * (a * b + b * c + c * a) - a * b;
  return nItem(ctx, { answer: S2, wrongs: [S2 + a * b, S2 - a * b], hint: 'Кутията няма капак — една от основите липсва.', question: `Кутия без капак е дълга ${a} cm, широка ${b} cm и висока ${c} cm. Колко квадратни сантиметра картон са нужни за нея?`, unit: 'cm²', key: `spb2:${a}:${b}:${c}`, explain: `2 · (${a * b} + ${b * c} + ${c * a}) − ${a * b} = ${S2} cm².` });
}

function volCore(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 12, k = rng.int(3);
  if (k === 0) { const [a, b, c] = boxDims(rng, max), V = a * b * c; return { expr: `Паралелепипед ${a} cm × ${b} cm × ${c} cm: V`, value: V, unit: 'cm³', wrongs: [a + b + c, 2 * (a * b + b * c + c * a), a * b], key: `vl0:${a}:${b}:${c}`, hint: 'V = a · b · c.', explain: `V = ${a} · ${b} · ${c} = ${V} cm³.` }; }
  if (k === 1) { const a = rint(rng, 2, max); return { expr: `Куб с ръб ${a} cm: V`, value: a ** 3, unit: 'cm³', wrongs: [3 * a, 6 * a * a, a * a], key: `vl1:${a}`, hint: (w) => (w === 3 * a ? `${a}³ не е 3 · ${a}.` : 'V = a³ = a · a · a.'), explain: `V = ${a} · ${a} · ${a} = ${a ** 3} cm³.` }; }
  const d = rint(rng, 1, 3), b = rint(rng, 2, max), c = rint(rng, 2, max), V = d * 10 * b * c;
  return { expr: `Паралелепипед ${d} dm × ${b} cm × ${c} cm: V`, value: V, unit: 'cm³', wrongs: [d * b * c, d * 100 * b * c], key: `vl2:${d}:${b}:${c}`, hint: 'Първо превърни в сантиметри: 1 dm = 10 cm.', explain: `${d} dm = ${10 * d} cm; V = ${10 * d} · ${b} · ${c} = ${V} cm³.` };
}
function volHidden(ctx) {
  const rng = ctx.rng, max = P(ctx).max || 12;
  if (rng.chance(0.4)) { const a = rint(rng, 2, Math.min(max, 12)); return nItem(ctx, { answer: a, wrongs: [Math.round(a ** 3 / 3), a * a], hint: 'Кое число, умножено три пъти по себе си, дава обема?', question: `Куб има обем ${a ** 3} cm³. Колко сантиметра е ръбът му?`, unit: 'cm', key: `vh0:${a}`, explain: `${a} · ${a} · ${a} = ${a ** 3}.` }); }
  const [a, b, c] = boxDims(rng, max), V = a * b * c;
  return nItem(ctx, { answer: c, wrongs: [V - a * b, V / a], hint: 'c = V : (a · b).', question: 'Кое число липсва?', display: `V = a · b · c: ${a} cm · ${b} cm · _ cm = ${V} cm³`, key: `vh1:${a}:${b}:${c}`, explain: `${V} : (${a} · ${b}) = ${V} : ${a * b} = ${c}.` });
}
function volCompare(ctx) {
  const rng = ctx.rng, [a, b, c] = boxDims(rng, 8), swap = rng.chance(0.4), [d, e, f] = swap ? rng.shuffle([a * 2, b, Math.max(1, c)]) : boxDims(rng, 8);
  const v1 = a * b * c, v2 = d * e * f;
  return compareItem(ctx, `V(${a} × ${b} × ${c})`, `V(${d} × ${e} × ${f})`, v1, v2, `${a}${b}${c}:${d}${e}${f}`, `${a} · ${b} · ${c} = ${v1} cm³, ${d} · ${e} · ${f} = ${v2} cm³.`,
    { question: 'Два паралелепипеда (размерите са в cm). Кой знак слагаш: <, > или =?' });
}
function volProblem(ctx) {
  const rng = ctx.rng, k = rng.int(2);
  if (k === 0) { const a = 10 * rint(rng, 3, 8), b = 10 * rint(rng, 2, 5), c = 10 * rint(rng, 2, 5), V = (a * b * c) / 1000; return nItem(ctx, { answer: V, wrongs: [a * b * c, (a * b * c) / 100], hint: 'Пресметни обема в cm³ и превърни: 1 dm³ = 1000 cm³. Или първо превърни размерите в dm.', question: `Аквариум е дълъг ${a} cm, широк ${b} cm и висок ${c} cm. Колко кубични дециметра вода събира?`, unit: 'dm³', key: `vp0:${a}:${b}:${c}`, explain: `${a / 10} · ${b / 10} · ${c / 10} = ${V} dm³.` }); }
  const [a, b, c] = boxDims(rng, 6);
  return nItem(ctx, { answer: a * b * c, wrongs: [a + b + c, 2 * (a * b + b * c + c * a)], hint: 'Във всеки ред, във всеки слой … Пресметни обема.', question: `Колко кубчета с ръб 1 cm се побират в кутия, дълга ${a} cm, широка ${b} cm и висока ${c} cm?`, key: `vp1:${a}:${b}:${c}`, explain: `${a} · ${b} · ${c} = ${a * b * c} кубчета.` });
}

// =====================================================================================================================
export const G5 = {
  facts: {
    'g5.div.divisors': divFacts, 'g5.div.primes': primeFacts, 'g5.div.factor': asNumber(powCore), 'g5.div.gcd': asNumber(gcdCore), 'g5.div.lcm': asNumber(lcmCore),
    'g5.frac.common': commonFacts, 'g5.frac.addsub': asNumerator(fracAddsubCore), 'g5.frac.muldiv': asNumerator(fracMuldivCore), 'g5.frac.part': partFacts,
    'g5.dec.round': roundFacts, 'g5.dec.addsub': asNumber(decAddsubCore), 'g5.dec.muldiv': asNumber(decMuldivCore), 'g5.dec.convert': convFacts, 'g5.dec.percent': pctFacts,
    'g5.stat.charts': tableFacts, 'g5.geo.lines': linesFacts, 'g5.geo.segments': segFacts, 'g5.geo.kinds': kindFacts, 'g5.geo.area_par': asNumber(parCore), 'g5.geo.area_tri': asNumber(triCore),
    'g5.sol.elements': solFacts, 'g5.sol.surface': asNumber(surfCore), 'g5.sol.volume': asNumber(volCore),
  },
  truefalse: {
    'g5.div.divisors': divTF, 'g5.div.rules': ruleTF, 'g5.div.primes': primeTF, 'g5.div.factor': factTF, 'g5.div.gcd': gcdTF, 'g5.div.lcm': asTF(lcmCore), 'g5.logic.statements': logicTF,
    'g5.frac.meaning': meaningTF, 'g5.frac.mixed': mixedTF, 'g5.frac.reduce': reduceTF, 'g5.frac.common': commonTF, 'g5.frac.compare': cmpTF, 'g5.frac.addsub': asTF(fracAddsubCore),
    'g5.frac.muldiv': asTF(fracMuldivCore), 'g5.frac.expr': asTF(fracExprCore), 'g5.frac.unknown': asTF(fracUnknownCore), 'g5.frac.part': asTF(partCore),
    'g5.dec.meaning': decTF, 'g5.dec.round': roundTF, 'g5.dec.addsub': asTF(decAddsubCore), 'g5.dec.muldiv': asTF(decMuldivCore), 'g5.dec.expr': asTF(decExprCore), 'g5.dec.unknown': asTF(decUnknownCore),
    'g5.dec.convert': convTF, 'g5.dec.percent': pctTF, 'g5.dec.problems': speedTF, 'g5.stat.charts': chartTF,
    'g5.geo.lines': linesTF, 'g5.geo.segments': segTF, 'g5.geo.kinds': kindTF, 'g5.geo.units': unitTFFor(AREA), 'g5.geo.perimeter': asTF(perimCore), 'g5.geo.area_par': asTF(parCore), 'g5.geo.area_tri': asTF(triCore),
    'g5.geo.elements': elTF, 'g5.sol.elements': solTF, 'g5.sol.surface': asTF(surfCore), 'g5.sol.volume': asTF(volCore), 'g5.sol.units': unitTFFor(VOL),
  },
  sorter: {
    'g5.div.divisors': divSort, 'g5.div.rules': ruleSort, 'g5.div.primes': primeSort, 'g5.logic.statements': logicSort, 'g5.frac.meaning': meaningSort, 'g5.frac.reduce': reduceSort,
    'g5.dec.round': roundSort, 'g5.dec.convert': convSort, 'g5.geo.lines': linesSort, 'g5.sol.elements': solSort,
  },
  hidden: {
    'g5.div.rules': ruleHidden, 'g5.div.factor': factHidden, 'g5.frac.mixed': mixedHidden, 'g5.frac.reduce': reduceHidden, 'g5.frac.common': commonHidden, 'g5.frac.addsub': fracAddsubHidden,
    'g5.frac.unknown': asNumerator(fracUnknownCore, { question: 'Намери x.' }), 'g5.dec.addsub': decAddsubHidden, 'g5.dec.muldiv': decMuldivHidden, 'g5.dec.unknown': asNumber(decUnknownCore, { question: 'Намери x.' }),
    'g5.dec.convert': convHidden, 'g5.dec.problems': speedHidden, 'g5.geo.segments': segHidden, 'g5.geo.perimeter': perimHidden, 'g5.geo.elements': elHidden, 'g5.sol.volume': volHidden,
  },
  bughunt: {
    'g5.div.factor': factHunt, 'g5.div.gcd': asHunt(gcdCore), 'g5.div.lcm': asHunt(lcmCore), 'g5.frac.mixed': mixedHunt, 'g5.frac.common': commonHunt, 'g5.frac.addsub': asHunt(fracAddsubCore),
    'g5.frac.muldiv': asHunt(fracMuldivCore), 'g5.frac.expr': asHunt(fracExprCore), 'g5.frac.unknown': asHunt(fracUnknownCore), 'g5.dec.addsub': asHunt(decAddsubCore), 'g5.dec.muldiv': asHunt(decMuldivCore),
    'g5.dec.expr': asHunt(decExprCore), 'g5.dec.unknown': asHunt(decUnknownCore), 'g5.geo.area_par': asHunt(parCore), 'g5.geo.area_tri': asHunt(triCore), 'g5.sol.surface': asHunt(surfCore),
  },
  compare: {
    'g5.div.factor': powCompare, 'g5.logic.statements': negation, 'g5.frac.compare': fracCmp, 'g5.dec.meaning': decCmp, 'g5.geo.units': unitCompareFor(AREA.concat()), 'g5.sol.volume': volCompare, 'g5.sol.units': unitCompareFor(VOL),
  },
  order: { 'g5.frac.compare': fracOrder, 'g5.dec.meaning': decOrder, 'g5.stat.charts': chartOrder, 'g5.geo.units': unitOrderFor(LEN), 'g5.sol.units': unitOrderFor(VOL) },
  numline: { 'g5.frac.meaning': fracPoint, 'g5.frac.mixed': mixedPoint, 'g5.frac.compare': fracPoint, 'g5.dec.meaning': decPoint },
  fractions: { 'g5.frac.meaning': partsChoice, 'g5.frac.reduce': reduceChoice, 'g5.frac.addsub': asChoice(fracAddsubCore), 'g5.frac.muldiv': (ctx) => (ctx.rng.chance(0.25) ? reciprocal(ctx) : asChoice(fracMuldivCore)(ctx)),
    'g5.frac.part': partFig, 'g5.dec.percent': pctFig },
  orderops: { 'g5.frac.expr': asChoice(fracExprCore, 'Пресметни. Внимавай за реда на действията.'), 'g5.dec.expr': asNumber(decExprCore, { question: 'Пресметни. Внимавай за реда на действията.' }) },
  problem: { 'g5.div.gcd': gcdProblem, 'g5.div.lcm': lcmProblem, 'g5.frac.part': partProblem, 'g5.dec.percent': pctProblem, 'g5.dec.problems': speedProblem, 'g5.geo.elements': elProblem,
    'g5.sol.surface': surfProblem, 'g5.sol.volume': volProblem },
  build: { 'g5.dec.meaning': decBuild },
  table: { 'g5.stat.charts': chartRead },
  units: { 'g5.geo.units': (ctx) => (ctx.rng.chance(0.5) ? unitLen(ctx) : unitArea(ctx)), 'g5.sol.units': unitFactsFor(VOL, 'обем') },
  shapes: { 'g5.geo.lines': linesShapes, 'g5.geo.kinds': kindShapes, 'g5.geo.area_par': parShapes, 'g5.geo.area_tri': triShapes },
  perimeter: { 'g5.geo.perimeter': asNumber(perimCore, { question: 'Колко е обиколката?' }) },
};
