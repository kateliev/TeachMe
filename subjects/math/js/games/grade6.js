/*! TeachMe — Математика · grade VI modes: rational numbers, powers, equations, proportions, probability, solids · PolyForm Noncommercial 1.0.0 */
// G6 = {gameId: {skillId: (ctx) => item}}; games/index.js adds these modes to the games with the same id.
// Ranges come from the skills' params (curriculum/grade-6.yaml: min, max, dens, exps), as everywhere else.
// Many skills have one "core" (an expression, its value, typical wrong values and why) that several games show in
// their own way: type the value, true or false, find the wrong line, pick the value.
import { num } from '../arith.js';
import { numberLine, table, solid, circleFig, coordPlane, regularPolygon, rightTriangle, barChart, prism3 } from '../draw.js';
import { choice, P, uniq } from './util.js';
import { hunt, tf } from './calc.js';
import { compareItem } from './numbers.js';

// --- numbers as Bulgarian writes them -------------------------------------------------------------------------------
const clean = (x) => Math.round(x * 1e6) / 1e6;
/** −3, 2,5, 45 000, 0,003 */
export function sn(x) {
  const v = clean(x), a = Math.abs(v);
  return (v < 0 ? '−' : '') + (Number.isInteger(a) ? num(a) : String(a).replace('.', ','));
}
/** A number inside an expression: negative ones in brackets. */
const par = (x) => (x < 0 ? `(${sn(x)})` : sn(x));
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sup = (e) => String(e).split('').map((c) => SUP[c]).join('');
/** A power as written: 2⁵, (−2)⁴, (0,5)², (2/3)³. b may be a ready text (a fraction). */
const pw = (b, e) => `${typeof b === 'string' ? `(${b})` : b < 0 || !Number.isInteger(b) ? `(${sn(b)})` : sn(b)}${sup(e)}`;
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
/** A reduced fraction n/d as text: 3/4, −1/2, 2 (when d divides n). */
export function frac(n, d) {
  const g = gcd(n, d) || 1;
  let a = n / g, b = d / g;
  if (b < 0) { a = -a; b = -b; }
  return b === 1 ? sn(a) : `${a < 0 ? '−' : ''}${Math.abs(a)}/${b}`;
}
const rint = (rng, lo, hi) => lo + rng.int(hi - lo + 1);
const nz = (rng, lo, hi) => { let v = 0; for (let t = 0; v === 0 && t < 50; t++) v = rint(rng, lo, hi); return v || 1; };
const lim = (ctx) => [P(ctx).min ?? -20, P(ctx).max ?? 20];
/** "3x − 5", "−x + 4", "x": a·x + b. */
const lin = (a, b, x = 'x') => `${a === 1 ? '' : a === -1 ? '−' : sn(a)}${x}${b ? (b > 0 ? ` + ${sn(b)}` : ` − ${sn(-b)}`) : ''}`;
const names = (ctx, n) => {
  const list = ctx.content.names?.length >= n ? ctx.content.names : [{ name: 'Ани', g: 'f' }, { name: 'Иван', g: 'm' }, { name: 'Мария', g: 'f' }];
  return ctx.rng.sample(list, n).map((x) => x.name);
};

/** A number item: the pad has a sign key (unless signed: false) and a decimal comma when the answer may be a decimal. */
function nItem(ctx, { answer, wrongs = [], hint = null, decimal = false, signed = true, ...rest }) {
  const a = clean(answer), hints = {};
  if (hint) {
    for (const w of wrongs) {
      const k = clean(w);
      if (Number.isFinite(k) && k !== a && hints[String(k)] == null && (signed || k >= 0)) hints[String(k)] = typeof hint === 'function' ? hint(k) : hint;
    }
  }
  return { kind: 'number', answer: a, signed: signed || a < 0, decimal: decimal || !Number.isInteger(a), hints: Object.keys(hints).length ? hints : undefined, ...rest };
}

// --- one core, several games ------------------------------------------------------------------------------------------
// A core is (ctx) => {expr, value, wrongs, hint?, explain, key, question?, unit?, show?, figure?, decimal?, signed?} or null.
const wrongsOf = (c) => uniq((c.wrongs || []).map(clean)).filter((w) => Number.isFinite(w) && w !== clean(c.value));
const asNumber = (core, extra = {}) => (ctx) => {
  const c = core(ctx);
  if (!c) return null;
  return nItem(ctx, { answer: c.value, wrongs: c.wrongs, hint: c.hint, decimal: c.decimal, signed: c.signed ?? true, question: c.question || 'Пресметни.',
    display: `${c.expr} = _`, unit: c.unit, figure: c.figure, key: `n:${c.key}`, explain: c.explain, ...extra });
};
const asTF = (core) => (ctx) => {
  const c = core(ctx);
  if (!c) return null;
  const ws = wrongsOf(c), ok = !ws.length || ctx.rng.chance(0.5), show = c.show || sn;
  return tf(ctx, `${c.expr} = ${show(ok ? c.value : ctx.rng.pick(ws))}${c.unit ? ` ${c.unit}` : ''}`, ok, { explain: c.explain, figure: c.figure });
};
const asHunt = (core, question = null) => (ctx) => {
  const it = hunt(ctx, () => {
    const c = core(ctx), ws = c ? wrongsOf(c) : [];
    if (!ws.length) return null;
    const show = c.show || sn, u = c.unit ? ` ${c.unit}` : '';
    return { text: `${c.expr} = ${show(c.value)}${u}`, wrong: `${c.expr} = ${show(ctx.rng.pick(ws))}${u}` };
  }, 3);
  return it && question ? { ...it, question } : it;
};
const asChoice = (core, question = null) => (ctx) => {
  const c = core(ctx);
  if (!c) return null;
  const show = c.show || sn, ws = wrongsOf(c).map(show).filter((w) => w !== show(c.value));
  if (ws.length < 2) return null;
  return choice(ctx.rng, show(c.value), ctx.rng.shuffle(uniq(ws)).slice(0, 3), { question: question || c.question || 'Колко е?', display: `${c.expr} = _`,
    figure: c.figure, key: `c:${c.key}`, explain: c.explain });
};
/** The child types the number that is hidden in the core's display. */
const hiddenNum = (ctx, { display, answer, wrongs, hint, explain, key, question = 'Кое число липсва?', ...rest }) =>
  nItem(ctx, { answer, wrongs, hint, question, display, explain, key: `h:${key}`, ...rest });
const sortItem = (ctx, question, bins, cards, explain) => {
  if (new Set(cards.map((c) => c.text)).size !== cards.length || bins.some((b, i) => !cards.some((c) => c.bin === i))) return null;
  return { kind: 'sort', question, bins, cards: ctx.rng.shuffle(cards), key: `sort:${cards.map((c) => c.text).sort().join('|')}`, explain };
};
const orderItem = (ctx, question, answer, explain) => {
  if (new Set(answer).size !== answer.length) return null;
  return { kind: 'order', question, items: ctx.rng.shuffle(answer.slice()), answer, key: `ord:${answer.join('|')}`, explain };
};

// =====================================================================================================================
// 1. Рационални числа
// =====================================================================================================================

/** A point on the number line with labels every 5: which number is it? */
function axisPoint(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx);
  const from = 5 * Math.floor(rint(rng, Math.max(lo, -40), Math.min(hi, 30) - 10) / 5), to = from + rng.pick([10, 15, 20]);
  if (from >= 0) return null;
  let v = from;
  for (let t = 0; v % 5 === 0 && t < 30; t++) v = rint(rng, from + 1, to - 1);
  if (v % 5 === 0) return null;
  return nItem(ctx, { answer: v, wrongs: [-v, v + 1, v - 1], question: 'Кое число е отбелязано?', figure: numberLine({ from, to, step: 1, label: 5, point: v }),
    hint: (w) => (w === -v ? 'Вляво от нулата са отрицателните числа.' : 'Преброй деленията от най-близкото число с надпис.'), key: `axis:${from}:${to}:${v}`,
    explain: `Точката е на ${sn(v)}. Вляво от 0 числата са отрицателни.` });
}

function signSort(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), cards = [];
  const pick = (sign) => {
    const v = sign * rint(rng, 1, Math.max(hi, -lo));
    return rng.chance(0.25) ? clean(v + sign * rint(rng, 1, 9) / 10) : v;
  };
  for (let t = 0; cards.length < 6 && t < 60; t++) {
    const sign = cards.filter((c) => c.bin === 0).length < 3 ? 1 : -1, v = pick(sign);
    const text = sign > 0 && rng.chance(0.3) ? `+${sn(v)}` : sn(v);
    if (!cards.some((c) => c.text === text || clean(c.v) === v)) cards.push({ text, bin: sign > 0 ? 0 : 1, v });
  }
  return sortItem(ctx, 'Подреди числата в кутиите.', ['положителни числа', 'отрицателни числа'], cards.map(({ text, bin }) => ({ text, bin })),
    'Положителните числа са по-големи от 0, отрицателните — по-малки от 0. Самата 0 не е нито положително, нито отрицателно число.');
}

function signTF(ctx) {
  const rng = ctx.rng, [, hi] = lim(ctx), a = rint(rng, 1, hi), k = rng.int(5);
  if (k === 0) { const v = rng.chance(0.5) ? a : -a, pos = rng.chance(0.5); return tf(ctx, `${sn(v)} е ${pos ? 'положително' : 'отрицателно'} число.`, (v > 0) === pos, { explain: `${sn(v)} е ${v > 0 ? 'по-голямо' : 'по-малко'} от 0.` }); }
  if (k === 1) return tf(ctx, `0 е ${rng.chance(0.5) ? 'положително' : 'отрицателно'} число.`, false, { explain: '0 не е нито положително, нито отрицателно число.' });
  if (k === 2) { const ok = rng.chance(0.5); return tf(ctx, `${a} градуса под нулата записваме като ${ok ? '−' : '+'}${a} °C.`, ok, { explain: `Под нулата — отрицателно число: −${a} °C.` }); }
  if (k === 3) { const b = rint(rng, 1, hi), ok = rng.chance(0.5); return tf(ctx, ok ? `−${a} < ${b}` : `−${a} > ${b}`, ok, { explain: 'Всяко отрицателно число е по-малко от всяко положително.' }); }
  const ok = rng.chance(0.5);
  return tf(ctx, ok ? `−${a} < 0` : `−${a} > 0`, ok, { explain: 'Отрицателните числа са по-малки от 0.' });
}

const SITUATIONS = [
  (a) => [`Термометърът показва ${a} градуса под нулата. Запиши температурата с число.`, -a, '°C'],
  (a) => [`Термометърът показва ${a} градуса над нулата. Запиши температурата с число.`, a, '°C'],
  (a) => [`Водолаз се спусна на ${a} метра под морското равнище. Запиши с число къде е той спрямо морското равнище.`, -a, 'м'],
  (a) => [`Асансьорът е на ${a} етажа под партера. Партерът е етаж 0. На кой етаж е асансьорът?`, -a, ''],
  (a) => [`Отборът загуби ${a} точки. Запиши промяната с число.`, -a, ''],
  (a) => [`Цената се повиши с ${a} евро. Запиши промяната с число.`, a, '€'],
  (a) => [`Цената намаля с ${a} евро. Запиши промяната с число.`, -a, '€'],
  (a) => [`Птица лети на ${a} метра над морското равнище. Запиши с число къде е тя спрямо морското равнище.`, a, 'м'],
];
function situation(ctx) {
  const k = ctx.rng.int(SITUATIONS.length), a = rint(ctx.rng, 2, Math.min(lim(ctx)[1], 30)), [question, answer, unit] = SITUATIONS[k](a);
  return nItem(ctx, { answer, wrongs: [-answer], hint: 'Помисли: над (повече) или под (по-малко) нулата е?', question, unit: unit || undefined, key: `sit:${k}:${a}`,
    explain: `${answer < 0 ? 'Под нулата, загуба, намаление — отрицателно число' : 'Над нулата, увеличение — положително число'}: ${sn(answer)}.` });
}

// --- противоположни числа и абсолютна стойност ---
function oppCore(ctx) {
  const rng = ctx.rng, a = nz(rng, ...lim(ctx)), k = rng.int(3);
  if (k === 0) return { expr: `|${sn(a)}|`, value: Math.abs(a), wrongs: [-Math.abs(a)], key: `abs:${a}`, hint: 'Абсолютната стойност е разстояние до 0 — не е отрицателна.',
    explain: `|${sn(a)}| = ${Math.abs(a)}: числото е на ${Math.abs(a)} деления от 0.` };
  if (k === 1) return { expr: `−(${sn(a)})`, value: -a, wrongs: [a], key: `neg:${a}`, hint: 'Знакът минус пред скобите дава противоположното число.',
    explain: `−(${sn(a)}) е противоположното на ${sn(a)}, т.е. ${sn(-a)}.` };
  return { expr: `−|${sn(a)}|`, value: -Math.abs(a), wrongs: [Math.abs(a)], key: `nabs:${a}`, hint: 'Първо абсолютната стойност, после знакът минус пред нея.',
    explain: `|${sn(a)}| = ${Math.abs(a)}, затова −|${sn(a)}| = ${sn(-Math.abs(a))}.` };
}
function oppFacts(ctx) {
  if (ctx.rng.chance(0.3)) {
    const a = nz(ctx.rng, ...lim(ctx));
    return nItem(ctx, { answer: -a, wrongs: [a], hint: 'Противоположното число има същата абсолютна стойност и обратния знак.', question: `Кое е противоположното число на ${sn(a)}?`,
      key: `opp:${a}`, explain: `${sn(a)} и ${sn(-a)} са противоположни числа: ${sn(a)} + ${par(-a)} = 0.` });
  }
  return asNumber(oppCore)(ctx);
}
function oppHidden(ctx) {
  const rng = ctx.rng, a = nz(rng, ...lim(ctx));
  if (rng.chance(0.5)) return hiddenNum(ctx, { display: `${sn(a)} + _ = 0`, answer: -a, wrongs: [a], hint: 'Сборът на две противоположни числа е 0.', key: `opp0:${a}`,
    explain: `${sn(a)} + ${par(-a)} = 0: това са противоположни числа.` });
  const b = Math.abs(a);
  return nItem(ctx, { answer: -b, wrongs: [b], hint: 'Търсим отрицателното число.', question: `Кое отрицателно число има абсолютна стойност ${b}?`, key: `absneg:${b}`,
    explain: `|${sn(-b)}| = ${b}. И |${b}| = ${b}, но ${b} е положително.` });
}
function oppCompare(ctx) {
  const x = oppCore(ctx), y = ctx.rng.chance(0.5) ? oppCore(ctx) : null;
  const right = y ? y.expr : sn(nz(ctx.rng, ...lim(ctx))), rv = y ? y.value : Number(right.replace('−', '-'));
  return compareItem(ctx, x.expr, right, x.value, rv, `opp:${x.expr}:${right}`, `${x.expr} = ${sn(x.value)}${y ? `, ${y.expr} = ${sn(y.value)}` : ''}.`);
}
function oppTF(ctx) {
  if (ctx.rng.chance(0.35)) {
    const a = nz(ctx.rng, ...lim(ctx)), ok = ctx.rng.chance(0.5), b = ok ? -a : ctx.rng.pick([a, -a + 1, -a - 1].filter((x) => x !== -a));
    return tf(ctx, `${sn(a)} и ${sn(b)} са противоположни числа.`, ok, { explain: `Противоположното на ${sn(a)} е ${sn(-a)}.` });
  }
  return asTF(oppCore)(ctx);
}

// --- сравняване ---
function ratValue(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), k = rng.int(10);
  if (k < 5) { const v = rint(rng, lo, hi); return { v, text: sn(v) }; }
  if (k < 8) { const v = clean(rint(rng, lo * 10, hi * 10) / 10); return { v, text: sn(v) }; }
  const d = rng.pick(P(ctx).dens || [2, 4]), n = nz(rng, -2 * d, 2 * d);
  return n % d ? { v: n / d, text: frac(n, d) } : { v: n / d, text: sn(n / d) };
}
const cmpWhy = (a, b) => (a < 0 && b < 0 ? 'От две отрицателни числа по-голямо е това с по-малка абсолютна стойност (по-близкото до 0).'
  : (a < 0) !== (b < 0) ? 'Всяко положително число е по-голямо от всяко отрицателно; 0 е между тях.' : 'На числовата ос по-голямото число е вдясно.');
function ratCompare(ctx) {
  const x = ratValue(ctx), y = ctx.rng.chance(0.12) ? x : ratValue(ctx);
  if (x.text === y.text && ctx.rng.chance(0.7)) return null;
  return compareItem(ctx, x.text, y.text, x.v, y.v, `${x.text}:${y.text}`, cmpWhy(x.v, y.v));
}
function ratOrder(ctx) {
  const xs = [];
  for (let t = 0; xs.length < 4 && t < 40; t++) { const x = ratValue(ctx); if (!xs.some((y) => clean(y.v) === clean(x.v))) xs.push(x); }
  if (xs.length < 4 || !xs.some((x) => x.v < 0)) return null;
  const up = ctx.rng.chance(0.6), s = xs.slice().sort((a, b) => (up ? a.v - b.v : b.v - a.v));
  return orderItem(ctx, up ? 'Подреди от най-малкото до най-голямото.' : 'Подреди от най-голямото до най-малкото.', s.map((x) => x.text), `${s.map((x) => x.text).join(up ? ' < ' : ' > ')}`);
}
function ratCompareTF(ctx) {
  const x = ratValue(ctx), y = ratValue(ctx);
  if (clean(x.v) === clean(y.v)) return null;
  const lt = ctx.rng.chance(0.5);
  return tf(ctx, `${x.text} ${lt ? '<' : '>'} ${y.text}`, lt ? x.v < y.v : x.v > y.v, { explain: cmpWhy(x.v, y.v) });
}

// --- събиране и изваждане ---
function addsubCore(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), dec = rng.chance(0.2);
  const one = () => { const v = nz(rng, lo, hi); return dec && rng.chance(0.7) ? clean(v + Math.sign(v) * rint(rng, 1, 9) / 10) : v; };
  let a = one(), b = one();
  if (a > 0 && b > 0) b = -b;
  const op = rng.pick(['+', '-']), bb = op === '+' ? b : -b, v = clean(a + bb);
  const expr = `${sn(a)} ${op === '+' ? '+' : '−'} ${par(b)}`;
  const same = (a < 0) === (bb < 0);
  return { expr, value: v, wrongs: [-v, op === '+' ? a - b : a + b, clean(v - 2 * a)], key: `as:${a}${op}${b}`, decimal: dec,
    hint: (w) => (w === clean(-v) ? 'Провери знака на резултата.' : 'Изваждането на число е събиране с противоположното му: a − b = a + (−b).'),
    explain: `${op === '-' ? `${expr} = ${sn(a)} + ${par(bb)} = ` : `${expr} = `}${sn(v)}. ${same ? 'Еднакви знаци: събираме абсолютните стойности и пишем общия знак.'
      : 'Различни знаци: от по-голямата абсолютна стойност изваждаме по-малката и пишем знака на числото с по-голяма абсолютна стойност.'}`,
    parts: { a, op, b, v } };
}
function addsubHidden(ctx) {
  const c = addsubCore(ctx), { a, op, b, v } = c.parts, first = ctx.rng.chance(0.4), o = op === '+' ? '+' : '−';
  return hiddenNum(ctx, { display: first ? `_ ${o} ${par(b)} = ${sn(v)}` : `${sn(a)} ${o} _ = ${sn(v)}`, answer: first ? a : b, decimal: c.decimal,
    wrongs: first ? [-a, op === '+' ? v + b : v - b] : [-b], hint: 'Провери с обратното действие.', key: `${c.key}:${first}`, explain: c.explain });
}

// --- умножение и деление ---
function muldivCore(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), dec = rng.chance(0.15);
  let a = nz(rng, lo, hi), b = nz(rng, lo, hi);
  if (a > 0 && b > 0) (rng.chance(0.5) ? (a = -a) : (b = -b));
  if (dec) a = clean(a / 10);
  const div = rng.chance(0.45), v = clean(a * b);
  const expr = div ? `${sn(v)} : ${par(b)}` : `${par(a)} · ${par(b)}`, value = div ? a : v;
  const neg = (div ? v < 0 : a < 0) !== (b < 0);
  return { expr, value, wrongs: [-value, div ? clean(v - b) : clean(a + b)], key: `md:${a}:${b}:${div}`, decimal: dec,
    hint: (w) => (w === clean(-value) ? 'Еднакви знаци — положителен резултат; различни знаци — отрицателен.' : div ? 'Това е деление, не изваждане.' : 'Това е умножение, не събиране.'),
    explain: `${expr} = ${sn(value)}: ${neg ? 'различни знаци — резултатът е отрицателен' : 'еднакви знаци — резултатът е положителен'}.`, parts: { a, b, v, div } };
}
function muldivHidden(ctx) {
  const c = muldivCore(ctx), { a, b, v, div } = c.parts;
  return hiddenNum(ctx, { display: div ? `${sn(v)} : _ = ${sn(a)}` : `${par(a)} · _ = ${sn(v)}`, answer: b, wrongs: [-b], decimal: c.decimal,
    hint: 'Провери знака: еднакви знаци дават положителен резултат.', key: c.key, explain: c.explain });
}
function muldivSort(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), cards = [];
  for (let t = 0; cards.length < 6 && t < 80; t++) {
    const n = rng.chance(0.3) ? 3 : 2, xs = Array.from({ length: n }, () => nz(rng, lo, hi));
    const neg = xs.filter((x) => x < 0).length % 2 === 1, bin = neg ? 1 : 0;
    if (cards.filter((c) => c.bin === bin).length >= 3) continue;
    const text = n === 2 && rng.chance(0.4) ? `${sn(xs[0] * xs[1])} : ${par(xs[1])}` : xs.map(par).join(' · ');
    if (!cards.some((c) => c.text === text)) cards.push({ text, bin });
  }
  return sortItem(ctx, 'Какъв ще е знакът на резултата? Не е нужно да смяташ.', ['положителен резултат', 'отрицателен резултат'], cards,
    'Броим отрицателните числа: четен брой — резултатът е положителен, нечетен брой — отрицателен.');
}

// --- числови изрази ---
const EXPR = [
  (a, b, c) => [`${sn(a)} + ${par(b)} · ${par(c)}`, a + b * c, (a + b) * c],
  (a, b, c) => [`(${sn(a)} + ${par(b)}) · ${par(c)}`, (a + b) * c, a + b * c],
  (a, b, c) => [`${sn(a)} − ${par(b)} · ${par(c)}`, a - b * c, (a - b) * c],
  (a, b, c) => [`${sn(a)} − (${sn(b)} − ${par(c)})`, a - (b - c), a - b - c],
  (a, b, c) => [`${par(a)} · ${par(b)} − ${par(b * c)} : ${par(c)}`, a * b - b, (a * b - b * c) / c],
  (a, b, c) => [`${sn(b * c)} : ${par(c)} + ${par(a)}`, b + a, b * c / (c + a)],
];
function exprCore(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx);
  if (rng.chance(0.15)) {   // рационално смятане: 25 · 4 = 100
    const [x, y] = rng.pick([[25, 4], [5, 20], [50, 2], [125, 8]]), z = nz(rng, -9, 9), s1 = rng.chance(0.5) ? -1 : 1, s2 = rng.chance(0.5) ? -1 : 1;
    const v = s1 * x * z * s2 * y;
    return { expr: `${par(s1 * x)} · ${par(z)} · ${par(s2 * y)}`, value: v, wrongs: [-v, v + 100 * Math.sign(v)], key: `rx:${s1 * x}:${z}:${s2 * y}`,
      hint: 'Смени местата на множителите: ' + `${par(s1 * x)} · ${par(s2 * y)} = ${sn(s1 * s2 * x * y)}.`,
      explain: `Разместваме множителите: ${par(s1 * x)} · ${par(s2 * y)} · ${par(z)} = ${sn(s1 * s2 * x * y)} · ${par(z)} = ${sn(v)}.` };
  }
  const k = rng.int(EXPR.length), a = nz(rng, lo, hi), b = nz(rng, lo, hi), c = nz(rng, lo, hi);
  if (k === 5 && c + a === 0) return null;
  const [expr, v, ltr] = EXPR[k](a, b, c);
  if (!Number.isInteger(v)) return null;
  return { expr, value: v, wrongs: [Number.isInteger(ltr) ? ltr : null, -v].filter((x) => x != null), key: `ex:${k}:${a}:${b}:${c}`,
    hint: (w) => (w === -v ? 'Провери знаците.' : 'Първо умножение и деление, после събиране и изваждане — освен ако има скоби.'),
    explain: `${expr} = ${sn(v)}. Първо скобите, после умножение и деление, накрая събиране и изваждане.` };
}
function exprCompare(ctx) {
  const c = exprCore(ctx);
  if (!c) return null;
  const n = c.value + ctx.rng.pick([0, 1, -1, 2, -2]);
  return compareItem(ctx, c.expr, sn(n), c.value, n, `${c.key}:${n}`, `${c.expr} = ${sn(c.value)}.`);
}

// --- неизвестно събираемо и неизвестен множител ---
function unknownCore(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), x = nz(rng, lo, hi), a = nz(rng, lo, hi), k = rng.int(4);
  if (k < 2) {
    const b = x + a, eq = k ? `x + ${par(a)} = ${sn(b)}` : `${sn(a)} + x = ${sn(b)}`;
    return { eq, x, wrongs: [b + a, -x], kind: 'add', a, b, key: `ux:${k}:${a}:${b}`, hint: 'Неизвестното събираемо = сборът − известното събираемо.',
      explain: `x = ${sn(b)} − ${par(a)} = ${sn(x)}. Проверка: ${k ? `${sn(x)} + ${par(a)}` : `${sn(a)} + ${par(x)}`} = ${sn(b)}.` };
  }
  if (Math.abs(a) === 1) return null;
  const b = x * a, eq = k === 2 ? `${par(a)} · x = ${sn(b)}` : `x · ${par(a)} = ${sn(b)}`;
  return { eq, x, wrongs: [-x, b - a], kind: 'mul', a, b, key: `ux:${k}:${a}:${b}`, hint: 'Неизвестният множител = произведението : известния множител.',
    explain: `x = ${sn(b)} : ${par(a)} = ${sn(x)}. Проверка: ${sn(x)} · ${par(a)} = ${sn(b)}.` };
}
function unknownHidden(ctx) {
  const c = unknownCore(ctx);
  if (!c) return null;
  return hiddenNum(ctx, { display: c.eq.replace('x', '_'), answer: c.x, wrongs: c.wrongs, hint: c.hint, key: c.key, explain: c.explain });
}
function unknownTF(ctx) {
  const c = unknownCore(ctx);
  if (!c) return null;
  const ok = ctx.rng.chance(0.5), shown = ok ? c.x : ctx.rng.pick(c.wrongs.filter((w) => w !== c.x));
  return tf(ctx, `Ако ${c.eq}, то x = ${sn(shown)}.`, ok, { explain: c.explain });
}
function unknownHunt(ctx) {
  return hunt(ctx, () => {
    const c = unknownCore(ctx), w = c && c.wrongs.find((v) => v !== c.x);
    return c && w != null ? { text: `${c.eq} → x = ${sn(c.x)}`, wrong: `${c.eq} → x = ${sn(w)}` } : null;
  }, 3);
}
function unknownWords(ctx) {
  const c = unknownCore(ctx);
  if (!c) return null;
  const q = c.kind === 'add' ? `Към едно число прибавили ${sn(c.a)} и получили ${sn(c.b)}. Кое е числото?` : `Едно число умножили по ${sn(c.a)} и получили ${sn(c.b)}. Кое е числото?`;
  return nItem(ctx, { answer: c.x, wrongs: c.wrongs, hint: c.hint, question: q, key: `w:${c.key}`, explain: c.explain });
}

// --- координати ---
const QN = ['I', 'II', 'III', 'IV'];
const quadrant = (x, y) => (x > 0 ? (y > 0 ? 0 : 3) : y > 0 ? 1 : 2);
const pt = (x, y) => `(${sn(x)}; ${sn(y)})`;
function rpt(ctx, zero = false) {
  const r = Math.min(6, lim(ctx)[1]);
  return [zero ? rint(ctx.rng, -r, r) : nz(ctx.rng, -r, r), zero ? rint(ctx.rng, -r, r) : nz(ctx.rng, -r, r)];
}
function coordChoice(ctx) {
  const [x, y] = rpt(ctx), right = pt(x, y);
  const wrongs = uniq([pt(y, x), pt(-x, y), pt(x, -y), pt(-x, -y)]).filter((w) => w !== right);
  return choice(ctx.rng, right, ctx.rng.shuffle(wrongs).slice(0, 3), { question: 'Какви са координатите на точка A?', figure: coordPlane([{ x, y, name: 'A' }]),
    key: `crd:${x}:${y}`, explain: `A${right}: първо абсцисата (по оста x), после ординатата (по оста y).` });
}
function coordHidden(ctx) {
  const [x, y] = rpt(ctx, true), first = ctx.rng.chance(0.5);
  if (x === 0 && y === 0) return null;
  return nItem(ctx, { answer: first ? x : y, wrongs: [first ? y : x, first ? -x : -y], question: `Каква е ${first ? 'абсцисата' : 'ординатата'} на точка A?`,
    figure: coordPlane([{ x, y, name: 'A' }]), hint: 'Абсцисата е първата координата (по оста x), ординатата — втората (по оста y).', key: `crdh:${x}:${y}:${first}`,
    explain: `A${pt(x, y)}: абсцисата е ${sn(x)}, ординатата е ${sn(y)}.` });
}
function quadrantSort(ctx) {
  const qs = ctx.rng.sample([0, 1, 2, 3], 3), cards = [], used = new Set();
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  for (let t = 0; cards.length < 6 && t < 100; t++) {
    const [x, y] = rpt(ctx), q = quadrant(x, y), bi = qs.indexOf(q);
    if (bi < 0 || cards.filter((c) => c.bin === bi).length >= 2 || used.has(`${x};${y}`)) continue;
    used.add(`${x};${y}`);
    cards.push({ text: `${letters[cards.length]}${pt(x, y)}`, bin: bi });
  }
  return sortItem(ctx, 'В кой квадрант е всяка точка?', qs.map((q) => `${QN[q]} квадрант`), cards,
    'I: x > 0, y > 0; II: x < 0, y > 0; III: x < 0, y < 0; IV: x > 0, y < 0.');
}
function coordTF(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.3)) {
    const v = nz(rng, -6, 6), onX = rng.chance(0.5), say = rng.chance(0.5);
    const p = onX ? pt(v, 0) : pt(0, v);
    return tf(ctx, `Точка ${p} лежи на ${say ? 'абсцисната' : 'ординатната'} ос.`, say === onX, { explain: `Точките с ордината 0 са на абсцисната ос, с абсциса 0 — на ординатната.` });
  }
  const [x, y] = rpt(ctx), q = quadrant(x, y), ok = rng.chance(0.5), s = ok ? q : rng.pick([0, 1, 2, 3].filter((k) => k !== q));
  return tf(ctx, `Точка M${pt(x, y)} е в ${QN[s]} квадрант.`, ok, { explain: `M${pt(x, y)} е в ${QN[q]} квадрант.`, figure: coordPlane([{ x, y, name: 'M' }]) });
}

// --- симетрични точки ---
const SYM6 = { x: 'абсцисната ос', y: 'ординатната ос', o: 'координатното начало' };
const reflect = (x, y, k) => (k === 'x' ? [x, -y] : k === 'y' ? [-x, y] : [-x, -y]);
function symChoice(ctx) {
  const [x, y] = rpt(ctx), k = ctx.rng.pick(['x', 'y', 'o']), [bx, by] = reflect(x, y, k);
  return choice(ctx.rng, SYM6[k], Object.values(SYM6).filter((v) => v !== SYM6[k]), { question: 'Спрямо какво точка B е симетрична на точка A?',
    figure: coordPlane([{ x, y, name: 'A' }, { x: bx, y: by, name: 'B' }]), key: `sym:${x}:${y}:${k}`,
    explain: { x: 'Спрямо абсцисната ос сменя знака си само ординатата.', y: 'Спрямо ординатната ос сменя знака си само абсцисата.', o: 'Спрямо координатното начало сменят знака си и двете координати.' }[k] });
}
function symHidden(ctx) {
  const [x, y] = rpt(ctx), k = ctx.rng.pick(['x', 'y', 'o']), [bx, by] = reflect(x, y, k), first = ctx.rng.chance(0.5);
  return nItem(ctx, { answer: first ? bx : by, wrongs: [first ? x : y, first ? -bx : -by], question: `Точка B е симетрична на A${pt(x, y)} спрямо ${SYM6[k]}. Каква е ${first ? 'абсцисата' : 'ординатата'} на B?`,
    hint: 'Спрямо Ox сменяме знака на y, спрямо Oy — на x, спрямо O — и на двете.', key: `symh:${x}:${y}:${k}:${first}`, explain: `B${pt(bx, by)}.` });
}
function symTF(ctx) {
  const [x, y] = rpt(ctx), k = ctx.rng.pick(['x', 'y', 'o']), ok = ctx.rng.chance(0.5);
  const s = ok ? k : ctx.rng.pick(['x', 'y', 'o'].filter((j) => j !== k)), [bx, by] = reflect(x, y, s);
  return tf(ctx, `Симетричната на A${pt(x, y)} спрямо ${SYM6[k]} е точката ${pt(bx, by)}.`, ok, { explain: `Симетричната на A спрямо ${SYM6[k]} е ${pt(...reflect(x, y, k))}.` });
}
function rectInPlane(ctx) {
  const rng = ctx.rng, x1 = rint(rng, -6, 3), y1 = rint(rng, -6, 3), x2 = x1 + rint(rng, 2, Math.min(6, 6 - x1)), y2 = y1 + rint(rng, 2, Math.min(6, 6 - y1));
  const w = x2 - x1, h = y2 - y1, side = rng.chance(0.3);
  const P4 = [{ x: x1, y: y1, name: 'A' }, { x: x2, y: y1, name: 'B' }, { x: x2, y: y2, name: 'C' }, { x: x1, y: y2, name: 'D' }];
  return nItem(ctx, { answer: side ? w : 2 * (w + h), wrongs: side ? [x2 + x1, h] : [w * h, w + h], signed: false, unit: 'см',
    question: `Правоъгълникът има върхове A${pt(x1, y1)}, B${pt(x2, y1)}, C${pt(x2, y2)}, D${pt(x1, y2)}. Едно деление е 1 см. ${side ? 'Колко е страната AB?' : 'Колко е обиколката му?'}`,
    hint: side ? 'Дължината на AB е разликата на абсцисите на B и A.' : 'Обиколката е сборът от дължините на четирите страни.', figure: coordPlane([], { poly: P4 }),
    key: `rect:${x1}:${y1}:${x2}:${y2}:${side}`, explain: `AB = ${sn(x2)} − ${par(x1)} = ${w} см, BC = ${sn(y2)} − ${par(y1)} = ${h} см${side ? '' : `; обиколката е 2 · (${w} + ${h}) = ${2 * (w + h)} см`}.` });
}

// --- <, >, ≤, ≥, ≠, „и“, „или“, отрицание ---
const REL = { '<': (a, b) => a < b, '>': (a, b) => a > b, '≤': (a, b) => a <= b, '≥': (a, b) => a >= b, '≠': (a, b) => a !== b };
const NEG = { '<': '≥', '>': '≤', '≤': '>', '≥': '<' };
function relStatement(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), a = rint(rng, lo, hi), b = rng.chance(0.3) ? a : rint(rng, lo, hi), r = rng.pick(Object.keys(REL));
  return { text: `${sn(a)} ${r} ${sn(b)}`, ok: REL[r](a, b), r };
}
function logicStatement(ctx) {
  const s1 = relStatement(ctx);
  if (ctx.rng.chance(0.55)) return { ...s1, why: { '≤': '„≤“ значи „по-малко или равно“.', '≥': '„≥“ значи „по-голямо или равно“.', '≠': '„≠“ значи „различно от“.' }[s1.r] || 'Сравни двете числа.' };
  const s2 = relStatement(ctx), and = ctx.rng.chance(0.5);
  return { text: `${s1.text} ${and ? 'и' : 'или'} ${s2.text}`, ok: and ? s1.ok && s2.ok : s1.ok || s2.ok,
    why: `${s1.text} е ${s1.ok ? 'вярно' : 'невярно'}, ${s2.text} е ${s2.ok ? 'вярно' : 'невярно'}. ${and ? 'Съждение с „и“ е вярно, когато са верни и двете части.' : 'Съждение с „или“ е вярно, когато е вярна поне едната част.'}` };
}
const logicTF = (ctx) => { const s = logicStatement(ctx); return tf(ctx, s.text, s.ok, { explain: s.why }); };
function logicSort(ctx) {
  const cards = [];
  for (let t = 0; cards.length < 6 && t < 80; t++) {
    const s = logicStatement(ctx), bin = s.ok ? 0 : 1;
    if (cards.filter((c) => c.bin === bin).length < 3 && !cards.some((c) => c.text === s.text)) cards.push({ text: s.text, bin });
  }
  return sortItem(ctx, 'Кое съждение е вярно и кое не?', ['вярно', 'невярно'], cards, 'С „и“ трябва да са верни и двете части, с „или“ — поне едната. „≤“ и „≥“ са верни и при равенство.');
}
function negation(ctx) {
  const rng = ctx.rng, r = rng.pick(Object.keys(NEG)), c = nz(rng, ...lim(ctx)), v = rng.pick(['x', 'a', 'y']);
  const right = `${v} ${NEG[r]} ${sn(c)}`, wrongs = ['<', '>', '≤', '≥', '≠'].filter((s) => s !== NEG[r] && s !== r).map((s) => `${v} ${s} ${sn(c)}`);
  return choice(rng, right, rng.shuffle(wrongs).slice(0, 3), { question: `Кое е отрицанието на съждението „${v} ${r} ${sn(c)}“?`, optionStyle: 'sentence', key: `neg:${v}${r}${c}`,
    explain: `Отрицанието на „${r}“ е „${NEG[r]}“: точно едното от двете е вярно.` });
}
function negationHunt(ctx) {
  const it = hunt(ctx, () => {
    const r = ctx.rng.pick(Object.keys(NEG)), c = nz(ctx.rng, ...lim(ctx)), bad = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' }[r];
    return { text: `не (x ${r} ${sn(c)}) е x ${NEG[r]} ${sn(c)}`, wrong: `не (x ${r} ${sn(c)}) е x ${bad} ${sn(c)}` };
  }, 3);
  return it && { ...it, question: 'Има ли грешно отрицание? Докосни го.', explain: 'Отрицанието на < е ≥, на > е ≤ (и обратно).' };
}

// =====================================================================================================================
// 2. Степенуване
// =====================================================================================================================
const expand = (b, e) => Array(e).fill(par(b)).join(' · ');
function powCore(ctx) {
  const rng = ctx.rng, p = P(ctx), b = rng.chance(0.06) ? rng.pick([0, 1]) : rint(rng, p.min ?? 2, p.max ?? 10);
  let emax = 2;
  while (emax < (p.exps ?? 6) && b ** (emax + 1) <= 100000) emax++;
  const e = rint(rng, 2, b < 2 ? 9 : emax), v = b ** e;
  return { expr: pw(b, e), value: v, wrongs: [b * e, b ** (e - 1), e ** b <= 1e6 ? e ** b : null].filter((x) => x != null), key: `pw:${b}:${e}`, signed: false,
    hint: (w) => (w === b * e ? `${pw(b, e)} не е ${b} · ${e}, а ${e} множителя ${b}.` : 'Преброй множителите: степенният показател казва колко са.'),
    explain: `${pw(b, e)} = ${expand(b, e)} = ${sn(v)}: основата ${b}, степенният показател ${e}.`, parts: { b, e, v } };
}
function powHidden(ctx) {
  const c = powCore(ctx), { b, e, v } = c.parts;
  if (b < 2) return null;
  if (ctx.rng.chance(0.5)) return hiddenNum(ctx, { display: `${b}ⁿ = ${sn(v)}, n = _`, answer: e, wrongs: [v / b], signed: false, key: `e:${c.key}`, question: 'Какъв е степенният показател n?', explain: c.explain });
  return hiddenNum(ctx, { display: `_${sup(e)} = ${sn(v)}`, answer: b, wrongs: [v / e], signed: false, key: `b:${c.key}`, question: 'Каква е основата?', explain: c.explain });
}
function powCompare(ctx) {
  const rng = ctx.rng, a = rint(rng, 2, 6), b = rint(rng, 2, 6);
  if (a === b) return null;
  const [l, r] = rng.chance(0.6) ? [[a, b], [b, a]] : [[a, b], [a, rint(rng, 2, 6)]];
  const lv = l[0] ** l[1], rv = r[0] ** r[1];
  return compareItem(ctx, pw(...l), pw(...r), lv, rv, `${l}:${r}`, `${pw(...l)} = ${sn(lv)}, ${pw(...r)} = ${sn(rv)}.`);
}
function powBuild(ctx) {
  const c = powCore(ctx), { b, e } = c.parts;
  if (b < 2 || b === e) return null;
  return choice(ctx.rng, pw(b, e), [pw(e, b), `${b} · ${e}`, pw(b, e + 1)], { question: 'Как се записва произведението като степен?', display: expand(b, e),
    key: `bld:${b}:${e}`, explain: `${e} множителя, всеки ${b}: ${pw(b, e)}.` });
}

// --- действия със степени ---
const LET = ['a', 'x', 'b', 'y'];
function rulesCore(ctx) {
  const rng = ctx.rng, m = rint(rng, 2, 9), n = rint(rng, 2, 7), L = rng.pick(LET), k = rng.int(4), show = (e) => `${L}${sup(e)}`;
  if (k === 0) return { expr: `${L}${sup(m)} · ${L}${sup(n)}`, value: m + n, wrongs: [m * n, Math.abs(m - n)], show, key: `rm:${L}${m}:${n}`, exp: true,
    hint: 'При умножение на степени с равни основи степенните показатели се събират.', explain: `${L}${sup(m)} · ${L}${sup(n)} = ${L}${sup(m + n)}: показателите се събират.` };
  if (k === 1) {
    const [p, q] = m > n ? [m, n] : [n + m, n];
    return { expr: `${L}${sup(p)} : ${L}${sup(q)}`, value: p - q, wrongs: [p + q, p % q === 0 ? p / q : p * q], show, key: `rd:${L}${p}:${q}`, exp: true,
      hint: 'При деление на степени с равни основи показателите се изваждат.', explain: `${L}${sup(p)} : ${L}${sup(q)} = ${L}${sup(p - q)}: показателите се изваждат.` };
  }
  if (k === 2) return { expr: `(${L}${sup(m)})${sup(n)}`, value: m * n, wrongs: [m + n, m ** n <= 99 ? m ** n : m * n + 1], show, key: `rp:${L}${m}:${n}`, exp: true,
    hint: 'Степен на степен: показателите се умножават.', explain: `(${L}${sup(m)})${sup(n)} = ${L}${sup(m * n)}: показателите се умножават.` };
  return { expr: `(2${L})${sup(n)}`, value: 2 ** n, wrongs: [2 * n, 2], show: (v) => `${v}${L}${sup(n)}`, key: `rq:${L}${n}`,
    hint: 'Степенуваме всеки множител: (2a)ⁿ = 2ⁿ · aⁿ.', explain: `(2${L})${sup(n)} = 2${sup(n)} · ${L}${sup(n)} = ${2 ** n}${L}${sup(n)}.` };
}
function rulesHidden(ctx) {
  const c = rulesCore(ctx);
  if (!c.exp) return null;
  const L = c.expr.match(/[a-z]/)[0];
  return hiddenNum(ctx, { display: `${c.expr} = ${L}ⁿ, n = _`, answer: c.value, wrongs: c.wrongs, hint: c.hint, signed: false, key: c.key, question: 'Какъв е степенният показател n?', explain: c.explain });
}
function rulesNum(ctx) {
  const rng = ctx.rng, k = rng.int(4);
  if (k === 0) { const b = rng.pick([2, 3, 5, 10]), p = rint(rng, 4, 10), q = rint(rng, 1, p - 1); if (b ** (p - q) > 100000) return null;
    return nItem(ctx, { answer: b ** (p - q), wrongs: [b ** (p + q) <= 1e7 ? b ** (p + q) : null, b ** Math.round(p / q)].filter(Boolean), signed: false, display: `${b}${sup(p)} : ${b}${sup(q)} = _`, question: 'Пресметни.',
      hint: 'Първо приложи правилото: показателите се изваждат.', key: `rn0:${b}:${p}:${q}`, explain: `${b}${sup(p)} : ${b}${sup(q)} = ${b}${sup(p - q)} = ${sn(b ** (p - q))}.` }); }
  if (k === 1) { const b = rng.pick([2, 3]), m = rint(rng, 2, 3), n = rint(rng, 2, 3); if (b ** (m * n) > 100000) return null;
    return nItem(ctx, { answer: b ** (m * n), wrongs: [b ** (m + n)], signed: false, display: `(${b}${sup(m)})${sup(n)} = _`, question: 'Пресметни.', hint: 'Степен на степен: показателите се умножават.',
      key: `rn1:${b}:${m}:${n}`, explain: `(${b}${sup(m)})${sup(n)} = ${b}${sup(m * n)} = ${sn(b ** (m * n))}.` }); }
  const [x, y] = rng.pick([[5, 2], [2, 5], [25, 4], [4, 25], [20, 5], [50, 2]]), n = rint(rng, 2, x * y === 100 ? 3 : 4);
  const v = (x * y) ** n;
  if (v > 1e7) return null;
  return nItem(ctx, { answer: v, wrongs: [x * y * n, (x + y) ** n].filter((w) => w <= 1e8), signed: false, display: `${x}${sup(n)} · ${y}${sup(n)} = _`, question: 'Пресметни рационално.',
    hint: `aⁿ · bⁿ = (a · b)ⁿ: ${x}${sup(n)} · ${y}${sup(n)} = ${x * y}${sup(n)}.`, key: `rn2:${x}:${y}:${n}`, explain: `${x}${sup(n)} · ${y}${sup(n)} = (${x} · ${y})${sup(n)} = ${x * y}${sup(n)} = ${sn(v)}.` });
}

// --- степени на рационални числа ---
function ratPowCore(ctx, frac0 = false) {
  const rng = ctx.rng, k = rng.int(frac0 ? 4 : 3);
  if (k === 0) {   // (−b)ⁿ
    const b = rint(rng, 1, 6), e = rint(rng, 2, b === 1 ? 9 : b > 4 ? 3 : 5), v = (-b) ** e;
    return { expr: pw(-b, e), value: v, wrongs: [-v, -b * e], key: `rp:-${b}:${e}`, hint: (w) => (w === -v ? 'Четен показател — положителен резултат; нечетен — отрицателен.' : `Това не е ${par(-b)} · ${e}.`),
      explain: `${pw(-b, e)} = ${expand(-b, e)} = ${sn(v)}: ${e % 2 ? 'нечетен' : 'четен'} брой отрицателни множители.` };
  }
  if (k === 1) {   // −bⁿ
    const b = rint(rng, 2, 5), e = rint(rng, 2, b > 3 ? 3 : 4), v = -(b ** e);
    return { expr: `−${b}${sup(e)}`, value: v, wrongs: [-v], key: `rn:${b}:${e}`, hint: 'Степенува се само числото след минуса: −aⁿ = −(aⁿ).',
      explain: `−${b}${sup(e)} = −(${b}${sup(e)}) = ${sn(v)}. Различно е от ${pw(-b, e)} = ${sn((-b) ** e)}.` };
  }
  if (k === 2) {   // (0,b)ⁿ, (−0,b)ⁿ
    const d = rng.pick([0.1, 0.2, 0.3, 0.5, 1.5]), s = rng.chance(0.4) ? -1 : 1, e = d === 0.1 ? rint(rng, 2, 4) : 2 + rng.int(d === 1.5 ? 1 : 2), b = s * d, v = clean(b ** e);
    return { expr: pw(b, e), value: v, wrongs: [clean(b * e), -v], key: `rd:${b}:${e}`, decimal: true, hint: (w) => (w === clean(-v) ? 'Провери знака.' : `Това не е ${par(b)} · ${e}.`),
      explain: `${pw(b, e)} = ${expand(b, e)} = ${sn(v)}.` };
  }
  const n = rint(rng, 1, 4), d = rng.pick(P(ctx).dens || [2, 3]), e = rint(rng, 2, 3), s = rng.chance(0.4) ? -1 : 1;
  if (gcd(n, d) !== 1) return null;
  const v = frac((s * n) ** e, d ** e);
  return { expr: pw(frac(s * n, d), e), value: v, wrongs: [frac((s * n) ** e, d), frac(s * n * e, d * e), frac(-((s * n) ** e), d ** e)], show: (x) => x, key: `rf:${s * n}/${d}:${e}`,
    explain: `Степенуваме числителя и знаменателя: ${pw(frac(s * n, d), e)} = ${v}.`, isFrac: true };
}
const ratPowTF = (ctx) => {
  const c = ratPowCore(ctx, true);
  if (!c) return null;
  if (!c.isFrac) return asTF(() => c)(ctx);
  const ws = uniq(c.wrongs).filter((w) => w !== c.value), ok = ctx.rng.chance(0.5);
  return tf(ctx, `${c.expr} = ${ok ? c.value : ctx.rng.pick(ws)}`, ok, { explain: c.explain });
};
function ratPowSort(ctx) {
  const rng = ctx.rng, cards = [];
  for (let t = 0; cards.length < 6 && t < 80; t++) {
    const b = rint(rng, 1, 9), e = rint(rng, 2, b === 1 ? 99 : 7), k = rng.int(3);
    const [text, v] = k === 0 ? [pw(-b, e), (-1) ** e] : k === 1 ? [`−${b}${sup(e)}`, -1] : [`−${pw(-b, e)}`, -((-1) ** e)];
    const bin = v > 0 ? 0 : 1;
    if (cards.filter((c) => c.bin === bin).length < 3 && !cards.some((c) => c.text === text)) cards.push({ text, bin });
  }
  return sortItem(ctx, 'Какъв е знакът на степента? Не е нужно да смяташ.', ['положително', 'отрицателно'], cards,
    'Отрицателно число на четна степен е положително, на нечетна — отрицателно. −aⁿ е винаги отрицателно (за a ≠ 0).');
}
function ratPowCompare(ctx) {
  const x = ratPowCore(ctx), y = ratPowCore(ctx);
  if (!x || !y || x.expr === y.expr) return null;
  return compareItem(ctx, x.expr, y.expr, x.value, y.value, `${x.key}:${y.key}`, `${x.expr} = ${sn(x.value)}, ${y.expr} = ${sn(y.value)}.`);
}

// --- изрази със степени ---
function powExprCore(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), a = nz(rng, lo, hi), b = nz(rng, lo, hi), c = nz(rng, lo, hi), k = rng.int(5);
  const F = [
    () => [`${pw(a, 2)} + ${par(b)} · ${par(c)}`, a * a + b * c, (a * a + b) * c, 'Първо степенуване, после умножение, накрая събиране.'],
    () => [`(${sn(a)} + ${par(b)})${sup(2)}`, (a + b) ** 2, a * a + b * b, 'Първо пресмятаме в скобите, после степенуваме.'],
    () => [`−${Math.abs(a)}${sup(2)} + ${par(b)}`, -(a * a) + b, a * a + b, '−a² = −(a²): минусът не се степенува.'],
    () => [`${par(a)} · ${pw(b, 3)}`, a * b ** 3, (a * b) ** 3, 'Степенува се само основата, не произведението.'],
    () => [`${pw(a, 3)} − ${pw(b, 2)}`, a ** 3 - b * b, a * 3 - b * 2, 'aⁿ е произведение от n равни множители, не a · n.'],
  ];
  const [expr, v, w, why] = F[k]();
  return { expr, value: v, wrongs: [w, -v], key: `pe:${k}:${a}:${b}:${c}`, hint: (x) => (x === -v ? 'Провери знаците.' : why), explain: `${expr} = ${sn(v)}. ${why}` };
}
function powExprCompare(ctx) {
  const rng = ctx.rng, a = nz(rng, -6, 6), b = nz(rng, -6, 6), k = rng.int(2);
  const [l, lv, r, rv] = k ? [`(${sn(a)} + ${par(b)})${sup(2)}`, (a + b) ** 2, `${pw(a, 2)} + ${pw(b, 2)}`, a * a + b * b]
    : [pw(-Math.abs(a), 2), a * a, `−${Math.abs(a)}${sup(2)}`, -(a * a)];
  return compareItem(ctx, l, r, lv, rv, `pec:${k}:${a}:${b}`, `${l} = ${sn(lv)}, ${r} = ${sn(rv)}.`);
}

// --- прости множители ---
const PRIMES = [2, 3, 5, 7, 11, 13];
function factorize(n) { const f = []; for (const p of PRIMES) { let e = 0; while (n % p === 0) { n /= p; e++; } if (e) f.push([p, e]); } return n === 1 ? f : null; }
const fstr = (f) => f.map(([p, e]) => (e > 1 ? `${p}${sup(e)}` : String(p))).join(' · ');
function compositeFor(ctx) {
  const rng = ctx.rng, lo = P(ctx).min ?? 12, hi = P(ctx).max ?? 600;
  for (let t = 0; t < 60; t++) {
    const n = rint(rng, lo, hi), f = factorize(n);
    if (f && (f.length >= 2 || f[0][1] >= 3) && f.some(([, e]) => e >= 2)) return { n, f };
  }
  return null;
}
function primesWrongs({ f }) {
  const right = fstr(f), wrongs = [];
  const i = f.findIndex(([, e]) => e >= 2), [p, e] = f[i];
  wrongs.push(fstr(f.map((x, j) => (j === i ? [x[0], x[1] + 1] : x))));
  wrongs.push([String(p ** e), ...f.filter((_, j) => j !== i).map(([q, k]) => (k > 1 ? `${q}${sup(k)}` : String(q)))].join(' · '));
  wrongs.push(fstr(f.map((x, j) => (j === i ? [x[0], x[1] - 1] : x)).filter(([, k]) => k > 0)) + (e === 2 ? ` · ${p * 2}` : ''));
  wrongs.push(f.map(([q, k]) => `${q} · ${k}`).join(' · '));
  return uniq(wrongs).filter((w) => w !== right).slice(0, 3);
}
function primesBuild(ctx) {
  const c = compositeFor(ctx);
  if (!c) return null;
  const { n, f } = c, right = fstr(f), ws = primesWrongs(c);
  return choice(ctx.rng, right, ws, { question: `Как се разлага ${n} на прости множители?`, optionStyle: 'sentence', key: `fac:${n}`,
    explain: `${n} = ${right}. Всички множители трябва да са прости числа, а произведението им — равно на ${n}.` });
}
function primesHidden(ctx) {
  const c = compositeFor(ctx);
  if (!c) return null;
  const i = c.f.findIndex(([, e]) => e >= 2), shown = c.f.map(([p, e], j) => (j === i ? `${p}ⁿ` : e > 1 ? `${p}${sup(e)}` : String(p))).join(' · ');
  return hiddenNum(ctx, { display: `${c.n} = ${shown}, n = _`, answer: c.f[i][1], wrongs: [c.f[i][1] + 1, c.f[i][0]], signed: false, question: 'Какъв е степенният показател n?',
    hint: `Дели ${c.n} на ${c.f[i][0]}, докато може, и броиш колко пъти.`, key: `fh:${c.n}`, explain: `${c.n} = ${fstr(c.f)}.` });
}
const isPrime = (n) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((d) => n % d);
const TRICKY = [51, 57, 87, 91, 49, 77, 39, 63, 21, 27, 33, 69, 93, 81];
function primesSort(ctx) {
  const rng = ctx.rng, cards = [];
  for (let t = 0; cards.length < 6 && t < 100; t++) {
    const n = rng.chance(0.35) ? rng.pick(TRICKY) : rint(rng, 2, 100), bin = isPrime(n) ? 0 : 1;
    if (n > 1 && cards.filter((c) => c.bin === bin).length < 3 && !cards.some((c) => c.text === String(n))) cards.push({ text: String(n), bin });
  }
  return sortItem(ctx, 'Кои числа са прости и кои — съставни?', ['прости числа', 'съставни числа'], cards, 'Простото число се дели само на 1 и на себе си. 91 = 7 · 13, 51 = 3 · 17 — съставни.');
}
function primesTF(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.4)) { const n = rng.chance(0.5) ? rng.pick(TRICKY) : rint(rng, 2, 100); return tf(ctx, `${n} е просто число.`, isPrime(n), { explain: isPrime(n) ? `${n} се дели само на 1 и на ${n}.` : `${n} = ${fstr(factorize(n) || [[n, 1]])}.` }); }
  const c = compositeFor(ctx);
  if (!c) return null;
  const ok = rng.chance(0.5), shown = ok ? fstr(c.f) : rng.pick(primesWrongs(c));
  return tf(ctx, `${c.n} = ${shown} е разлагане на прости множители.`, ok, { explain: `${c.n} = ${fstr(c.f)}.` });
}

// --- нулев и отрицателен показател, стандартен запис ---
function zeroNegCore(ctx) {
  const rng = ctx.rng, k = rng.int(3);
  if (k === 0) { const b = rng.chance(0.3) ? nz(rng, -9, -2) : rint(rng, 2, 99); return { expr: pw(b, 0), value: 1, wrongs: [0, b], key: `z:${b}`, hint: 'Всяко число, различно от 0, на степен 0 е 1.', explain: `${pw(b, 0)} = 1 (b ≠ 0).` }; }
  if (k === 1) { const e = rint(rng, 1, 4), v = clean(10 ** -e); return { expr: `10${sup(-e)}`, value: v, wrongs: [-(10 ** e), 10 ** e, clean(v * 10)], key: `t:${e}`, decimal: true,
    hint: (w) => (w < 0 ? 'Отрицателният показател не прави числото отрицателно.' : `10${sup(-e)} = 1 : 10${sup(e)}.`), explain: `10${sup(-e)} = 1 : 10${sup(e)} = ${sn(v)}.` }; }
  const [b, e] = rng.pick([[2, 1], [4, 1], [5, 1], [2, 2], [10, 1], [10, 2], [20, 1], [2, 3]]), v = clean(b ** -e);
  return { expr: `${b}${sup(-e)}`, value: v, wrongs: [-(b ** e), -b * e, b ** e], key: `ng:${b}:${e}`, decimal: true,
    hint: (w) => (w < 0 ? 'Отрицателният показател не прави числото отрицателно.' : `a⁻ⁿ = 1 : aⁿ.`), explain: `${b}${sup(-e)} = 1 : ${b}${sup(e)} = 1 : ${b ** e} = ${sn(v)}.` };
}
function standardOf(ctx) {
  const rng = ctx.rng, p = P(ctx), e = rint(rng, p.min ?? -4, p.exps ?? 9);
  const a = rng.chance(0.4) ? rint(rng, 1, 9) : clean(rint(rng, 11, 99) / 10);
  if (e === 0 || e === 1 && Number.isInteger(a)) return null;
  return { a, e, n: clean(a * 10 ** e), text: `${sn(a)} · 10${sup(e)}` };
}
function standardHidden(ctx) {
  const s = standardOf(ctx);
  if (!s) return null;
  return hiddenNum(ctx, { display: `${sn(s.n)} = ${sn(s.a)} · 10ⁿ, n = _`, answer: s.e, wrongs: [-s.e, s.e + 1, s.e - 1], question: 'Какъв е степенният показател n?',
    hint: (w) => (w === -s.e ? (s.e < 0 ? 'За числа, по-малки от 1, показателят е отрицателен.' : 'За числа, по-големи от 10, показателят е положителен.') : 'Преброй с колко места се мести десетичната запетая.'),
    key: `st:${s.a}:${s.e}`, explain: `${sn(s.n)} = ${s.text}: запетаята се мести с ${Math.abs(s.e)} места ${s.e > 0 ? 'надясно' : 'наляво'}.` });
}
function standardFacts(ctx) {
  if (ctx.rng.chance(0.5)) return asNumber(zeroNegCore)(ctx);
  const s = standardOf(ctx);
  if (!s || Math.abs(s.n) > 1e9 || s.n < 1e-4) return null;
  return nItem(ctx, { answer: s.n, wrongs: [clean(s.a * 10 ** (s.e + 1)), clean(s.a * 10 ** (s.e - 1))], decimal: true, signed: false, display: `${s.text} = _`, question: 'Запиши числото без степен.',
    hint: 'Преброй местата, с които се мести запетаята.', key: `sf:${s.a}:${s.e}`, explain: `${s.text} = ${sn(s.n)}.` });
}
function standardTF(ctx) {
  const rng = ctx.rng, s = standardOf(ctx);
  if (!s) return null;
  if (rng.chance(0.3)) {
    const big = clean(s.a * 10), ok = false;
    return tf(ctx, `${sn(s.n)} = ${sn(big)} · 10${sup(s.e - 1)} е стандартен запис.`, ok, { explain: `В стандартния запис първото число е от 1 до 10 (без 10): ${sn(s.n)} = ${s.text}.` });
  }
  const ok = rng.chance(0.5), e = ok ? s.e : rng.pick([-s.e, s.e + 1, s.e - 1].filter((x) => x !== s.e && x !== 0));
  return tf(ctx, `${sn(s.n)} = ${sn(s.a)} · 10${sup(e)}`, ok, { explain: `${sn(s.n)} = ${s.text}.` });
}
function standardOrder(ctx) {
  const xs = [];
  for (let t = 0; xs.length < 4 && t < 40; t++) { const s = standardOf(ctx); if (s && !xs.some((y) => y.n === s.n)) xs.push(s); }
  if (xs.length < 4) return null;
  const s = xs.slice().sort((a, b) => a.n - b.n);
  return orderItem(ctx, 'Подреди от най-малкото до най-голямото.', s.map((x) => x.text), 'Сравняваме първо степенните показатели; при равни показатели — първите числа.');
}
function standardCompare(ctx) {
  const x = standardOf(ctx), y = ctx.rng.chance(0.5) ? standardOf(ctx) : x && { a: x.a, e: x.e + (ctx.rng.chance(0.5) ? 1 : -1) };
  if (!x || !y) return null;
  const yt = `${sn(y.a)} · 10${sup(y.e)}`, yv = clean(y.a * 10 ** y.e);
  return compareItem(ctx, x.text, yt, x.n, yv, `${x.text}:${yt}`, `${x.text} = ${sn(x.n)}, ${yt} = ${sn(yv)}.`);
}

// --- Питагорови тройки ---
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37]];
function triple(ctx) {
  const max = P(ctx).max ?? 60, opts = [];
  for (const t of TRIPLES) for (let k = 1; k * t[2] <= max; k++) opts.push(t.map((x) => x * k));
  const [a, b, c] = ctx.rng.pick(opts);
  return ctx.rng.chance(0.5) ? [a, b, c] : [b, a, c];
}
function pythFacts(ctx) {
  const [a, b, c] = triple(ctx), leg = ctx.rng.chance(0.4);
  return nItem(ctx, { answer: leg ? b : c, wrongs: leg ? [c - a, c + a] : [a + b, c + 1], signed: false, unit: 'см',
    question: leg ? 'Хипотенузата и единият катет са дадени. Колко е другият катет?' : 'Катетите са дадени. Колко е хипотенузата?',
    figure: rightTriangle(a, b, { a: `${a} см`, b: leg ? '?' : `${b} см`, c: leg ? `${c} см` : '?' }),
    hint: 'Сборът от квадратите на катетите е равен на квадрата на хипотенузата.', key: `py:${a}:${b}:${leg}`,
    explain: leg ? `${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b} = ${b}², затова катетът е ${b} см.` : `${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c} = ${c}², затова хипотенузата е ${c} см.` });
}
function pythHidden(ctx) {
  const [a, b, c] = triple(ctx);
  return hiddenNum(ctx, { display: `${a}² + _² = ${c}²`, answer: b, wrongs: [c - a], signed: false, hint: `${c}² − ${a}² = ${c * c - a * a}. Кое число на квадрат дава толкова?`, key: `pyh:${a}:${b}`,
    explain: `${a * a} + ${b * b} = ${c * c}.` });
}
function pythTF(ctx) {
  const [a, b, c] = triple(ctx), ok = ctx.rng.chance(0.5), cc = ok ? c : c + ctx.rng.pick([1, -1, 2]);
  return tf(ctx, `Триъгълник със страни ${a} см, ${b} см и ${cc} см е правоъгълен.`, ok, { explain: ok ? `${a}² + ${b}² = ${c}².` : `${a}² + ${b}² = ${a * a + b * b}, а ${cc}² = ${cc * cc}.` });
}
function squaresSort(ctx) {
  const rng = ctx.rng, cards = [];
  for (let t = 0; cards.length < 6 && t < 80; t++) {
    const k = rint(rng, 4, 25), sq = rng.chance(0.5), n = sq ? k * k : k * k + rng.pick([1, -1, k, 2]);
    const bin = Number.isInteger(Math.sqrt(n)) ? 0 : 1;
    if (cards.filter((c) => c.bin === bin).length < 3 && !cards.some((c) => c.text === String(n))) cards.push({ text: String(n), bin });
  }
  return sortItem(ctx, 'Кои числа са точни квадрати?', ['точни квадрати', 'не са точни квадрати'], cards, 'Точен квадрат е квадратът на цяло число: 16 = 4², 225 = 15².');
}

// =====================================================================================================================
// 3. Уравнения
// =====================================================================================================================
function eqStep(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), x = nz(rng, lo, hi), a = nz(rng, -9, 9), b = nz(rng, -15, 15), k = rng.int(4);
  if (k === 0 && Math.abs(a) > 1) { const c = a * x + b; return { eq: `${lin(a, b)} = ${sn(c)}`, q: `${b > 0 ? `Изваждаме ${sn(b)} от` : `Прибавяме ${sn(-b)} към`} двете страни.`, show: `${lin(a, 0)} = _`, v: c - b, w: [c + b], key: `es0:${a}:${b}:${c}` }; }
  if (k === 1 && Math.abs(a) > 1) { const c = a * x; return { eq: `${lin(a, 0)} = ${sn(c)}`, q: `Делим двете страни на ${sn(a)}.`, show: 'x = _', v: x, w: [-x, c - a], key: `es1:${a}:${c}` }; }
  if (k === 2 && a > 1) { return { eq: `x : ${a} = ${sn(x)}`, q: `Умножаваме двете страни по ${a}.`, show: 'x = _', v: x * a, w: [x + a, -x * a], key: `es2:${a}:${x}` }; }
  const c = x + b;
  return { eq: `${lin(1, b)} = ${sn(c)}`, q: `${b > 0 ? `Изваждаме ${sn(b)} от` : `Прибавяме ${sn(-b)} към`} двете страни.`, show: 'x = _', v: x, w: [c + b], key: `es3:${b}:${c}` };
}
function eqStepHidden(ctx) {
  const s = eqStep(ctx);
  return hiddenNum(ctx, { question: s.q, display: `${s.eq} → ${s.show}`, answer: s.v, wrongs: s.w, hint: 'Каквото направим с едната страна, правим и с другата.', key: s.key,
    explain: `Числовото равенство остава вярно, ако към двете страни прибавим (извадим) едно и също число или ги умножим (разделим) с едно и също число, различно от 0.` });
}
function eqStepHunt(ctx) {
  const it = hunt(ctx, () => { const s = eqStep(ctx); return { text: `${s.eq} → ${s.show.replace('_', sn(s.v))}`, wrong: `${s.eq} → ${s.show.replace('_', sn(s.w[0]))}` }; }, 3);
  return it && { ...it, question: 'Има ли грешна стъпка? Докосни я.' };
}
function equalityTF(ctx) {
  const rng = ctx.rng, a = nz(rng, -9, 9), b = nz(rng, -9, 9), c = a + b, d = rint(rng, 2, 9), k = rng.int(4);
  const L = `${sn(a)} + ${par(b)}`;
  if (k === 0) return tf(ctx, `Щом ${L} = ${sn(c)}, то ${L} − ${d} = ${sn(c)} − ${d}.`, true, { explain: 'От двете страни изваждаме едно и също число — равенството остава вярно.' });
  if (k === 1) return tf(ctx, `Щом ${L} = ${sn(c)}, то (${L}) · ${d} = ${sn(c)} + ${d}.`, false, { explain: 'Едната страна умножихме, а към другата прибавихме — така равенството се разваля.' });
  if (k === 2) return tf(ctx, `Щом ${L} = ${sn(c)}, то (${L}) · ${d} = ${sn(c)} · ${d}.`, true, { explain: 'Двете страни умножаваме с едно и също число.' });
  const w = rng.chance(0.5) ? c : c + rng.pick([1, -1, 2]);
  return tf(ctx, `Числовото равенство ${L} = ${sn(w)} е вярно.`, w === c, { explain: `${L} = ${sn(c)}.` });
}
function equalitySort(ctx) {
  const rng = ctx.rng, cards = [];
  for (let t = 0; cards.length < 6 && t < 80; t++) {
    const c = muldivCore(ctx), ok = rng.chance(0.5), w = wrongsOf(c)[0];
    const text = `${c.expr} = ${sn(ok || w == null ? c.value : w)}`, bin = ok || w == null ? 0 : 1;
    if (cards.filter((x) => x.bin === bin).length < 3 && !cards.some((x) => x.text === text)) cards.push({ text, bin });
  }
  return sortItem(ctx, 'Кое числово равенство е вярно?', ['вярно', 'невярно'], cards, 'Пресметни лявата страна и сравни с дясната.');
}

// --- линейни уравнения ---
function linEq(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), x = rint(rng, lo, hi), a = nz(rng, -9, 9), k = rng.int(4);
  if (k === 0 && Math.abs(a) > 1) { const b = -a * x; if (!b) return null; return { eq: `${lin(a, b)} = 0`, x, steps: [`${lin(a, b)} = 0`, `${lin(a, 0)} = ${sn(-b)}`, `x = ${sn(-b)} : ${par(a)}`, `x = ${sn(x)}`], w: [-x, b * a], key: `l0:${a}:${b}` }; }
  if (k === 1 && Math.abs(a) > 1) { const b = nz(rng, -20, 20), c = a * x + b; return { eq: `${lin(a, b)} = ${sn(c)}`, x, steps: [`${lin(a, b)} = ${sn(c)}`, `${lin(a, 0)} = ${sn(c)} − ${par(b)}`, `${lin(a, 0)} = ${sn(c - b)}`, `x = ${sn(x)}`], w: [-x, (c + b) / a], key: `l1:${a}:${b}:${c}` }; }
  if (k === 2 && Math.abs(a) > 1) { const b = nz(rng, -9, 9), c = a * (x + b); return { eq: `${sn(a)}(${lin(1, b)}) = ${sn(c)}`, x, steps: [`${sn(a)}(${lin(1, b)}) = ${sn(c)}`, `${lin(1, b)} = ${sn(c / a)}`, `x = ${sn(c / a)} − ${par(b)}`, `x = ${sn(x)}`], w: [-x, c / a + b, c - b], key: `l2:${a}:${b}:${c}` }; }
  const d = nz(rng, -9, 9);
  if (a === d || Math.abs(a - d) < 1) return null;
  const b = nz(rng, -15, 15), e = (a - d) * x + b;
  return { eq: `${lin(a, b)} = ${lin(d, e)}`, x, steps: [`${lin(a, b)} = ${lin(d, e)}`, `${lin(a, 0)} − ${par(d)}x = ${sn(e)} − ${par(b)}`, `${lin(a - d, 0)} = ${sn(e - b)}`, `x = ${sn(x)}`], w: [-x, (e + b) / (a - d)], key: `l3:${a}:${b}:${d}:${e}` };
}
const goodW = (s) => s.w.filter((w) => Number.isInteger(w) && w !== s.x);
function linFacts(ctx) {
  const s = linEq(ctx);
  if (!s) return null;
  return nItem(ctx, { question: 'Реши уравнението.', display: `${s.eq}, x = _`, answer: s.x, wrongs: goodW(s), hint: 'Провери: замести x в уравнението.', key: `lf:${s.key}`,
    explain: `${s.steps.join(' ⇒ ')}. Проверка: заместваме x = ${sn(s.x)} и получаваме вярно числово равенство.` });
}
function linTF(ctx) {
  const s = linEq(ctx);
  if (!s) return null;
  const ws = goodW(s), ok = !ws.length || ctx.rng.chance(0.5), v = ok ? s.x : ctx.rng.pick(ws);
  return tf(ctx, `${sn(v)} е корен на уравнението ${s.eq}.`, ok, { explain: `Коренът е ${sn(s.x)}: ${s.steps.slice(1).join(' ⇒ ')}.` });
}
function linHunt(ctx) {
  const it = hunt(ctx, () => { const s = linEq(ctx), w = s && goodW(s)[0]; return w != null ? { text: `${s.eq} ⇒ x = ${sn(s.x)}`, wrong: `${s.eq} ⇒ x = ${sn(w)}` } : null; }, 3);
  return it && { ...it, question: 'Има ли грешно решено уравнение? Докосни го.' };
}
function linOrder(ctx) {
  const s = linEq(ctx);
  if (!s) return null;
  return orderItem(ctx, 'Подреди стъпките на решението.', s.steps, s.steps.join(' ⇒ '));
}

// --- текстови задачи с уравнения ---
const MODEL6 = [
  (ctx) => { const x = rint(ctx.rng, 2, 30), a = rint(ctx.rng, 2, 9), b = rint(ctx.rng, 1, 40), c = a * x + b;
    return { text: `Намислих число, умножих го по ${a} и към резултата прибавих ${b}. Получих ${c}. Кое число намислих?`, x, unit: '', count: false,
      eq: `${a}x + ${b} = ${c}`, steps: [`${a}x + ${b} = ${c}`, `${a}x = ${c} − ${b}`, `${a}x = ${c - b}`, `x = ${x}`] }; },
  (ctx) => { const x = rint(ctx.rng, 5, 60), s = 3 * x + 3;
    return { text: `Сборът на три последователни естествени числа е ${s}. Кое е най-малкото от тях?`, x, unit: '', count: true,
      eq: `x + (x + 1) + (x + 2) = ${s}`, steps: [`x + (x + 1) + (x + 2) = ${s}`, `3x + 3 = ${s}`, `3x = ${s - 3}`, `x = ${x}`] }; },
  (ctx) => { const [n1, n2] = names(ctx, 2), x = rint(ctx.rng, 4, 40), k = rint(ctx.rng, 2, 5), s = x * (k + 1);
    return { text: `${n1} има ${k} пъти повече марки от ${n2}. Двамата имат общо ${s} марки. Колко марки има ${n2}?`, x, unit: 'марки', count: true,
      eq: `x + ${k}x = ${s}`, steps: [`x + ${k}x = ${s}`, `${k + 1}x = ${s}`, `x = ${s} : ${k + 1}`, `x = ${x}`] }; },
  (ctx) => { const x = rint(ctx.rng, 2, 30), d = rint(ctx.rng, 1, 15), P2 = 2 * (2 * x + d);
    return { text: `Обиколката на правоъгълник е ${P2} см, а дължината му е с ${d} см по-голяма от широчината. Колко сантиметра е широчината?`, x, unit: 'см', count: false,
      eq: `2(x + x + ${d}) = ${P2}`, steps: [`2(x + x + ${d}) = ${P2}`, `2x + ${d} = ${P2 / 2}`, `2x = ${P2 / 2 - d}`, `x = ${x}`] }; },
  (ctx) => { const x = rint(ctx.rng, 3, 30), p = rint(ctx.rng, 4, 9), q = rint(ctx.rng, 5, 15), t = p * x + q;
    return { text: `Група деца купили билети за кино по ${p} € и една обща кофа пуканки за ${q} €. Платили общо ${t} €. Колко деца е имало в групата?`, x, unit: 'деца', count: true,
      eq: `${p}x + ${q} = ${t}`, steps: [`${p}x + ${q} = ${t}`, `${p}x = ${t} − ${q}`, `${p}x = ${t - q}`, `x = ${x}`] }; },
  (ctx) => { const s = rint(ctx.rng, 5, 14), x = rint(ctx.rng, 1, 15), f = 2 * s + x;
    if (f < 25 || f > 55) return null;
    return { text: `Бащата е на ${f} години, а синът — на ${s}. След колко години бащата ще бъде два пъти по-възрастен от сина?`, x, unit: 'години', count: false,
      eq: `${f} + x = 2(${s} + x)`, steps: [`${f} + x = 2(${s} + x)`, `${f} + x = ${2 * s} + 2x`, `${f} − ${2 * s} = 2x − x`, `x = ${x}`] }; },
];
const model6 = (ctx) => { const k = ctx.rng.int(MODEL6.length), m = MODEL6[k](ctx); return m && { ...m, k }; };
function modelProblem(ctx) {
  const m = model6(ctx);
  if (!m) return null;
  return nItem(ctx, { question: m.text, answer: m.x, signed: false, unit: m.unit || undefined, key: `mp:${m.text}`, explain: `Уравнение: ${m.eq}. ${m.steps.slice(1).join(' ⇒ ')}.` });
}
function modelSolution(ctx) {
  const m = model6(ctx);
  if (!m) return null;
  const it = orderItem(ctx, `Подреди решението. ${m.text}`, m.steps, m.steps.join(' ⇒ '));
  return it && { ...it, key: `ms:${m.text}` };
}
function modelPlausible(ctx) {
  const m = model6(ctx);
  if (!m) return null;
  const rng = ctx.rng, ok = rng.chance(0.45);
  const bad = m.count ? rng.pick([-m.x, clean(m.x + 0.5)]) : -m.x;
  return tf(ctx, `${m.text} — Отговор: ${sn(ok ? m.x : bad)}${m.unit ? ` ${m.unit}` : ''}. Отговорът е правдоподобен.`, ok,
    { explain: ok ? `${m.eq}, x = ${m.x}. Проверката потвърждава.` : `${m.count ? 'Броят не може да е отрицателен или дробен.' : 'Отговорът трябва да има смисъл в задачата.'} Вярно е: x = ${m.x}.` });
}

// =====================================================================================================================
// 4. Пропорции
// =====================================================================================================================
const PCT = [5, 10, 20, 25, 30, 40, 50, 60, 75, 80];
function ratioCore(ctx) {
  const rng = ctx.rng, k = rng.int(4);
  if (k === 0) { const p = rng.pick(PCT), n = (100 / gcd(p, 100)) * rint(rng, 1, 12), v = (p * n) / 100;
    return { expr: `${p} % от ${n}`, value: v, wrongs: [n - p, p + n, (p * n) / 10], key: `pc:${p}:${n}`, signed: false, hint: `${p} % = ${p}/100: разделяме на 100 и умножаваме по ${p}.`, explain: `${p} % от ${n} = ${n} · ${p} : 100 = ${sn(v)}.` }; }
  if (k === 1) { const d = rng.pick(P(ctx).dens || [2, 4, 5]), n = rint(rng, 1, d - 1), v = (100 * n) / d;
    if (gcd(n, d) !== 1) return null;
    return { expr: `${n}/${d}`, value: v, wrongs: [Number(`${n}${d}`), n * d, 100 - v], key: `fp:${n}/${d}`, signed: false, unit: '%', hint: `Превърни в дроб със знаменател 100.`, explain: `${n}/${d} = ${v}/100 = ${v} %.` }; }
  if (k === 2) { const b = rint(rng, 2, 12), q = rint(rng, 2, 9), a = b * q;
    return { expr: `${a} : ${b}`, value: q, wrongs: [a - b, q + 1], key: `rt:${a}:${b}`, signed: false, hint: 'Отношението е частното на двете числа.', explain: `Отношението ${a} : ${b} = ${q}: първото е ${q} пъти по-голямо.` }; }
  const p = rng.pick(PCT), n = (100 / gcd(p, 100)) * rint(rng, 1, 8), m = (p * n) / 100;
  return { expr: `Колко процента от ${n} е ${m}`, value: p, wrongs: [Math.round((n / m) * 10) || 1, n - m], key: `wp:${n}:${m}`, signed: false, unit: '%', question: 'Отговори.',
    hint: `${m} : ${n}, после умножи по 100.`, explain: `${m} : ${n} = ${p}/100 = ${p} %.` };
}
function ratioFacts(ctx) {
  const c = ratioCore(ctx);
  if (!c) return null;
  if (c.expr.startsWith('Колко')) return nItem(ctx, { question: `${c.expr}?`, answer: c.value, wrongs: c.wrongs, hint: c.hint, signed: false, unit: '%', key: `n:${c.key}`, explain: c.explain });
  return asNumber(() => c)(ctx);
}
function ratioChoice(ctx) {
  const rng = ctx.rng, d = rng.pick([2, 4, 5, 10, 20, 25]), n = rint(rng, 1, d - 1);
  if (gcd(n, d) !== 1) return null;
  const v = (100 * n) / d, pct = rng.chance(0.5);
  const show = (x) => (pct ? `${sn(x)} %` : sn(x / 100));
  const wrongs = uniq([Number(`${n}${d}`), v / 10, v * 10 <= 1000 ? v * 10 : null, 100 - v, n * d].filter((x) => x != null && x !== v && x > 0)).map(show);
  return choice(rng, show(v), rng.shuffle(uniq(wrongs)).slice(0, 3), { question: `Кое е равно на дробта ${n}/${d}?`, key: `rc:${n}/${d}:${pct}`,
    explain: `${n}/${d} = ${v}/100 = ${sn(v)} % = ${sn(v / 100)}.` });
}
function ratioCompare(ctx) {
  const plain = () => { for (let t = 0; t < 20; t++) { const c = ratioCore(ctx); if (c && !c.unit && !c.expr.startsWith('Колко')) return c; } return null; };
  const x = plain(), y = plain();
  if (!x || !y || x.expr === y.expr) return null;
  return compareItem(ctx, x.expr, y.expr, x.value, y.value, `${x.key}:${y.key}`, `${x.expr} = ${sn(x.value)}, ${y.expr} = ${sn(y.value)}.`);
}
function ratioTF(ctx) {
  const c = ratioCore(ctx);
  if (!c || c.expr.startsWith('Колко')) return null;
  return asTF(() => c)(ctx);
}

// --- пропорция ---
function proportion(ctx) {
  const rng = ctx.rng, a = rint(rng, 2, 12), b = rint(rng, 2, 12), k = rint(rng, 2, 6);
  if (a === b) return null;
  const terms = [a, b, a * k, b * k], at = rng.int(4), v = terms[at];
  return { terms, at, v, text: (t) => `${t[0]} : ${t[1]} = ${t[2]} : ${t[3]}` };
}
function propHidden(ctx) {
  const p = proportion(ctx);
  if (!p) return null;
  const t = p.terms.map((x, i) => (i === p.at ? '_' : x)), [a, b, c, d] = p.terms;
  const wrong = [a * b / c, c * b / a, a * d / b].filter((w) => Number.isInteger(w) && w !== p.v);
  return hiddenNum(ctx, { display: p.text(t), answer: p.v, wrongs: wrong, signed: false, question: 'Кое число липсва в пропорцията?', key: `ph:${p.terms}:${p.at}`,
    hint: 'Произведението на крайните членове е равно на произведението на средните.', explain: `${a} · ${d} = ${b} · ${c} = ${a * d}.` });
}
function propTF(ctx) {
  const p = proportion(ctx);
  if (!p) return null;
  const ok = ctx.rng.chance(0.5), t = p.terms.slice();
  if (!ok) t[3] += ctx.rng.pick([1, -1, 2]);
  return tf(ctx, `${p.text(t)} е пропорция.`, ok, { explain: `${t[0]} · ${t[3]} = ${t[0] * t[3]}, ${t[1]} · ${t[2]} = ${t[1] * t[2]}${ok ? ' — равни са.' : ' — не са равни.'}` });
}
function propHunt(ctx) {
  return hunt(ctx, () => {
    const p = proportion(ctx);
    if (!p) return null;
    const t = p.terms.map((x, i) => (i === 3 ? 'x' : x));
    return { text: `${p.text(t)} ⇒ x = ${p.terms[3]}`, wrong: `${p.text(t)} ⇒ x = ${p.terms[3] + ctx.rng.pick([1, -1, p.terms[0]])}` };
  }, 3);
}
const PRACTICE = [
  (r) => { const k1 = rint(r, 2, 6), u = rint(r, 5, 30) / 10, k2 = rint(r, 2, 9); return k1 === k2 ? null : [`${k1} кг ябълки струват ${sn(clean(k1 * u))} €. Колко евро струват ${k2} кг от същите ябълки?`, clean(k2 * u), '€', `1 кг струва ${sn(u)} €; ${k2} · ${sn(u)} = ${sn(clean(k2 * u))} €.`]; },
  (r) => { const l1 = rint(r, 2, 10), per = rint(r, 10, 20), l2 = rint(r, 2, 15); return l1 === l2 ? null : [`С ${l1} л бензин колата изминава ${l1 * per} км. Колко километра ще измине с ${l2} л?`, l2 * per, 'км', `${l1} : ${l1 * per} = ${l2} : x, x = ${l2 * per} км.`]; },
  (r) => { const h1 = rint(r, 2, 8), per = rint(r, 3, 15), h2 = rint(r, 2, 10); return h1 === h2 ? null : [`За ${h1} часа една машина прави ${h1 * per} детайла. Колко детайла ще направи за ${h2} часа?`, h2 * per, '', `За 1 час — ${per} детайла; за ${h2} часа — ${h2 * per}.`]; },
  (r) => { const c1 = rint(r, 2, 6), g = rint(r, 2, 5) * 50, c2 = rint(r, 2, 9); return c1 === c2 ? null : [`За ${c1} сладкиша са нужни ${c1 * g} г брашно. Колко грама брашно са нужни за ${c2} сладкиша?`, c2 * g, 'г', `За 1 сладкиш — ${g} г; за ${c2} — ${c2 * g} г.`]; },
];
function propProblem(ctx) {
  const k = ctx.rng.int(PRACTICE.length), p = PRACTICE[k](ctx.rng);
  if (!p) return null;
  return nItem(ctx, { question: p[0], answer: p[1], signed: false, decimal: k === 0, unit: p[2] || undefined, key: `pp:${p[0]}`, explain: p[3] });
}

// --- права и обратна пропорционалност ---
function propTable(ctx) {
  const rng = ctx.rng, direct = rng.chance(0.5), max = P(ctx).max ?? 120;
  const k = direct ? rint(rng, 2, 9) : rng.pick([12, 24, 36, 48, 60, 72, 120].filter((x) => x <= max));
  const pool = direct ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: k }, (_, i) => i + 1).filter((x) => k % x === 0 && x <= 24);
  const xs = rng.sample(pool, 4).sort((a, b) => a - b);
  const ys = xs.map((x) => (direct ? k * x : k / x));
  if (ys.some((y) => !Number.isInteger(y))) return null;
  const at = rng.int(4), v = ys[at];
  return nItem(ctx, { question: `Величините x и y са ${direct ? 'право' : 'обратно'} пропорционални. Кое число липсва в таблицата?`, answer: v, signed: false,
    wrongs: [direct ? k / xs[at] : k * xs[at]].filter(Number.isInteger), hint: direct ? 'При права пропорционалност y : x е едно и също число.' : 'При обратна пропорционалност x · y е едно и също число.',
    figure: table(['x', ...xs], [['y', ...ys.map((y, i) => (i === at ? '?' : y))]]), key: `pt:${direct}:${k}:${xs}:${at}`,
    explain: direct ? `y = ${k} · x (коефициентът на пропорционалност е ${k}): ${k} · ${xs[at]} = ${v}.` : `x · y = ${k}: ${k} : ${xs[at]} = ${v}.` });
}
const DIRECT = ['броят тетрадки и цената им (една тетрадка струва еднакво)', 'изминатият път и времето при една и съща скорост', 'страната на квадрата и обиколката му',
  'количеството брашно и броят на еднаквите питки', 'броят часове работа и заплатата при еднакво заплащане на час', 'количеството бензин и изминатият път',
  'броят билети и общата им цена'];
const INVERSE = ['скоростта и времето за един и същ път', 'броят работници и дните за една и съща работа', 'броят приятели и парчетата от една пица за всеки',
  'дължината и широчината на правоъгълници с едно и също лице', 'броят кранове и времето за пълнене на един басейн', 'цената на една тетрадка и броят тетрадки, които купуваш с 20 €'];
const NEITHER = ['възрастта и ръстът на човек', 'номерът на обувките и оценката по математика', 'часът от денонощието и температурата навън'];
function propSort(ctx) {
  const rng = ctx.rng, three = rng.chance(0.4);
  const cards = [...rng.sample(DIRECT, 2).map((text) => ({ text, bin: 0 })), ...rng.sample(INVERSE, 2).map((text) => ({ text, bin: 1 })), ...(three ? rng.sample(NEITHER, 1).map((text) => ({ text, bin: 2 })) : [])];
  return sortItem(ctx, 'Каква е връзката между двете величини?', ['права пропорционалност', 'обратна пропорционалност', ...(three ? ['нито едното'] : [])], cards,
    'Права: едната расте няколко пъти — и другата расте толкова пъти. Обратна: едната расте — другата намалява толкова пъти.');
}
const PROP_PROBLEMS = [
  (r) => { const w1 = rint(r, 2, 12), d1 = rint(r, 2, 12), w2 = rint(r, 2, 12), d2 = (w1 * d1) / w2; return w1 === w2 || !Number.isInteger(d2) ? null : [`${w1} работници свършват една работа за ${d1} дни. За колко дни ще я свършат ${w2} работници, ако работят със същата скорост?`, d2, 'дни', `Обратна пропорционалност: ${w1} · ${d1} = ${w2} · x, x = ${d2}.`]; },
  (r) => { const t1 = rint(r, 2, 8), v1 = rint(r, 3, 12) * 10, v2 = rint(r, 3, 12) * 10, t2 = (t1 * v1) / v2; return v1 === v2 || !Number.isInteger(t2) ? null : [`Със скорост ${v1} км/ч един път се изминава за ${t1} часа. За колко часа ще се измине със скорост ${v2} км/ч?`, t2, 'часа', `Обратна пропорционалност: ${v1} · ${t1} = ${v2} · x, x = ${t2}.`]; },
  (r) => { const t1 = rint(r, 2, 6), v = rint(r, 4, 12) * 10, t2 = rint(r, 2, 9); return t1 === t2 ? null : [`Кола изминава ${t1 * v} км за ${t1} часа. Колко километра ще измине за ${t2} часа със същата скорост?`, t2 * v, 'км', `Права пропорционалност: ${t1 * v} : ${t1} = x : ${t2}, x = ${t2 * v} км.`]; },
  (r) => { const n1 = rint(r, 2, 8), p = rint(r, 2, 9), n2 = rint(r, 2, 12); return n1 === n2 ? null : [`${n1} тетрадки струват ${n1 * p} €. Колко евро струват ${n2} такива тетрадки?`, n2 * p, '€', `Права пропорционалност: ${n2} · ${p} = ${n2 * p} €.`]; },
];
function propWords(ctx) {
  const k = ctx.rng.int(PROP_PROBLEMS.length), p = PROP_PROBLEMS[k](ctx.rng);
  if (!p) return null;
  return nItem(ctx, { question: p[0], answer: p[1], signed: false, unit: p[2], key: `pw:${p[0]}`, explain: p[3] });
}
function propDirectTF(ctx) {
  const rng = ctx.rng, k = rint(rng, 2, 12), x = rint(rng, 2, 12), ok = rng.chance(0.5);
  if (rng.chance(0.5)) { const s = ok ? k : rng.pick([k + 1, x, k * x].filter((v) => v !== k)); return tf(ctx, `Ако y = ${k} · x, коефициентът на пропорционалност е ${s}.`, ok, { explain: `y : x = ${k}.` }); }
  const K = k * x, y = ok ? k : k + rng.pick([1, -1, 2]);
  return tf(ctx, `x и y са обратно пропорционални и x · y = ${K}. Ако x = ${x}, то y = ${y}.`, ok, { explain: `y = ${K} : ${x} = ${k}.` });
}

// =====================================================================================================================
// 5. Вероятности и статистика
// =====================================================================================================================
const setStr = (S) => `{${[...S].sort((a, b) => a - b).join(', ')}}`;
function twoSets(ctx) {
  const rng = ctx.rng, max = P(ctx).max ?? 20, pool = rng.shuffle(Array.from({ length: max }, (_, i) => i + 1));
  const both = pool.slice(0, rint(rng, 1, 3)), onlyA = pool.slice(3, 3 + rint(rng, 1, 3)), onlyB = pool.slice(6, 6 + rint(rng, 1, 3));
  return { A: [...both, ...onlyA], B: [...both, ...onlyB], both, onlyA, onlyB };
}
function setsSort(ctx) {
  const s = twoSets(ctx);
  const cards = [...s.onlyA.map((n) => ({ text: String(n), bin: 0 })), ...s.both.map((n) => ({ text: String(n), bin: 1 })), ...s.onlyB.map((n) => ({ text: String(n), bin: 2 }))];
  return sortItem(ctx, `A = ${setStr(s.A)}, B = ${setStr(s.B)}. Къде е всяко число?`, ['само в A', 'в A и в B', 'само в B'], cards,
    `Сечението A ∩ B = ${setStr(s.both)} (общите елементи). Обединението A ∪ B = ${setStr([...s.A, ...s.onlyB])}.`);
}
function setsFacts(ctx) {
  const s = twoSets(ctx), inter = ctx.rng.chance(0.5), v = inter ? s.both.length : s.A.length + s.onlyB.length;
  return nItem(ctx, { question: `A = ${setStr(s.A)}, B = ${setStr(s.B)}. Колко елемента има ${inter ? 'сечението A ∩ B' : 'обединението A ∪ B'}?`, answer: v, signed: false,
    wrongs: inter ? [s.A.length + s.onlyB.length] : [s.A.length + s.B.length, s.both.length], hint: inter ? 'Сечението съдържа само общите елементи.' : 'В обединението общите елементи се броят само веднъж.',
    key: `sf:${setStr(s.A)}:${setStr(s.B)}:${inter}`, explain: `A ∩ B = ${setStr(s.both)}, A ∪ B = ${setStr([...s.A, ...s.onlyB])}.` });
}
function setsTF(ctx) {
  const rng = ctx.rng, s = twoSets(ctx), k = rng.int(3), ok = rng.chance(0.5), pre = `A = ${setStr(s.A)}, B = ${setStr(s.B)}.`;
  if (k === 0) {
    const sub = ok ? rng.sample(s.A, Math.min(2, s.A.length)) : [rng.pick(s.A), rng.pick(s.onlyB)];
    return tf(ctx, `${pre} ${setStr(sub)} е подмножество на A.`, ok, { explain: ok ? 'Всеки негов елемент е и елемент на A.' : `${sub[1]} не е елемент на A.` });
  }
  if (k === 1) { const shown = ok ? s.both : [...s.both, rng.pick(s.onlyA)]; return tf(ctx, `${pre} A ∩ B = ${setStr(shown)}`, ok, { explain: `A ∩ B = ${setStr(s.both)}: само общите елементи.` }); }
  const U = [...s.A, ...s.onlyB], shown = ok ? U : U.filter((x) => x !== rng.pick(s.onlyB));
  return tf(ctx, `${pre} A ∪ B = ${setStr(shown)}`, ok, { explain: `A ∪ B = ${setStr(U)}: всички елементи на A и на B.` });
}

// --- вероятност ---
function experiment(ctx) {
  const rng = ctx.rng, k = rng.int(4);
  if (k === 0) {
    const ev = rng.pick([['да се падне 6', 1], ['да се падне четно число', 3], ['да се падне нечетно число', 3], [`да се падне 1 или 2`, 2], ['да се падне число, по-голямо от 4', 2],
      ['да се падне число, по-малко от 3', 2], ['да се падне 3 или 6', 2], ['да се падне 7', 0], ['да се падне число от 1 до 6', 6], ['да се падне число, по-голямо от 1', 5]]);
    return { setup: 'Хвърляме зарче.', ev: ev[0], k: ev[1], n: 6 };
  }
  if (k === 1) {
    const r = rint(rng, 1, 7), b = rint(rng, 1, 7), g = rint(rng, 0, 5), n = r + b + g;
    const ev = rng.pick([['да изтеглим червено топче', r], ['да изтеглим синьо топче', b], ...(g ? [['да изтеглим зелено топче', g]] : []), ['да изтеглим топче, което не е синьо', r + g]]);
    return { setup: `В торба има ${r} червени, ${b} сини${g ? ` и ${g} зелени` : ''} топчета. Теглим едно, без да гледаме.`, ev: ev[0], k: ev[1], n };
  }
  if (k === 2) {
    const n = rint(rng, 8, 20), t = rint(rng, 2, n - 2);
    const ev = rng.pick([['да изтеглим карта с четно число', Math.floor(n / 2)], [`да изтеглим карта с число, по-голямо от ${t}`, n - t], [`да изтеглим карта с число, не по-голямо от ${t}`, t]]);
    return { setup: `Карти с числата от 1 до ${n} са обърнати. Теглим една.`, ev: ev[0], k: ev[1], n };
  }
  return { setup: 'Хвърляме монета.', ev: rng.pick(['да се падне ези', 'да се падне тура']), k: 1, n: 2 };
}
function probChoice(ctx) {
  const e = experiment(ctx), right = e.k === 0 ? '0' : e.k === e.n ? '1' : frac(e.k, e.n);
  const ws = uniq([e.n - e.k > 0 && e.k ? frac(e.k, e.n - e.k) : null, e.k < e.n ? frac(e.n - e.k, e.n) : null, frac(1, e.n), e.k ? `${e.k}/${e.n + e.k}` : '1', e.k ? '0' : frac(1, 2)]
    .filter((w) => w && w !== right && w !== String(e.k / e.n)));
  if (ws.length < 2) return null;
  return choice(ctx.rng, right, ctx.rng.shuffle(ws).slice(0, 3), { question: `${e.setup} Каква е вероятността ${e.ev}?`, key: `pb:${e.setup}:${e.ev}`,
    explain: `Благоприятни възможности: ${e.k}, всички: ${e.n}. Вероятността е ${e.k}/${e.n}${right !== `${e.k}/${e.n}` ? ` = ${right}` : ''}.` });
}
function probTF(ctx) {
  const e = experiment(ctx), right = e.k === 0 ? '0' : e.k === e.n ? '1' : frac(e.k, e.n), ok = ctx.rng.chance(0.5);
  const wrong = e.k < e.n ? frac(e.n - e.k, e.n) : frac(1, e.n);
  if (!ok && wrong === right) return null;
  return tf(ctx, `${e.setup} Вероятността ${e.ev} е ${ok ? right : wrong}.`, ok, { explain: `${e.k} благоприятни от ${e.n} възможни: ${right}.` });
}
const EVENTS = [
  { setup: 'Хвърляме зарче.', no: ['пада се 7', 'пада се 0', 'пада се число, по-голямо от 6', 'пада се 10'], yes: ['пада се число, по-малко от 7', 'пада се число от 1 до 6', 'пада се число, по-голямо от 0'],
    maybe: ['пада се 4', 'пада се четно число', 'пада се 1 или 2', 'пада се число, по-голямо от 3', 'пада се 6'] },
  { setup: 'В торба има само червени и сини топчета. Теглим едно.', no: ['изтегляме зелено топче', 'изтегляме бяло топче'], yes: ['изтегляме червено или синьо топче', 'изтегляме топче, което не е зелено'],
    maybe: ['изтегляме червено топче', 'изтегляме синьо топче'] },
];
function probSort(ctx) {
  const e = ctx.rng.pick(EVENTS);
  const cards = [...ctx.rng.sample(e.no, 2).map((text) => ({ text, bin: 0 })), ...ctx.rng.sample(e.maybe, 2).map((text) => ({ text, bin: 1 })), ...ctx.rng.sample(e.yes, 2).map((text) => ({ text, bin: 2 }))];
  return sortItem(ctx, `${e.setup} Какво е всяко събитие?`, ['невъзможно', 'случайно', 'сигурно'], cards,
    'Невъзможното събитие не може да се случи (вероятност 0), сигурното се случва винаги (вероятност 1), случайното може да се случи, а може и да не се случи.');
}
function probFacts(ctx) {
  const e = experiment(ctx), all = ctx.rng.chance(0.4);
  return nItem(ctx, { question: `${e.setup} ${all ? 'Колко са всички възможности (изходи)?' : `Колко са благоприятните възможности за събитието „${e.ev.replace(/^да /, '')}“?`}`,
    answer: all ? e.n : e.k, signed: false, key: `pf:${e.setup}:${e.ev}:${all}`, explain: `Всички възможности: ${e.n}; благоприятни: ${e.k}.` });
}

// --- средноаритметично ---
function meanList(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx), n = rint(rng, 3, 5), m = rint(rng, Math.max(lo, -9), Math.min(hi, 60));
  const xs = [];
  for (let i = 0; i < n - 1; i++) xs.push(m + rint(rng, -8, 8));
  const last = n * m - xs.reduce((a, b) => a + b, 0);
  if (last < lo || last > hi) return null;
  xs.push(last);
  return { xs: rng.shuffle(xs), m, sum: n * m, n };
}
const listStr = (xs) => xs.map(sn).join('; ');
function meanFacts(ctx) {
  const l = meanList(ctx);
  if (!l) return null;
  return nItem(ctx, { question: 'Колко е средноаритметичното на числата?', display: `${listStr(l.xs)} → _`, answer: l.m, wrongs: [l.sum, l.sum / (l.n - 1)].filter(Number.isInteger),
    hint: (w) => (w === l.sum ? 'Сборът трябва да се раздели на броя на числата.' : `Числата са ${l.n}.`), key: `mf:${l.xs}`, explain: `(${l.xs.map(par).join(' + ')}) : ${l.n} = ${sn(l.sum)} : ${l.n} = ${sn(l.m)}.` });
}
function meanHidden(ctx) {
  const l = meanList(ctx);
  if (!l) return null;
  const x = l.xs[l.n - 1], rest = l.xs.slice(0, -1);
  return nItem(ctx, { question: `Средноаритметичното на ${listStr(rest)} и още едно число е ${sn(l.m)}. Кое е числото?`, answer: x, wrongs: [l.m, l.sum - rest.reduce((a, b) => a + b, 0) + l.m],
    hint: `Сборът на всички ${l.n} числа е ${l.n} · ${par(l.m)} = ${sn(l.sum)}.`, key: `mh:${l.xs}`, explain: `Сборът е ${l.n} · ${par(l.m)} = ${sn(l.sum)}; ${sn(l.sum)} − (${rest.map(par).join(' + ')}) = ${sn(x)}.` });
}
function meanTF(ctx) {
  const l = meanList(ctx);
  if (!l) return null;
  const ok = ctx.rng.chance(0.5), shown = ok ? l.m : ctx.rng.pick([l.m + 1, l.m - 1, l.sum]);
  return tf(ctx, `Средноаритметичното на ${listStr(l.xs)} е ${sn(shown)}.`, ok, { explain: `${sn(l.sum)} : ${l.n} = ${sn(l.m)}.` });
}
const DAYS = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'];
function meanTable(ctx) {
  const rng = ctx.rng, n = rint(rng, 4, 7), m = rint(rng, -6, 12), xs = [];
  for (let i = 0; i < n - 1; i++) xs.push(m + rint(rng, -5, 5));
  const last = n * m - xs.reduce((a, b) => a + b, 0);
  if (Math.abs(last - m) > 9) return null;
  xs.push(last);
  const ys = rng.shuffle(xs);
  return nItem(ctx, { question: 'Таблицата показва температурата на обяд през седмицата. Колко е средната температура?', answer: m, unit: '°C', wrongs: [n * m], hint: 'Събери всички температури и раздели на броя на дните.',
    figure: table(['ден', ...DAYS.slice(0, n)], [['°C', ...ys.map(sn)]]), key: `mt:${ys}`, explain: `(${ys.map(par).join(' + ')}) : ${n} = ${sn(n * m)} : ${n} = ${sn(m)} °C.` });
}

// --- диаграми ---
const CHARTS = [
  { what: 'колко книги е продала една книжарница всеки ден', names: ['понеделник', 'вторник', 'сряда', 'четвъртък', 'петък'], short: ['пн', 'вт', 'ср', 'чт', 'пт'], unit: 'книги' },
  { what: 'колко ученици от всяка паралелка са участвали в състезание', names: ['6 а', '6 б', '6 в', '6 г', '6 д'], short: ['6а', '6б', '6в', '6г', '6д'], unit: 'ученици' },
  { what: 'колко милиметра дъжд е паднал през месеца', names: ['януари', 'февруари', 'март', 'април', 'май', 'юни'], short: ['яну', 'фев', 'мар', 'апр', 'май', 'юни'], unit: 'мм' },
];
function chartData(ctx) {
  const rng = ctx.rng, c = rng.pick(CHARTS), n = Math.min(c.names.length, rint(rng, 4, 6)), step = rng.pick([1, 2, 5]), max = P(ctx).max ?? 40;
  const vs = uniq(Array.from({ length: n }, () => step * rint(rng, 1, Math.floor(max / step))));
  if (vs.length < n) return null;
  return { c, n, vs, rows: vs.map((v, i) => ({ name: c.short[i], v })), step: step === 1 ? 5 : step * 2 };
}
function chartRead(ctx) {
  const d = chartData(ctx);
  if (!d) return null;
  const rng = ctx.rng, i = rng.int(d.n), j = (i + 1 + rng.int(d.n - 1)) % d.n, k = rng.int(3);
  const [q, v, w] = k === 0 ? [`Колко е стойността за ${d.c.names[i]}?`, d.vs[i], [d.vs[j]]]
    : k === 1 ? [`С колко стойността за ${d.c.names[i]} е по-голяма от тази за ${d.c.names[j]}? (Ако е по-малка, запиши отрицателно число.)`, d.vs[i] - d.vs[j], [d.vs[j] - d.vs[i]]]
      : ['Колко е сборът на всички стойности?', d.vs.reduce((a, b) => a + b, 0), [d.vs.reduce((a, b) => a + b, 0) - d.vs[i]]];
  return nItem(ctx, { question: `Диаграмата показва ${d.c.what}. ${q}`, answer: v, wrongs: w, signed: k === 1, unit: k === 1 ? undefined : d.c.unit, figure: barChart(d.rows, d.step), key: `ch:${d.vs}:${k}:${i}:${j}`,
    hint: 'Отчети височината на стълбчето по скалата вляво.', explain: d.c.names.slice(0, d.n).map((nm, x) => `${nm}: ${d.vs[x]}`).join(', ') + '.' });
}
function chartTF(ctx) {
  const d = chartData(ctx);
  if (!d) return null;
  const rng = ctx.rng, k = rng.int(3), mi = d.vs.indexOf(Math.max(...d.vs));
  if (k === 0) { const ok = rng.chance(0.5), s = ok ? mi : (mi + 1 + rng.int(d.n - 1)) % d.n; return tf(ctx, `Най-голямата стойност е за ${d.c.names[s]}.`, ok, { figure: barChart(d.rows, d.step), explain: `Най-високото стълбче е за ${d.c.names[mi]} (${d.vs[mi]}).` }); }
  if (k === 1) { const sum = d.vs.reduce((a, b) => a + b, 0), ok = rng.chance(0.5), s = ok ? sum : sum + rng.pick([d.step, -d.step]); return tf(ctx, `Сборът на всички стойности е ${s}.`, ok, { figure: barChart(d.rows, d.step), explain: `${d.vs.join(' + ')} = ${sum}.` }); }
  const i = rng.int(d.n), j = (i + 1 + rng.int(d.n - 1)) % d.n, diff = d.vs[i] - d.vs[j], ok = rng.chance(0.5), s = ok ? diff : diff + rng.pick([d.step, -d.step]);
  if (s === 0) return null;
  return tf(ctx, `Стойността за ${d.c.names[i]} е с ${Math.abs(s)} ${s > 0 ? 'по-голяма' : 'по-малка'} от тази за ${d.c.names[j]}.`, ok, { figure: barChart(d.rows, d.step), explain: `${d.vs[i]} − ${d.vs[j]} = ${sn(diff)}.` });
}
function chartOrder(ctx) {
  const d = chartData(ctx);
  if (!d) return null;
  const idx = d.vs.map((v, i) => i).sort((a, b) => d.vs[b] - d.vs[a]);
  const it = orderItem(ctx, 'Подреди от най-голямата до най-малката стойност.', idx.map((i) => d.c.names[i]), idx.map((i) => `${d.c.names[i]}: ${d.vs[i]}`).join(', '));
  return it && { ...it, figure: barChart(d.rows, d.step), key: `cho:${d.vs}` };
}
function chartMean(ctx) {
  const d = chartData(ctx);
  if (!d) return null;
  const r = d.vs.reduce((a, b) => a + b, 0) % d.n;
  if (r) { d.vs[d.n - 1] += d.n - r; d.rows[d.n - 1].v = d.vs[d.n - 1]; }   // a whole mean
  if (new Set(d.vs).size < d.n) return null;
  const sum = d.vs.reduce((a, b) => a + b, 0);
  return nItem(ctx, { question: `Диаграмата показва ${d.c.what}. Колко е средноаритметичното на стойностите?`, answer: sum / d.n, wrongs: [sum], signed: false, figure: barChart(d.rows, d.step),
    hint: `Събери стойностите и раздели на ${d.n}.`, key: `chm:${d.vs}`, explain: `(${d.vs.join(' + ')}) : ${d.n} = ${sum} : ${d.n} = ${sum / d.n}.` });
}

// =====================================================================================================================
// 6. Геометрични фигури и тела
// =====================================================================================================================
const NGON = { 3: 'правилен триъгълник', 4: 'квадрат', 5: 'правилен петоъгълник', 6: 'правилен шестоъгълник', 8: 'правилен осмоъгълник', 9: 'правилен деветоъгълник', 10: 'правилен десетоъгълник', 12: 'правилен дванадесетоъгълник' };
const ngons = (ctx) => Object.keys(NGON).map(Number).filter((n) => n >= (P(ctx).min ?? 3) && n <= (P(ctx).max ?? 12));
function polyFacts(ctx) {
  const n = ctx.rng.pick(ngons(ctx)), back = ctx.rng.chance(0.3);
  if (back) return nItem(ctx, { question: `Централният ъгъл на правилен многоъгълник е ${360 / n}°. Колко страни има многоъгълникът?`, answer: n, signed: false, wrongs: [360 - 360 / n, 180 / n].filter(Number.isInteger),
    hint: 'Централният ъгъл е 360° : n.', key: `pfb:${n}`, explain: `360° : ${360 / n}° = ${n}.` });
  return nItem(ctx, { question: `Колко градуса е централният ъгъл на ${NGON[n]}?`, answer: 360 / n, unit: '°', signed: false, wrongs: [180 / n, 180 - 360 / n].filter(Number.isInteger),
    hint: 'Пълният ъгъл около центъра е 360°; разделяме го на броя на страните.', figure: regularPolygon(n, { central: true }), key: `pf:${n}`, explain: `360° : ${n} = ${360 / n}°.` });
}
function polyShapes(ctx) {
  const n = ctx.rng.pick(ngons(ctx));
  if (ctx.rng.chance(0.5)) {
    const wrongs = ctx.rng.shuffle(ngons(ctx).filter((m) => m !== n)).slice(0, 3).map((m) => NGON[m]);
    return choice(ctx.rng, NGON[n], wrongs, { question: 'Каква е фигурата?', figure: regularPolygon(n, { center: true }), key: `psh:${n}`, explain: `Фигурата има ${n} равни страни и равни ъгли: ${NGON[n]}.` });
  }
  const v = 360 / n, ws = uniq([180 / n, 180 - v, v * 2, 360 / (n + 1)].filter((x) => Number.isInteger(x) && x !== v)).slice(0, 3).map((x) => `${x}°`);
  if (ws.length < 2) return null;
  return choice(ctx.rng, `${v}°`, ws, { question: 'Колко градуса е оцветеният централен ъгъл?', figure: regularPolygon(n, { central: true }), key: `psc:${n}`, explain: `360° : ${n} = ${v}°.` });
}
function polyPerimeter(ctx) {
  const n = ctx.rng.pick(ngons(ctx)), a = rint(ctx.rng, 2, 25), back = ctx.rng.chance(0.4);
  return nItem(ctx, { question: back ? `Обиколката на ${NGON[n]} е ${n * a} см. Колко е страната му?` : `Страната на ${NGON[n]} е ${a} см. Колко е обиколката му?`, answer: back ? a : n * a, unit: 'см', signed: false,
    wrongs: back ? [n * a - n] : [a * 4, a * (n - 1)].filter((w) => w !== n * a), hint: `Многоъгълникът има ${n} равни страни.`, figure: regularPolygon(n, { side: back ? '?' : `${a}` }),
    key: `pp:${n}:${a}:${back}`, explain: back ? `${n * a} : ${n} = ${a} см.` : `${n} · ${a} = ${n * a} см.` });
}
const POLY_TF = [['Квадратът е правилен многоъгълник.', true], ['Всеки правоъгълник е правилен многоъгълник.', false], ['Правилният многоъгълник има равни страни и равни ъгли.', true],
  ['Правилният шестоъгълник се разделя на 6 равностранни триъгълника с общ връх в центъра.', true], ['Многоъгълник с равни страни винаги е правилен.', false]];
function polyTF(ctx) {
  if (ctx.rng.chance(0.25)) { const [s, ok] = ctx.rng.pick(POLY_TF); return tf(ctx, s, ok, { explain: ok ? 'Вярно.' : 'Правилният многоъгълник има и равни страни, и равни ъгли.' }); }
  const n = ctx.rng.pick(ngons(ctx)), ok = ctx.rng.chance(0.5), v = ok ? 360 / n : 180 / n;
  return tf(ctx, `Централният ъгъл на ${NGON[n]} е ${sn(v)}°.`, ok, { explain: `360° : ${n} = ${360 / n}°.` });
}

// --- окръжност и кръг ---
function circleFacts(ctx) {
  const r = rint(ctx.rng, ...lim(ctx).map((x) => Math.max(1, x))), byD = ctx.rng.chance(0.4);
  return nItem(ctx, { question: 'Колко е дължината на окръжността? Запиши я с π.', display: `${byD ? `d = ${2 * r}` : `r = ${r}`} см → C = _π см`, answer: 2 * r, signed: false,
    wrongs: [r, r * r, 4 * r], hint: (w) => (w === r * r ? 'Това е формулата за лице. Дължината е C = 2πr.' : 'C = 2πr = πd.'), key: `cf:${r}:${byD}`, explain: `C = 2πr = 2 · π · ${r} = ${2 * r}π см.` });
}
function circleApprox(ctx) {
  const r = rint(ctx.rng, 1, Math.min(lim(ctx)[1], 20)), v = clean(2 * 3.14 * r);
  return nItem(ctx, { question: 'Колко е дължината на окръжността? Смятай с π ≈ 3,14.', display: `r = ${r} см → C ≈ _ см`, answer: v, decimal: true, signed: false,
    wrongs: [clean(3.14 * r), clean(3.14 * r * r)], hint: (w) => (w === clean(3.14 * r) ? 'Това е πr. Дължината е 2πr.' : 'Това е лицето πr². Дължината е 2πr.'), key: `ca:${r}`,
    explain: `C = 2 · 3,14 · ${r} = ${sn(v)} см.` });
}
function circleHidden(ctx) {
  const r = rint(ctx.rng, 1, Math.min(lim(ctx)[1], 20)), d = ctx.rng.chance(0.3);
  return hiddenNum(ctx, { question: d ? 'Колко е диаметърът?' : 'Колко е радиусът?', display: `C = ${2 * r}π см → ${d ? 'd' : 'r'} = _ см`, answer: d ? 2 * r : r, signed: false,
    wrongs: d ? [r] : [2 * r], hint: 'C = 2πr = πd.', key: `ch:${r}:${d}`, explain: `C = 2πr = ${2 * r}π, затова r = ${r} см и d = ${2 * r} см.` });
}
const CIRCLE_TF = [['Диаметърът е два пъти по-дълъг от радиуса.', true], ['Отношението на дължината на окръжността към диаметъра ѝ е едно и също за всички окръжности.', true],
  ['Дължината на окръжността е C = πr.', false], ['π е точно 3,14.', false]];
function circleTF(ctx) {
  if (ctx.rng.chance(0.25)) { const [s, ok] = ctx.rng.pick(CIRCLE_TF); return tf(ctx, s, ok, { explain: 'd = 2r; C = 2πr = πd; π ≈ 3,14 (приблизително).' }); }
  const r = rint(ctx.rng, 1, 20), ok = ctx.rng.chance(0.5), v = ok ? 2 * r : ctx.rng.pick([r, r * r, 4 * r].filter((x) => x !== 2 * r));
  return tf(ctx, `Окръжност с радиус ${r} см има дължина ${v}π см.`, ok, { explain: `C = 2πr = ${2 * r}π см.` });
}
function discFacts(ctx) {
  const r = rint(ctx.rng, 1, Math.min(lim(ctx)[1], 15)), byD = ctx.rng.chance(0.3);
  return nItem(ctx, { question: 'Колко е лицето на кръга? Запиши го с π.', display: `${byD ? `d = ${2 * r}` : `r = ${r}`} см → S = _π кв. см`, answer: r * r, signed: false,
    wrongs: [2 * r, 4 * r * r, r], hint: (w) => (w === 2 * r ? 'Това е дължината на окръжността. Лицето е S = πr².' : w === 4 * r * r ? 'В S = πr² се взима радиусът, не диаметърът.' : 'S = πr² = π · r · r.'),
    key: `df:${r}:${byD}`, explain: `S = πr² = π · ${r}² = ${r * r}π кв. см.` });
}
function discHidden(ctx) {
  const r = rint(ctx.rng, 1, Math.min(lim(ctx)[1], 15));
  return hiddenNum(ctx, { question: 'Колко е радиусът на кръга?', display: `S = ${r * r}π кв. см → r = _ см`, answer: r, signed: false, wrongs: [r * r / 2].filter(Number.isInteger),
    hint: 'S = πr²: кое число на квадрат дава коефициента пред π?', key: `dh:${r}`, explain: `${r}² = ${r * r}, затова r = ${r} см.` });
}
function discTF(ctx) {
  const r = rint(ctx.rng, 1, 15), ok = ctx.rng.chance(0.5);
  if (ctx.rng.chance(0.3)) { const v = clean(3.14 * r * r), s = ok ? v : clean(2 * 3.14 * r); if (!ok && s === v) return null; return tf(ctx, `Кръг с радиус ${r} см има лице около ${sn(s)} кв. см (π ≈ 3,14).`, ok, { explain: `S ≈ 3,14 · ${r * r} = ${sn(v)} кв. см.` }); }
  const v = ok ? r * r : ctx.rng.pick([2 * r, 4 * r * r].filter((x) => x !== r * r));
  return tf(ctx, `Кръг с радиус ${r} см има лице ${v}π кв. см.`, ok, { explain: `S = πr² = ${r * r}π кв. см.` });
}
function discShapes(ctx) {
  const r = rint(ctx.rng, 1, 6), right = `${r * r}π кв. см`;
  const ws = uniq([2 * r, 4 * r * r, r * r * 2, r].filter((x) => x !== r * r)).slice(0, 3).map((x) => `${x}π кв. см`);
  if (ws.length < 2) return null;
  return choice(ctx.rng, right, ws, { question: `Едно квадратче е 1 см. Колко е лицето на кръга?`, figure: circleFig(r, { disc: true }), key: `ds:${r}`, explain: `r = ${r} см, S = πr² = ${right}.` });
}

// --- тела ---
const SOLID_NAMES = ['права призма', 'правилна пирамида', 'цилиндър', 'конус', 'кълбо'];
const SOLID_FIG = [['права призма', () => prism3()], ['права призма', () => solid('box')], ['права призма', () => solid('cube')], ['правилна пирамида', () => solid('pyramid')],
  ['цилиндър', () => solid('cylinder')], ['конус', () => solid('cone')], ['кълбо', () => solid('sphere')]];
function solidShapes(ctx) {
  const k = ctx.rng.int(SOLID_FIG.length), [name, fig] = SOLID_FIG[k];
  return choice(ctx.rng, name, ctx.rng.shuffle(SOLID_NAMES.filter((x) => x !== name)).slice(0, 3), { question: 'Какво е тялото?', figure: fig(), key: `ss:${k}`,
    explain: { 'права призма': 'Две еднакви успоредни основи — многоъгълници, околните стени са правоъгълници.', 'правилна пирамида': 'Основа — правилен многоъгълник, околните стени са триъгълници с общ връх.',
      'цилиндър': 'Две еднакви кръгли основи и околна повърхнина, която се развива в правоъгълник.', 'конус': 'Кръгла основа и връх.', 'кълбо': 'Всички точки на повърхнината му (сферата) са на еднакво разстояние от центъра.' }[name] });
}
const NGON_ADJ = { 3: 'триъгълна', 4: 'четириъгълна', 5: 'петоъгълна', 6: 'шестоъгълна', 7: 'седмоъгълна', 8: 'осмоъгълна' };
function solidCount(ctx) {
  const rng = ctx.rng, n = rint(rng, Math.max(3, P(ctx).min ?? 3), Math.min(8, P(ctx).max ?? 8)), prism = rng.chance(0.5), k = rng.int(4);
  const body = `${NGON_ADJ[n]} ${prism ? 'призма' : 'пирамида'}`;
  const Q = [['ръба', prism ? 3 * n : 2 * n], ['върха', prism ? 2 * n : n + 1], ['стени', prism ? n + 2 : n + 1], ['околни стени', n]][k];
  return { text: `${body} има`, what: Q[0], v: Q[1], n, prism, key: `sc:${n}:${prism}:${k}`,
    explain: prism ? `${NGON_ADJ[n]} призма: ${3 * n} ръба, ${2 * n} върха, ${n} околни стени и 2 основи (${n + 2} стени).` : `${NGON_ADJ[n]} пирамида: ${2 * n} ръба, ${n + 1} върха, ${n} околни стени и 1 основа (${n + 1} стени).` };
}
function solidFacts(ctx) {
  const c = solidCount(ctx);
  return nItem(ctx, { question: `Колко ${c.what} има ${c.text.replace(' има', '')}?`, answer: c.v, signed: false, wrongs: [c.n, c.v + 1, c.v - 1].filter((w) => w !== c.v),
    hint: c.prism ? 'Призмата има две еднакви основи с по n върха.' : 'Пирамидата има една основа с n върха и още един връх отгоре.', key: c.key, explain: c.explain });
}
const SOLID_TF = [['Развивката на цилиндъра се състои от два кръга и един правоъгълник.', true], ['Околните стени на правата призма са правоъгълници.', true],
  ['Околните стени на правилната пирамида са еднакви триъгълници.', true], ['Сферата има ръбове.', false], ['Кубът е права призма.', true], ['Конусът има две основи.', false],
  ['Основата на правилната пирамида е правилен многоъгълник.', true], ['Развивката на куба се състои от 6 еднакви квадрата.', true], ['Цилиндърът има един връх.', false],
  ['Развивката на конуса се състои от кръг и част от кръг (сектор).', true]];
function solidTF(ctx) {
  if (ctx.rng.chance(0.4)) { const [s, ok] = ctx.rng.pick(SOLID_TF); return tf(ctx, s, ok, { explain: ok ? 'Вярно.' : 'Невярно — виж елементите на тялото.' }); }
  const c = solidCount(ctx), ok = ctx.rng.chance(0.5), v = ok ? c.v : c.v + ctx.rng.pick([1, -1, c.n]);
  return tf(ctx, `${c.text[0].toUpperCase()}${c.text.slice(1)} ${v} ${c.what}.`, ok, { explain: c.explain });
}
const OBJECTS = { 'права призма': ['кутия за обувки', 'тухла', 'палатка', 'аквариум', 'шестостенен молив'], 'правилна пирамида': ['египетска пирамида', 'покривът на кула', 'стъклената пирамида пред Лувъра'],
  'цилиндър': ['консерва', 'свещ', 'тръба', 'чаша без дръжка'], 'конус': ['фунийка за сладолед', 'пътен конус', 'шапка за рожден ден'], 'кълбо': ['топка', 'глобус', 'перла', 'портокал'] };
function solidSort(ctx) {
  const bins = ctx.rng.sample(Object.keys(OBJECTS), 3);
  const cards = bins.flatMap((b, i) => ctx.rng.sample(OBJECTS[b], 2).map((text) => ({ text, bin: i })));
  return sortItem(ctx, 'На какво тяло прилича всеки предмет?', bins, cards, 'Призмата има две еднакви основи многоъгълници, пирамидата — основа и връх, цилиндърът — две кръгли основи, конусът — кръгла основа и връх.');
}

// --- обем и повърхнина на призма и пирамида ---
function prismCore(ctx) {
  const rng = ctx.rng, [lo, hi] = lim(ctx).map((x) => Math.max(1, x)), k = rng.int(5);
  if (k === 0) { const a = rint(rng, 2, 10), b = rint(rng, 2, 10), h = rint(rng, lo, hi), V = a * b * h;
    return { body: `Права призма с основа правоъгълник ${a} см × ${b} см и височина ${h} см`, ask: 'обем', value: V, unit: 'куб. см', wrongs: [a * b + h, 2 * (a + b) * h, a * b], hb: a * b, h, key: `pv:${a}:${b}:${h}`,
      explain: `V = B · h = ${a} · ${b} · ${h} = ${V} куб. см.` }; }
  if (k === 1) { const a = rint(rng, 2, 10), b = rint(rng, 2, 10), h = rint(rng, lo, hi), S = 2 * (a + b) * h;
    return { body: `Права призма с основа правоъгълник ${a} см × ${b} см и височина ${h} см`, ask: 'лице на околната повърхнина', value: S, unit: 'кв. см', wrongs: [a * b * h, (a + b) * h, S + 2 * a * b], key: `ps:${a}:${b}:${h}`,
      explain: `Околната повърхнина е периметърът на основата по височината: 2 · (${a} + ${b}) · ${h} = ${S} кв. см.` }; }
  if (k === 2) { const a = rint(rng, 2, 10), S = 6 * a * a, cube = rng.chance(0.5);
    return { body: `Куб с ръб ${a} см`, ask: cube ? 'лице на повърхнината' : 'обем', value: cube ? S : a ** 3, unit: cube ? 'кв. см' : 'куб. см', wrongs: cube ? [4 * a * a, a ** 3, 6 * a] : [6 * a * a, 3 * a, a * a], key: `pc:${a}:${cube}`,
      explain: cube ? `S = 6 · a² = 6 · ${a * a} = ${S} кв. см.` : `V = a³ = ${a}³ = ${a ** 3} куб. см.` }; }
  if (k === 3) { const [p, q] = rng.pick([[3, 4], [6, 8], [5, 12], [4, 6], [2, 6]]), h = rint(rng, lo, hi), B = (p * q) / 2;
    return { body: `Права триъгълна призма. Основата ѝ е правоъгълен триъгълник с катети ${p} см и ${q} см, височината на призмата е ${h} см`, ask: 'обем', value: B * h, unit: 'куб. см', wrongs: [p * q * h, B + h], hb: B, h, key: `pt:${p}:${q}:${h}`,
      explain: `B = ${p} · ${q} : 2 = ${B} кв. см; V = B · h = ${B} · ${h} = ${B * h} куб. см.` }; }
  const a = rint(rng, 2, 10), h = 3 * rint(rng, 1, 5), V = (a * a * h) / 3;
  return { body: `Правилна четириъгълна пирамида с основен ръб ${a} см и височина ${h} см`, ask: 'обем', value: V, unit: 'куб. см', wrongs: [a * a * h, a * h], hb: a * a, h, third: true, key: `py:${a}:${h}`,
    explain: `V = B · h : 3 = ${a}² · ${h} : 3 = ${V} куб. см.` };
}
const ASK = { 'обем': ['Колко е обемът?', 'Обемът'], 'лице на околната повърхнина': ['Колко е лицето на околната повърхнина?', 'Лицето на околната повърхнина'],
  'лице на повърхнината': ['Колко е лицето на повърхнината?', 'Лицето на повърхнината'] };
function prismFacts(ctx) {
  const c = prismCore(ctx);
  return nItem(ctx, { question: `${c.body}. ${ASK[c.ask][0]}`, answer: c.value, unit: c.unit, signed: false, wrongs: c.wrongs,
    hint: c.third ? 'Обемът на пирамидата е една трета от B · h.' : c.ask === 'обем' ? 'Обем = лице на основата · височина.' : 'Събери лицата на стените, които се искат.', key: `f:${c.key}`, explain: c.explain });
}
function prismHidden(ctx) {
  const c = prismCore(ctx);
  if (!c.hb) return null;
  const V = c.value;
  return nItem(ctx, { question: `${c.third ? 'Правилна пирамида' : 'Права призма'} има лице на основата ${c.hb} кв. см и обем ${V} куб. см. Колко е височината ѝ?`, answer: c.h, unit: 'см', signed: false,
    wrongs: [V - c.hb, c.third ? V / c.hb : 3 * V / c.hb].filter((w) => Number.isInteger(w) && w > 0), hint: c.third ? 'V = B · h : 3, затова h = 3V : B.' : 'V = B · h, затова h = V : B.',
    key: `h:${c.key}`, explain: c.third ? `h = 3 · ${V} : ${c.hb} = ${c.h} см.` : `h = ${V} : ${c.hb} = ${c.h} см.` });
}
function prismTF(ctx) {
  const c = prismCore(ctx), ok = ctx.rng.chance(0.5), v = ok ? c.value : ctx.rng.pick(c.wrongs.filter((w) => w !== c.value));
  return tf(ctx, `${c.body}. ${ASK[c.ask][1]} е ${v} ${c.unit}.`, ok, { explain: c.explain });
}
function prismHunt(ctx) {
  return hunt(ctx, () => {
    const rng = ctx.rng, a = rint(rng, 2, 9), b = rint(rng, 2, 9), h = rint(rng, 2, 12);
    return rng.chance(0.5) ? { text: `V = ${a} · ${b} · ${h} = ${a * b * h} куб. см`, wrong: `V = ${a} · ${b} · ${h} = ${a * b * h + rng.pick([a, b, 10])} куб. см` }
      : { text: `Sок = 2 · (${a} + ${b}) · ${h} = ${2 * (a + b) * h} кв. см`, wrong: `Sок = 2 · (${a} + ${b}) · ${h} = ${(a + b) * h} кв. см` };
  }, 3);
}

// --- цилиндър, конус, кълбо ---
function roundCore(ctx) {
  const rng = ctx.rng, [, hi] = lim(ctx), r = rint(rng, 1, Math.min(hi, 10)), k = rng.int(5);
  if (k === 0) { const h = rint(rng, 1, 12); return { body: `Цилиндър: r = ${r} см, h = ${h} см`, sym: 'V', value: r * r * h, unit: 'π куб. см', wrongs: [2 * r * h, r * h, 2 * r * r * h], r, h, key: `cv:${r}:${h}`,
    explain: `V = πr²h = π · ${r * r} · ${h} = ${r * r * h}π куб. см.`, hint: 'V = πr² · h (лицето на основата по височината).' }; }
  if (k === 1) { const h = rint(rng, 1, 12); return { body: `Цилиндър: r = ${r} см, h = ${h} см`, sym: 'S', value: 2 * r * r + 2 * r * h, unit: 'π кв. см', wrongs: [2 * r * h, r * r + 2 * r * h, r * r * h], key: `cs:${r}:${h}`,
    explain: `S = 2πr² + 2πrh = ${2 * r * r}π + ${2 * r * h}π = ${2 * r * r + 2 * r * h}π кв. см.`, hint: 'Две основи (2πr²) и околна повърхнина (2πrh).' }; }
  if (k === 2) { const h = 3 * rint(rng, 1, 5); return { body: `Конус: r = ${r} см, h = ${h} см`, sym: 'V', value: (r * r * h) / 3, unit: 'π куб. см', wrongs: [r * r * h, r * h], r, h, third: true, key: `kv:${r}:${h}`,
    explain: `V = πr²h : 3 = ${r * r} · ${h} : 3 · π = ${(r * r * h) / 3}π куб. см.`, hint: 'Обемът на конуса е една трета от πr²h.' }; }
  if (k === 3) return { body: `Сфера: r = ${r} см`, sym: 'S', value: 4 * r * r, unit: 'π кв. см', wrongs: [r * r, 2 * r * r, 4 * r], key: `ss:${r}`, explain: `S = 4πr² = 4 · ${r * r}π = ${4 * r * r}π кв. см.`, hint: 'Лицето на сферата е 4πr².' };
  const R = 3 * rint(rng, 1, 3);
  return { body: `Кълбо: r = ${R} см`, sym: 'V', value: (4 * R ** 3) / 3, unit: 'π куб. см', wrongs: [4 * R * R, R ** 3, 4 * R ** 3], key: `bv:${R}`, explain: `V = 4πr³ : 3 = 4 · ${R ** 3} : 3 · π = ${(4 * R ** 3) / 3}π куб. см.`, hint: 'V = 4πr³ : 3.' };
}
function roundFacts(ctx) {
  const c = roundCore(ctx);
  return nItem(ctx, { question: c.sym === 'V' ? 'Колко е обемът? Запиши го с π.' : 'Колко е лицето на повърхнината? Запиши го с π.', display: `${c.body} → ${c.sym} = _${c.unit}`, answer: c.value, signed: false,
    wrongs: c.wrongs, hint: c.hint, key: `f:${c.key}`, explain: c.explain });
}
function roundHidden(ctx) {
  let c = roundCore(ctx);
  for (let t = 0; !c.h && t < 20; t++) c = roundCore(ctx);
  if (!c.h) return null;
  return nItem(ctx, { question: 'Колко е височината?', display: `${c.body.split(':')[0]}: r = ${c.r} см, V = ${c.value}π куб. см → h = _ см`, answer: c.h, signed: false, unit: undefined,
    wrongs: [c.value / c.r, c.third ? c.value / (c.r * c.r) : 3 * c.value / (c.r * c.r)].filter((w) => Number.isInteger(w) && w !== c.h), hint: c.third ? 'h = 3V : (πr²).' : 'h = V : (πr²).', key: `h:${c.key}`, explain: c.explain });
}
const roundTF = (ctx) => { const c = roundCore(ctx); return asTF(() => ({ expr: `${c.body} → ${c.sym}`, value: c.value, wrongs: c.wrongs, show: (v) => `${sn(v)}${c.unit}`, explain: c.explain, key: c.key }))(ctx); };
const roundHunt = (ctx) => asHunt(() => { const c = roundCore(ctx); return { expr: `${c.body} → ${c.sym}`, value: c.value, wrongs: c.wrongs, show: (v) => `${sn(v)}${c.unit}`, key: c.key }; })(ctx);

// =====================================================================================================================
export const G6 = {
  numline: { 'g6.rat.numbers': axisPoint, 'g6.rat.compare': axisPoint },
  sorter: {
    'g6.rat.numbers': signSort, 'g6.rat.muldiv': muldivSort, 'g6.rat.coords': quadrantSort, 'g6.logic.relations': logicSort, 'g6.pow.rational': ratPowSort,
    'g6.pow.primes': primesSort, 'g6.pow.pythagoras': squaresSort, 'g6.eq.equalities': equalitySort, 'g6.prop.direct': propSort, 'g6.stat.sets': setsSort,
    'g6.stat.probability': probSort, 'g6.geo.solids': solidSort,
  },
  truefalse: {
    'g6.rat.numbers': signTF, 'g6.rat.opposite': oppTF, 'g6.rat.compare': ratCompareTF, 'g6.rat.addsub': asTF(addsubCore), 'g6.rat.muldiv': asTF(muldivCore),
    'g6.rat.expressions': asTF(exprCore), 'g6.rat.unknown': unknownTF, 'g6.rat.coords': coordTF, 'g6.rat.symmetric': symTF, 'g6.logic.relations': logicTF,
    'g6.pow.meaning': asTF(powCore), 'g6.pow.rules': asTF(rulesCore), 'g6.pow.rational': ratPowTF, 'g6.pow.expr': asTF(powExprCore), 'g6.pow.primes': primesTF,
    'g6.pow.standard': standardTF, 'g6.pow.pythagoras': pythTF, 'g6.eq.equalities': equalityTF, 'g6.eq.linear': linTF, 'g6.eq.model': modelPlausible,
    'g6.prop.ratio': ratioTF, 'g6.prop.proportion': propTF, 'g6.prop.direct': propDirectTF, 'g6.stat.sets': setsTF, 'g6.stat.probability': probTF, 'g6.stat.mean': meanTF,
    'g6.stat.charts': chartTF, 'g6.geo.polygon': polyTF, 'g6.geo.circle': circleTF, 'g6.geo.disc': discTF, 'g6.geo.solids': solidTF, 'g6.geo.prism': prismTF, 'g6.geo.round': roundTF,
  },
  problem: { 'g6.rat.numbers': situation, 'g6.rat.unknown': unknownWords, 'g6.eq.model': modelProblem, 'g6.prop.proportion': propProblem, 'g6.prop.direct': propWords },
  facts: {
    'g6.rat.opposite': oppFacts, 'g6.rat.addsub': asNumber(addsubCore), 'g6.rat.muldiv': asNumber(muldivCore), 'g6.pow.meaning': asNumber(powCore), 'g6.pow.rules': rulesNum,
    'g6.pow.rational': asNumber((ctx) => ratPowCore(ctx)), 'g6.pow.standard': standardFacts, 'g6.pow.pythagoras': pythFacts, 'g6.eq.linear': linFacts, 'g6.prop.ratio': ratioFacts,
    'g6.stat.sets': setsFacts, 'g6.stat.probability': probFacts, 'g6.stat.mean': meanFacts, 'g6.stat.charts': chartMean, 'g6.geo.polygon': polyFacts, 'g6.geo.circle': circleFacts,
    'g6.geo.disc': discFacts, 'g6.geo.solids': solidFacts, 'g6.geo.prism': prismFacts, 'g6.geo.round': roundFacts,
  },
  hidden: {
    'g6.rat.opposite': oppHidden, 'g6.rat.addsub': addsubHidden, 'g6.rat.muldiv': muldivHidden, 'g6.rat.unknown': unknownHidden, 'g6.rat.coords': coordHidden,
    'g6.rat.symmetric': symHidden, 'g6.pow.meaning': powHidden, 'g6.pow.rules': rulesHidden, 'g6.pow.primes': primesHidden, 'g6.pow.standard': standardHidden,
    'g6.pow.pythagoras': pythHidden, 'g6.eq.equalities': eqStepHidden, 'g6.prop.proportion': propHidden, 'g6.stat.mean': meanHidden, 'g6.geo.circle': circleHidden,
    'g6.geo.disc': discHidden, 'g6.geo.prism': prismHidden, 'g6.geo.round': roundHidden,
  },
  compare: {
    'g6.rat.opposite': oppCompare, 'g6.rat.compare': ratCompare, 'g6.rat.expressions': exprCompare, 'g6.logic.relations': negation, 'g6.pow.meaning': powCompare,
    'g6.pow.rational': ratPowCompare, 'g6.pow.expr': powExprCompare, 'g6.pow.standard': standardCompare, 'g6.prop.ratio': ratioCompare,
  },
  order: { 'g6.rat.compare': ratOrder, 'g6.pow.standard': standardOrder, 'g6.eq.linear': linOrder, 'g6.stat.charts': chartOrder },
  bughunt: {
    'g6.rat.addsub': asHunt(addsubCore), 'g6.rat.muldiv': asHunt(muldivCore), 'g6.rat.expressions': asHunt(exprCore), 'g6.rat.unknown': unknownHunt,
    'g6.logic.relations': negationHunt, 'g6.pow.rules': asHunt(rulesCore), 'g6.pow.expr': asHunt(powExprCore), 'g6.eq.equalities': eqStepHunt, 'g6.eq.linear': linHunt,
    'g6.prop.proportion': propHunt, 'g6.geo.prism': prismHunt, 'g6.geo.round': roundHunt,
  },
  orderops: { 'g6.rat.expressions': asNumber(exprCore, { question: 'Пресметни. Внимавай за реда на действията.' }), 'g6.pow.expr': asNumber(powExprCore, { question: 'Пресметни. Внимавай за реда на действията.' }) },
  shapes: { 'g6.rat.coords': coordChoice, 'g6.rat.symmetric': symChoice, 'g6.geo.polygon': polyShapes, 'g6.geo.disc': discShapes, 'g6.geo.solids': solidShapes },
  perimeter: { 'g6.rat.symmetric': rectInPlane, 'g6.geo.polygon': polyPerimeter, 'g6.geo.circle': circleApprox },
  build: { 'g6.pow.meaning': powBuild, 'g6.pow.primes': primesBuild },
  fractions: { 'g6.prop.ratio': ratioChoice, 'g6.stat.probability': probChoice },
  table: { 'g6.prop.direct': propTable, 'g6.stat.mean': meanTable, 'g6.stat.charts': chartRead },
  solution: { 'g6.eq.model': modelSolution },
};
