/*! TeachMe — Състезателна математика · IV клас: кръгове, магически квадрати, ребуси, кубчета, истина и лъжа, претегляния, чекмеджета · PolyForm Noncommercial 1.0.0 */
// Each maker takes (rng, level) and returns an item; `meta.g4` names the maker, so that the tests can check the
// answer another way (brute force over all cases where it can).
import { numberItem, choiceItem, stepsItem, kids, cap, between, listAnd } from './util.js';
import { venn as vennFig, numberSquare, columnRebus, cubeBox } from '../figures.js';

const YES_NO = ['да', 'не'];
const yesNo = (rng, yes, o) => choiceItem(rng, { ...o, right: yes ? 'да' : 'не', wrongs: [yes ? 'не' : 'да'], keepOrder: true, order: YES_NO });

// --- кръгове за две групи ----------------------------------------------------------------------------
const VENN2 = [
  { a: 'футбол', b: 'плуване', one: (x) => `тренират ${x}`, not: (x) => `не тренират ${x}`, both: (a, b) => `тренират и ${a}, и ${b}`, none: (a, b) => `не тренират нито ${a}, нито ${b}` },
  { a: 'английски', b: 'немски', one: (x) => `учат ${x}`, not: (x) => `не учат ${x}`, both: (a, b) => `учат и ${a}, и ${b}`, none: (a, b) => `не учат нито ${a}, нито ${b}` },
  { a: 'шах', b: 'рисуване', one: (x) => `ходят на ${x}`, not: (x) => `не ходят на ${x}`, both: (a, b) => `ходят и на ${a}, и на ${b}`, none: (a, b) => `не ходят нито на ${a}, нито на ${b}` },
  { a: 'котка', b: 'куче', one: (x) => `имат ${x}`, not: (x) => `нямат ${x}`, both: (a, b) => `имат и ${a}, и ${b}`, none: (a, b) => `нямат нито ${a}, нито ${b}` },
];
const VENN3 = [
  { items: ['шах', 'рисуване', 'музика'], all: 'Всяко дете от един клас ходи поне на един от кръжоците шах, рисуване и музика.',
    on: (x) => `На ${x} ходят`, and: (x, y) => `На ${x} и на ${y} ходят`, three: 'На трите кръжока ходят', only: (x) => `ходят само на ${x}` },
  { items: ['футбол', 'плуване', 'тенис'], all: 'Всяко дете от един клас тренира поне един от спортовете футбол, плуване и тенис.',
    on: (x) => `${cap(x)} тренират`, and: (x, y) => `${cap(x)} и ${y} тренират`, three: 'И трите спорта тренират', only: (x) => `тренират само ${x}` },
];
const HINT_VENN = 'Нарисувай два кръга, които се застъпват. Кои деца са броени два пъти?';

export function venn(rng, level) {
  const kind = level === 'easy' ? rng.pick(['none', 'both', 'onlyA', 'total']) : rng.pick(['three', 'threeOnly', 'minBoth']);
  if (kind === 'three' || kind === 'threeOnly') {
    const C = rng.pick(VENN3), [x, y, z] = C.items;
    const r = { a: between(rng, 1, 9), b: between(rng, 1, 9), c: between(rng, 1, 9), ab: between(rng, 1, 6), ac: between(rng, 1, 6), bc: between(rng, 1, 6), abc: between(rng, 2, 5) };
    const A = r.a + r.ab + r.ac + r.abc, B = r.b + r.ab + r.bc + r.abc, Cc = r.c + r.ac + r.bc + r.abc;
    const AB = r.ab + r.abc, AC = r.ac + r.abc, BC = r.bc + r.abc, N = r.a + r.b + r.c + r.ab + r.ac + r.bc + r.abc;
    const say = `${C.all} ${C.on(x)} ${A} деца, ${C.on(y).toLowerCase()} ${B}, ${C.on(z).toLowerCase()} ${Cc}. ${C.and(x, y)} ${AB} деца, ${C.and(x, z).toLowerCase()} ${AC}, ${C.and(y, z).toLowerCase()} ${BC}. ${C.three} ${r.abc} деца.`;
    const lines = ['Попълваме трите кръга от средата навън.', `В средата (и трите): ${r.abc}.`,
      `Само ${x} и ${y}, без ${z}: ${AB} − ${r.abc} = ${r.ab}. Само ${x} и ${z}: ${AC} − ${r.abc} = ${r.ac}. Само ${y} и ${z}: ${BC} − ${r.abc} = ${r.bc}.`,
      `Само ${x}: ${A} − ${r.ab} − ${r.ac} − ${r.abc} = ${r.a}.`];
    if (kind === 'three') {
      lines.push(`Само ${y}: ${B} − ${r.ab} − ${r.bc} − ${r.abc} = ${r.b}. Само ${z}: ${Cc} − ${r.ac} − ${r.bc} − ${r.abc} = ${r.c}.`,
        `Всички деца: ${r.a} + ${r.b} + ${r.c} + ${r.ab} + ${r.ac} + ${r.bc} + ${r.abc} = ${N}.`, `Отговор: ${N}.`);
      return numberItem({ key: `venn:3:${Object.values(r).join(',')}:${VENN3.indexOf(C)}`, figure: vennFig(C.items.map(cap)), answer: N, hint: 'Попълни кръговете от средата навън.',
        question: `${say} Колко деца има в класа?`, solution: lines, meta: { g4: 'venn', kind, r } });
    }
    lines.push(`Отговор: ${r.a}.`);
    return numberItem({ key: `venn:3o:${Object.values(r).join(',')}:${VENN3.indexOf(C)}`, figure: vennFig(C.items.map(cap)), answer: r.a, hint: 'Попълни кръговете от средата навън.',
      question: `${say} Колко деца ${C.only(x)}?`, solution: lines, meta: { g4: 'venn', kind, r } });
  }
  const C = rng.pick(VENN2), { a, b } = C;
  const x = between(rng, 2, 15), y = between(rng, 2, 15), z = between(rng, kind === 'minBoth' || kind === 'both' ? 1 : 2, 10);
  const w = kind === 'both' || kind === 'minBoth' ? 0 : between(rng, kind === 'none' ? 1 : 2, 8);
  const A = x + z, B = y + z, N = x + y + z + w;
  const fig = vennFig([cap(a), cap(b)]), r = { x, y, z, w }, key = `venn:${kind}:${x}:${y}:${z}:${w}:${VENN2.indexOf(C)}`;
  const meta = { g4: 'venn', kind, r };
  if (kind === 'none') {
    return numberItem({ key, figure: fig, answer: w, hint: HINT_VENN, meta,
      question: `В един клас има ${N} деца. ${A} от тях ${C.one(a)}, ${B} ${C.one(b)}, а ${z} ${C.both(a, b)}. Колко деца ${C.none(a, b)}?`,
      solution: [`Ако съберем ${A} + ${B} = ${A + B}, децата, които ${C.both(a, b)}, са броени два пъти.`,
        `Без повторението: ${A + B} − ${z} = ${A + B - z} деца са поне в едната група.`, `Останалите: ${N} − ${A + B - z} = ${w}.`, `Отговор: ${w}.`] });
  }
  if (kind === 'both') {
    return numberItem({ key, figure: fig, answer: z, hint: HINT_VENN, meta,
      question: `В един клас има ${N} деца. ${A} от тях ${C.one(a)}, а ${B} ${C.one(b)}. Всяко дете е поне в едната група. Колко деца ${C.both(a, b)}?`,
      solution: [`${A} + ${B} = ${A + B}, а децата са само ${N}.`, `Всяко дете е поне в едната група, значи ${A + B} − ${N} = ${z} деца са броени два пъти: те ${C.both(a, b)}.`,
        `Проверка: само ${a}: ${A} − ${z} = ${x}, само ${b}: ${B} − ${z} = ${y}, ${x} + ${y} + ${z} = ${N} ✔`, `Отговор: ${z}.`] });
  }
  if (kind === 'onlyA') {
    return numberItem({ key, figure: fig, answer: x, hint: 'Кои от тези деца са и в другата група?', meta,
      question: `В един клас ${A} деца ${C.one(a)}, ${B} ${C.one(b)}, а ${z} ${C.both(a, b)}. Колко деца ${C.one(a)}, но ${C.not(b)}?`,
      solution: [`От ${A}-те деца, които ${C.one(a)}, ${z} са и в другата група.`, `Само ${a}: ${A} − ${z} = ${x}.`, `Отговор: ${x}.`] });
  }
  if (kind === 'total') {
    return numberItem({ key, figure: fig, answer: N, hint: HINT_VENN, meta,
      question: `В един клас ${A} деца ${C.one(a)}, ${B} ${C.one(b)}, ${z} ${C.both(a, b)}, а ${w} ${C.none(a, b)}. Колко деца има в класа?`,
      solution: [`Само ${a}: ${A} − ${z} = ${x}. Само ${b}: ${B} − ${z} = ${y}.`, `Всички: ${x} + ${y} + ${z} + ${w} = ${N}.`,
        `Внимавай: не е ${A} + ${B} + ${w}, защото ${z} деца щяха да са броени два пъти.`, `Отговор: ${N}.`] });
  }
  // minBoth: the least number in both groups
  return numberItem({ key, figure: fig, answer: z, hint: 'Ако никое дете не е и в двете групи, колко деца трябва да има поне?', meta,
    question: `В един клас има ${N} деца. ${A} от тях ${C.one(a)}, а ${B} ${C.one(b)}. Най-малко колко деца ${C.both(a, b)}?`,
    solution: [`Ако никое дете не беше и в двете групи, децата щяха да са поне ${A} + ${B} = ${A + B}. А те са само ${N}.`,
      `Значи поне ${A + B} − ${N} = ${z} деца са и в двете групи.`, `Може да са точно толкова: ${x} само ${a}, ${y} само ${b} и ${z} в двете, общо ${N}.`, `Отговор: ${z}.`] });
}

export function vennGuided(rng) {
  const C = rng.pick(VENN2), { a, b } = C, x = between(rng, 2, 15), y = between(rng, 2, 15), z = between(rng, 2, 10), w = between(rng, 1, 8);
  const A = x + z, B = y + z, N = x + y + z + w;
  return stepsItem({ key: `gvenn:${x}:${y}:${z}:${w}:${VENN2.indexOf(C)}`, figure: vennFig([cap(a), cap(b)]),
    question: `В един клас има ${N} деца. ${A} от тях ${C.one(a)}, ${B} ${C.one(b)}, а ${z} ${C.both(a, b)}. Колко деца ${C.none(a, b)}?`,
    steps: [{ q: `Колко деца ${C.one(a)}, но ${C.not(b)}?`, a: x, hint: `${A} − ${z}` },
      { q: `Колко деца ${C.one(b)}, но ${C.not(a)}?`, a: y, hint: `${B} − ${z}` },
      { q: 'Колко деца са поне в едната група?', a: x + y + z, hint: `${x} + ${y} + ${z}` },
      { q: `Колко деца ${C.none(a, b)}?`, a: w, hint: `${N} − ${x + y + z}` }],
    solution: [`Само ${a}: ${A} − ${z} = ${x}. Само ${b}: ${B} − ${z} = ${y}.`, `Поне в едната група: ${x} + ${y} + ${z} = ${x + y + z}.`, `Останалите: ${N} − ${x + y + z} = ${w}.`, `Отговор: ${w}.`],
    meta: { g4: 'venn', kind: 'none', r: { x, y, z, w } } });
}

// --- магически квадрати ---------------------------------------------------------------------------------
const LO = [2, 7, 6, 9, 5, 1, 4, 3, 8];
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const LINE_NAMES = ['горния ред', 'средния ред', 'долния ред', 'лявата колона', 'средната колона', 'дясната колона',
  'линията от горния ляв до долния десен ъгъл', 'линията от горния десен до долния ляв ъгъл'];
const rot = (q) => [6, 3, 0, 7, 4, 1, 8, 5, 2].map((i) => q[i]);
const flip = (q) => [2, 1, 0, 5, 4, 3, 8, 7, 6].map((i) => q[i]);
const SYMS = (() => { const out = []; let q = LO; for (let i = 0; i < 4; i++) { out.push(q, flip(q)); q = rot(q); } return out; })();

/**
 * Fill cells line by line: a line with one empty cell gets it (when the sum is known); a full line gives the sum.
 * Returns only the steps needed for `target`, or null when this does not reach it.
 */
export function magicSteps(cells, S0, target) {
  const v = cells.slice(), steps = [];
  let S = S0;
  for (let moved = true; moved && v[target] == null;) {
    moved = false;
    for (let i = 0; i < LINES.length && v[target] == null; i++) {
      const L = LINES[i], empty = L.filter((c) => v[c] == null);
      if (S == null && !empty.length) { S = L.reduce((s, c) => s + v[c], 0); steps.push({ line: i, sum: true }); moved = true; }
      else if (S != null && empty.length === 1) {
        const others = L.filter((c) => c !== empty[0]);
        v[empty[0]] = S - others.reduce((s, c) => s + v[c], 0);
        steps.push({ line: i, cell: empty[0], others: others.map((c) => v[c]), val: v[empty[0]] });
        moved = true;
      }
    }
  }
  if (v[target] == null) return null;
  // keep only the steps the answer needs
  const need = new Set([target]);
  let needSum = false;
  const keep = [];
  for (let k = steps.length - 1; k >= 0; k--) {
    const st = steps[k];
    if (st.sum ? needSum : need.has(st.cell)) {
      keep.unshift(st);
      LINES[st.line].forEach((c) => need.add(c));
      if (!st.sum) needSum = true;
    }
  }
  return { steps: keep };
}

export function magic(rng, level) {
  const easy = level === 'easy';
  const m = easy ? 1 : rng.pick([1, 2, 3, 5]), c = easy ? between(rng, 0, 10) : between(rng, 0, 30);
  const sq = rng.pick(SYMS).map((x) => m * x + c), S = 3 * (5 * m + c), target = rng.int(9);
  for (let t = 0; t < 30; t++) {
    const cells = sq.slice();
    cells[target] = null;
    for (const i of rng.shuffle([...Array(9).keys()].filter((k) => k !== target))) {
      if (easy && cells.filter((x) => x == null).length >= 4) break;
      const save = cells[i];
      cells[i] = null;
      if (!magicSteps(cells, easy ? S : null, target)) cells[i] = save;
    }
    const res = magicSteps(cells, easy ? S : null, target);
    if (!res || res.steps.filter((s) => !s.sum).length < (easy ? 1 : 2)) continue;
    const shownCells = cells.map((x, i) => (i === target ? '?' : x));
    const lines = [easy ? `Сборът във всяка линия е ${S}.` : null];
    for (const st of res.steps) {
      lines.push(st.sum ? `В ${LINE_NAMES[st.line]} всички числа са дадени: ${LINES[st.line].map((k) => sq[k]).join(' + ')} = ${S}. Това е сборът във всяка линия.`
        : `В ${LINE_NAMES[st.line]} липсва едно число: ${S} − ${st.others.join(' − ')} = ${st.val}.`);
    }
    lines.push(`Отговор: ${sq[target]}.`);
    return numberItem({ key: `magic:${level}:${sq.join(',')}:${cells.map((x) => (x == null ? '_' : 'x')).join('')}:${target}`, figure: numberSquare(shownCells), answer: sq[target],
      hint: easy ? 'Търси ред, колона или линия от ъгъл до ъгъл, в която липсва само едно число.' : 'Първо намери сбора: има ли ред, колона или линия, в която всички числа са дадени?',
      question: `Това е магически квадрат: сборът на трите числа във всеки ред, във всяка колона и по всяка от двете линии от ъгъл до ъгъл е ${easy ? S : 'един и същ'}. Кое число трябва да стои на мястото на „?“?`,
      solution: lines.filter(Boolean), meta: { g4: 'magic', sq, cells, target, S: easy ? S : null } });
  }
  return null;
}

// --- ребуси ----------------------------------------------------------------------------------------------
const PLACES = ['Единици', 'Десетици', 'Стотици', 'Хиляди', 'Десетохиляди'];
const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'К', 'М', 'Н', 'О', 'Р', 'С', 'Т'];
const digitAt = (n, i) => { const s = String(n); return i < s.length ? Number(s[s.length - 1 - i]) : null; };

/** Column lines for x + y = z, with `hidden` = Set of "row:place" shown as ? (rows 0, 1, 2 = x, y, z). */
function columnLines(x, y, z, hidden) {
  const lines = [];
  let carry = 0;
  for (let i = 0; i < String(z).length; i++) {
    const dx = digitAt(x, i), dy = digitAt(y, i), dz = digitAt(z, i), s = (dx || 0) + (dy || 0) + carry, nc = s >= 10 ? 1 : 0;
    const h = [0, 1, 2].find((r) => hidden.has(`${r}:${i}`));
    const expr = (rep) => [...[dx, dy].map((d, k) => (d == null ? null : k === rep ? '?' : String(d))).filter(Boolean), ...(carry ? ['1'] : [])].join(' + ');
    const tail = nc ? ', 1 наум' : '';
    if (dx == null && dy == null) lines.push(`${PLACES[i]}: остава 1 наум${h === 2 ? ', значи ? = 1' : ''}.`);
    else if (h === 0 || h === 1) lines.push(`${PLACES[i]}: ${expr(h)} завършва на ${dz}. Значи ? = ${h === 0 ? dx : dy} (${expr(-1)} = ${s}${tail}).`);
    else if (h === 2) lines.push(`${PLACES[i]}: ${expr(-1)} = ${s}. Значи ? = ${dz}${tail}.`);
    else lines.push(`${PLACES[i]}: ${expr(-1)} = ${s}${tail}.`);
    carry = nc;
  }
  return lines;
}

/** All ways to put different digits for different letters in w1 + w2 = w3 (no number starts with 0); stops at `limit`. */
export function solveAdd(w1, w2, w3, limit = 2) {
  const lead = new Set([w1[0], w2[0], w3[0]]), L = w3.length, val = {}, used = Array(10).fill(false), sols = [];
  if (w1.length > L || w2.length > L) return sols;
  const col = (w, i) => w[w.length - 1 - i];
  const tryL = (ch, next) => {
    if (ch === undefined) return next(0);
    if (ch in val) return next(val[ch]);
    for (let d = 0; d < 10 && sols.length < limit; d++) {
      if (used[d] || (d === 0 && lead.has(ch))) continue;
      val[ch] = d; used[d] = true;
      next(d);
      used[d] = false; delete val[ch];
    }
  };
  const go = (i, carry) => {
    if (sols.length >= limit) return;
    if (i === L) { if (!carry) sols.push({ ...val }); return; }
    const c = col(w3, i);
    tryL(col(w1, i), (da) => tryL(col(w2, i), (db) => {
      const s = da + db + carry, dc = s % 10, nc = s >= 10 ? 1 : 0;
      if (c in val) { if (val[c] === dc) go(i + 1, nc); return; }
      if (used[dc] || (dc === 0 && lead.has(c))) return;
      val[c] = dc; used[dc] = true;
      go(i + 1, nc);
      used[dc] = false; delete val[c];
    }));
  };
  go(0, 0);
  return sols;
}
/** Column lines of a solved letter sum: "Единици: С + Н = 7 + 1 = 8, значи Г = 8." */
function letterLines(w1, w2, w3, x, y) {
  const lines = [];
  let carry = 0;
  const at = (w, i) => w[w.length - 1 - i];
  for (let i = 0; i < w3.length; i++) {
    const dx = digitAt(x, i), dy = digitAt(y, i), s = (dx || 0) + (dy || 0) + carry, nc = s >= 10 ? 1 : 0;
    const ls = [at(w1, i), at(w2, i)].filter(Boolean), ds = [dx, dy].filter((d) => d != null);
    if (!ls.length) { lines.push(`${PLACES[i]}: остава 1 наум, значи ${at(w3, i)} = 1.`); break; }
    const c = carry ? ' + 1' : '';
    lines.push(`${PLACES[i]}: ${ls.join(' + ')}${c} = ${ds.join(' + ')}${c} = ${s}, значи ${at(w3, i)} = ${s % 10}${nc ? ', 1 наум' : ''}.`);
    carry = nc;
  }
  return lines;
}

export function rebus(rng, level) {
  if (level === 'easy') {
    const sub = rng.chance(0.4);
    const x = between(rng, 100, 9999), y = between(rng, 100, sub ? x - 10 : 9999);
    const [p, q, r] = sub ? [y, x - y, x] : [x, y, x + y];   // shown as p + q = r, or r − p = q (the same columns)
    const w = String(r).length, cols = rng.sample([...Array(w).keys()], between(rng, 2, Math.min(4, w)));
    const hidden = new Set();
    for (const i of cols) {
      const rows = [0, 1, 2].filter((k) => digitAt([p, q, r][k], i) != null);
      hidden.add(`${rng.pick(rows)}:${i}`);
    }
    const mask = (n, row) => String(n).split('').map((d, j, a) => (hidden.has(`${row}:${a.length - 1 - j}`) ? '*' : d)).join('');
    const stars = [...hidden].map((hk) => { const [row, i] = hk.split(':').map(Number); return digitAt([p, q, r][row], i); });
    const ans = stars.reduce((s, d) => s + d, 0);
    const figure = sub ? columnRebus([mask(r, 2), mask(p, 0), mask(q, 1)], '-') : columnRebus([mask(p, 0), mask(q, 1), mask(r, 2)], '+');
    return numberItem({ key: `rebus:stars:${p}:${q}:${sub}:${[...hidden].sort().join(',')}`, figure, answer: ans,
      hint: 'Започни от единиците. Помни дали има 1 наум.',
      question: `Всяка звездичка скрива една цифра. Намери скритите цифри. Колко е сборът им?`,
      solution: [sub ? `Изваждането ${mask(r, 2)} − ${mask(p, 0)} = ${mask(q, 1)} е същото като събирането ${mask(p, 0)} + ${mask(q, 1)} = ${mask(r, 2)}. Решаваме него, от единиците.` : 'Решаваме от единиците нагоре.',
        ...columnLines(p, q, r, hidden), sub ? `Проверка: ${r} − ${p} = ${q} ✔` : `Проверка: ${p} + ${q} = ${r} ✔`, `Скритите цифри са ${stars.join(', ')}, сборът им е ${ans}.`, `Отговор: ${ans}.`],
      meta: { g4: 'rebus', kind: 'stars', p, q, r, stars, hidden: [...hidden] } });
  }
  const kind = rng.pick(['swap', 'swapDiff', 'swap3', 'letters', 'letters']);
  if (kind === 'swap') {
    const k = between(rng, 3, 17);
    return numberItem({ key: `rebus:swap:${k}`, answer: k, hint: 'АБ е А десетици и Б единици. Колко десетици и колко единици има в АБ + БА?',
      question: `А и Б са различни цифри, и двете различни от 0. Двуцифрените числа АБ и БА имат сбор ${11 * k}. Колко е А + Б?`,
      solution: ['АБ е А десетици и Б единици. БА е Б десетици и А единици.', 'Заедно: (А + Б) десетици и (А + Б) единици, тоест 11 пъти по (А + Б).',
        `А + Б = ${11 * k} : 11 = ${k}.`, `Например: ${Math.max(1, k - 9)}${k - Math.max(1, k - 9)} + ${k - Math.max(1, k - 9)}${Math.max(1, k - 9)} = ${11 * k} ✔`, `Отговор: ${k}.`].filter(Boolean),
      meta: { g4: 'rebus', kind, k, S: 11 * k } });
  }
  if (kind === 'swapDiff' || kind === 'swap3') {
    const k = between(rng, 1, 8), three = kind === 'swap3', f = three ? 99 : 9, B = between(rng, 1, 9 - k), A = B + k;
    return numberItem({ key: `rebus:${kind}:${k}`, answer: k, hint: three ? 'Средната цифра е една и съща и в двете числа. С колко се променят стотиците и единиците?' : 'АБ е А десетици и Б единици. Колко е АБ − БА?',
      question: three ? `А, Б и В са цифри, А и В са различни от 0 и А е по-голяма от В. Разликата на трицифрените числа АБВ и ВБА е ${f * k}. Колко е А − В?`
        : `А и Б са цифри, различни от 0, и А е по-голяма от Б. Разликата на двуцифрените числа АБ и БА е ${f * k}. Колко е А − Б?`,
      solution: three ? ['АБВ е А стотици, Б десетици и В единици. ВБА е В стотици, Б десетици и А единици.', 'Десетиците са еднакви. Остават (А − В) стотици без (А − В) единици, тоест 99 пъти по (А − В).',
        `А − В = ${f * k} : 99 = ${k}.`, `Например: ${A}0${B} − ${B}0${A} = ${A * 100 + B - B * 100 - A} ✔`, `Отговор: ${k}.`]
        : ['АБ е А десетици и Б единици. БА е Б десетици и А единици.', 'АБ − БА е (А − Б) десетици без (А − Б) единици, тоест 9 пъти по (А − Б).',
          `А − Б = ${f * k} : 9 = ${k}.`, `Например: ${A}${B} − ${B}${A} = ${9 * k} ✔`, `Отговор: ${k}.`],
      meta: { g4: 'rebus', kind, k, d: f * k } });
  }
  // letters: a letter sum with exactly one solution
  for (let t = 0; t < 1500; t++) {
    const [l1, l2] = rng.pick([[2, 2], [3, 2], [3, 3], [3, 3]]);
    const x = between(rng, 10 ** (l1 - 1), 10 ** l1 - 1), y = between(rng, 10 ** (l2 - 1), 10 ** l2 - 1), z = x + y;
    const ds = [...new Set(`${x}${y}${z}`)];
    if (ds.length < 4 || ds.length > 7) continue;
    const lettersFor = rng.sample(LETTERS, ds.length), map = Object.fromEntries(ds.map((d, i) => [d, lettersFor[i]]));
    const w = (n) => String(n).split('').map((d) => map[d]).join('');
    const [w1, w2, w3] = [w(x), w(y), w(z)];
    const sols = solveAdd(w1, w2, w3, 2);
    if (sols.length !== 1) continue;
    const askSum = rng.chance(0.6), ans = askSum ? z : x;
    const longer = w3.length > Math.max(w1.length, w2.length);
    const lines = ['Еднаквите букви са еднакви цифри, различните букви са различни цифри. Никое число не започва с 0.',
      longer ? `${w3} има повече цифри от събираемите. Сборът на ${w1.length === w2.length ? `две ${w1.length === 2 ? 'двуцифрени' : 'трицифрени'} числа` : 'тези числа'} е по-малък от ${2 * 10 ** w1.length}, затова ${w3[0]} = 1.` : null,
      'Пробваме цифрите колона по колона, от единиците нагоре, и пазим буквите различни. Подхожда само едно:',
      ...letterLines(w1, w2, w3, x, y), `${w1} = ${x}, ${w2} = ${y}, ${w3} = ${z}.`, `Проверка: ${x} + ${y} = ${z} ✔`, `Отговор: ${ans}.`];
    return numberItem({ key: `rebus:letters:${w1}+${w2}=${w3}`, figure: columnRebus([w1, w2, w3], '+'), answer: ans,
      hint: 'Започни от най-лявата цифра на сбора: може ли да е по-голяма от 1? После гледай единиците.',
      question: `В събирането еднаквите букви са еднакви цифри, а различните букви са различни цифри. Кое число е ${askSum ? w3 : w1}?`,
      solution: lines.filter(Boolean), meta: { g4: 'rebus', kind, w1, w2, w3, ask: askSum ? w3 : w1 } });
  }
  return null;
}

// --- кубчета ---------------------------------------------------------------------------------------------
const cubeOf = (n) => `Куб с ръб ${n} см е боядисан отвън и после е нарязан на кубчета с ръб 1 см.`;

export function cubes(rng, level) {
  const kind = level === 'easy' ? rng.pick(['total', 'inner', 'corner', 'next']) : rng.pick(['two', 'one', 'some', 'box2', 'box0']);
  if (kind === 'box2' || kind === 'box0') {
    const a = between(rng, kind === 'box0' ? 3 : 2, 5), b = between(rng, a + 1, 7), c = between(rng, b, 9);
    const ans = kind === 'box2' ? 4 * (a - 2) + 4 * (b - 2) + 4 * (c - 2) : (a - 2) * (b - 2) * (c - 2);
    return numberItem({ key: `cubes:${kind}:${a}:${b}:${c}`, figure: cubeBox(a, b, c), answer: ans,
      hint: kind === 'box2' ? 'Две боядисани стени имат кубчетата по ръбовете, без тези във върховете.' : 'Махни по един слой отвсякъде. Какво остава?',
      question: `Кутия с размери ${a} см, ${b} см и ${c} см е сглобена от кубчета с ръб 1 см и е боядисана отвън. Колко от кубчетата имат ${kind === 'box2' ? 'точно две боядисани стени' : 'нито една боядисана стена'}?`,
      solution: kind === 'box2' ? ['Две боядисани стени имат кубчетата по ръбовете на кутията, без тези във върховете (те имат три).',
        `Кутията има по 4 ръба с дължина ${a}, ${b} и ${c} см. На всеки ръб без двата върха остават с 2 кубчета по-малко.`,
        `4 · ${a - 2} + 4 · ${b - 2} + 4 · ${c - 2} = ${4 * (a - 2)} + ${4 * (b - 2)} + ${4 * (c - 2)} = ${ans}.`, `Отговор: ${ans}.`]
        : ['Без боя са само кубчетата вътре. Махаме по един слой от всяка стена: всеки размер намалява с 2.',
          `Остава кутия ${a - 2} на ${b - 2} на ${c - 2}: ${a - 2} · ${b - 2} · ${c - 2} = ${ans}.`, `Отговор: ${ans}.`],
      meta: { g4: 'cubes', kind, a, b, c } });
  }
  const n = kind === 'total' || kind === 'next' ? between(rng, 2, 9) : between(rng, 3, 8), fig = n <= 7 ? cubeBox(n) : null;
  if (kind === 'total') {
    return numberItem({ key: `cubes:total:${n}`, figure: fig, answer: n ** 3, hint: 'Колко кубчета има в един ред? В един слой? Колко са слоевете?',
      question: `Куб с ръб ${n} см е нарязан на кубчета с ръб 1 см. Колко са кубчетата?`,
      solution: [`В един ред има ${n} кубчета. В един слой има ${n} реда: ${n} · ${n} = ${n * n}.`, `Слоевете са ${n}: ${n * n} · ${n} = ${n ** 3}.`, `Отговор: ${n ** 3}.`],
      meta: { g4: 'cubes', kind, n } });
  }
  if (kind === 'next') {
    const ans = (n + 1) ** 3 - n ** 3, kid = kids(rng, 1)[0].name;
    return numberItem({ key: `cubes:next:${n}`, answer: ans, hint: 'Колко кубчета има в по-големия куб? Колко има вече?',
      question: `${kid} направи куб от ${n ** 3} еднакви кубчета. Колко кубчета още са нужни, за да направи по-голям куб с ръб с едно кубче по-дълъг?`,
      solution: [`${n ** 3} = ${n} · ${n} · ${n}: ръбът на куба е ${n} кубчета.`, `По-големият куб има ръб ${n + 1}: ${n + 1} · ${n + 1} · ${n + 1} = ${(n + 1) ** 3} кубчета.`,
        `Още: ${(n + 1) ** 3} − ${n ** 3} = ${ans}.`, `Отговор: ${ans}.`], meta: { g4: 'cubes', kind, n } });
  }
  if (kind === 'corner') {
    return numberItem({ key: `cubes:corner:${n}`, figure: fig, answer: 8, hint: 'Кои кубчета се допират до три стени на големия куб?',
      question: `${cubeOf(n)} Колко от кубчетата имат три боядисани стени?`,
      solution: ['Три боядисани стени имат само кубчетата във върховете на големия куб.', 'Кубът има 8 върха, колкото и да е голям.', 'Отговор: 8.'],
      meta: { g4: 'cubes', kind, n } });
  }
  const k = n - 2, by = { inner: k ** 3, two: 12 * k, one: 6 * k * k, some: n ** 3 - k ** 3 };
  const ans = by[kind];
  const sol = {
    inner: [`Без боя са кубчетата вътре. Махаме по един слой от всяка стена: остава куб с ръб ${n} − 2 = ${k}.`, `${k} · ${k} · ${k} = ${ans}.`],
    two: ['Точно две боядисани стени имат кубчетата по ръбовете на големия куб, без тези във върховете (те имат три).',
      `На всеки ръб има ${n} кубчета; без двете във върховете остават ${k}.`, `Кубът има 12 ръба: 12 · ${k} = ${ans}.`],
    one: [`Точно една боядисана стена имат кубчетата в средата на всяка стена, без тези по ръбовете: квадрат ${k} на ${k}, това са ${k * k}.`,
      `Стените са 6: 6 · ${k * k} = ${ans}.`],
    some: [`Всички кубчета: ${n} · ${n} · ${n} = ${n ** 3}.`, `Без боя са тези вътре: куб с ръб ${k}, това са ${k ** 3}.`, `Поне една боядисана стена: ${n ** 3} − ${k ** 3} = ${ans}.`],
  }[kind];
  const what = { inner: 'нито една боядисана стена', two: 'точно две боядисани стени', one: 'точно една боядисана стена', some: 'поне една боядисана стена' }[kind];
  return numberItem({ key: `cubes:${kind}:${n}`, figure: fig, answer: ans, hint: 'Мисли къде са тези кубчета: във върховете, по ръбовете, по стените или вътре?',
    question: `${cubeOf(n)} Колко от кубчетата имат ${what}?`, solution: [...sol, `Отговор: ${ans}.`], meta: { g4: 'cubes', kind, n } });
}

// --- истина и лъжа --------------------------------------------------------------------------------------
const DEEDS = ['изяде последното парче торта', 'счупи вазата', 'разля боята', 'скри ключовете', 'изпусна котката навън'];

/** Who did it: statements about the one who did it; exactly one lies (or exactly one tells the truth). */
function whoDid(rng) {
  const k = rng.chance(0.7) ? 3 : 4, ch = kids(rng, k), oneLies = rng.chance(0.5), deed = rng.pick(DEEDS);
  for (let t = 0; t < 80; t++) {
    const st = ch.map((_, i) => {
      const j = rng.pick([...Array(k).keys()].filter((x) => x !== i)), type = rng.pick(['notMe', 'is', 'isNot']);
      return { type, j, true: (c) => (type === 'notMe' ? c !== i : type === 'is' ? c === j : c !== j) };
    });
    const fits = (c) => { const n = st.filter((s) => s.true(c)).length; return oneLies ? n === k - 1 : n === 1; };
    const ok = [...Array(k).keys()].filter(fits);
    if (ok.length !== 1) continue;
    const say = st.map((s, i) => `${ch[i].name}: „${s.type === 'notMe' ? 'Не бях аз.' : s.type === 'is' ? `Беше ${ch[s.j].name}.` : `Не беше ${ch[s.j].name}.`}“`);
    const lines = ['Проверяваме всяка възможност поотделно.'];
    for (let c = 0; c < k; c++) {
      const liars = ch.filter((_, i) => !st[i].true(c)).map((x) => x.name), truth = ch.filter((_, i) => st[i].true(c)).map((x) => x.name);
      const list = oneLies ? liars : truth, good = list.length === 1;
      const what = oneLies ? (list.length ? `лъж${list.length === 1 ? 'е' : 'ат'} ${listAnd(list)}` : 'никой не лъже')
        : (list.length ? `истината казва${list.length === 1 ? '' : 'т'} ${listAnd(list)}` : 'никой не казва истината');
      lines.push(`Ако е ${ch[c].name}: ${what}${good ? ' ✔' : ' — не става.'}`);
    }
    lines.push(`Отговор: ${ch[ok[0]].name}.`);
    return choiceItem(rng, { key: `truth:who:${ch.map((x) => x.name).join(',')}:${st.map((s) => s.type + s.j).join(',')}:${oneLies}`,
      question: `Едно от децата ${deed}. Мама попита кой е бил. ${say.join(' ')} ${oneLies ? 'Точно едно от децата излъга.' : 'Само едно от децата каза истината.'} Кой ${deed}?`,
      right: ch[ok[0]].name, wrongs: ch.filter((_, i) => i !== ok[0]).map((x) => x.name), keepOrder: true, order: ch.map((x) => x.name),
      hint: 'Предположи, че е първото дете. Колко от децата тогава лъжат? После опитай със следващото.', solution: lines,
      meta: { g4: 'truth', kind: 'who', k, oneLies, st: st.map((s, i) => ({ i, type: s.type, j: s.j })), ans: ok[0] } });
  }
  return null;
}

/** The truth value of a statement for a choice of who tells the truth (t[i] = true). */
export function knightTrue(s, t) {
  const liars = t.filter((x) => !x).length;
  return s.type === 'liar' ? !t[s.j] : s.type === 'truth' ? t[s.j] : s.type === 'count' ? liars === s.n : false;
}
const COUNT_SAY = ['Никой от нас не лъже.', 'Точно един от нас лъже.', 'Точно двама от нас лъжат.'];
const ALL_T = [[true, true, true], [true, true, false], [true, false, true], [true, false, false], [false, true, true], [false, true, false], [false, false, true], [false, false, false]];

function knights(rng) {
  const ch = kids(rng, 3);
  for (let t = 0; t < 100; t++) {
    const st = ch.map((_, i) => {
      const type = rng.pick(['liar', 'liar', 'truth', 'count']), j = rng.pick([0, 1, 2].filter((x) => x !== i));
      return type === 'count' ? { type, n: rng.int(3) } : { type, j };
    });
    const ok = ALL_T.filter((tt) => tt.every((v, i) => v === knightTrue(st[i], tt)));
    if (ok.length !== 1) continue;
    const T = ok[0], liars = T.filter((x) => !x).length;
    const say = st.map((s, i) => `${ch[i].name} каза: „${s.type === 'count' ? COUNT_SAY[s.n] : s.type === 'liar' ? `${ch[s.j].name} лъже.` : `${ch[s.j].name} казва истината.`}“`);
    const lines = ['Проверяваме всички възможности: кой казва истината и кой лъже.'];
    for (const tt of ALL_T) {
      const names = ch.filter((_, i) => tt[i]).map((x) => x.name);
      const head = names.length === 3 ? 'Ако всички казват истината' : names.length === 0 ? 'Ако всички лъжат' : `Ако истината казва${names.length > 1 ? 'т' : ''} само ${listAnd(names)}`;
      const bad = [0, 1, 2].find((i) => tt[i] !== knightTrue(st[i], tt));
      if (bad === undefined) { lines.push(`${head}: всичко съвпада ✔`); continue; }
      const him = ch[bad].girl ? 'нея' : 'него';
      lines.push(`${head}: ${ch[bad].name} ${tt[bad] ? `трябва да казва истината, а казаното от ${him} не е вярно` : `лъже, а казаното от ${him} е вярно`}. Не става.`);
    }
    const askWho = rng.chance(0.4), X = rng.int(3);
    const intro = `${listAnd(ch.map((x) => x.name))} играят игра: всяко от тях или винаги казва истината, или винаги лъже. ${say.join(' ')}`;
    const meta = { g4: 'truth', kind: 'knights', st, T };
    if (askWho) {
      lines.push(`Отговор: ${T[X] ? 'да' : 'не'}.`);
      return yesNo(rng, T[X], { key: `truth:kn:${ch.map((x) => x.name).join(',')}:${JSON.stringify(st)}:${X}`, question: `${intro} Казва ли ${ch[X].name} истината?`,
        hint: 'Предположи, че първото дете казва истината. Какво следва за другите? После предположи, че лъже.', solution: lines, meta: { ...meta, X } });
    }
    lines.push(`Лъжат ${liars}.`, `Отговор: ${liars}.`);
    return numberItem({ key: `truth:kn:${ch.map((x) => x.name).join(',')}:${JSON.stringify(st)}`, question: `${intro} Колко от децата лъжат?`, answer: liars,
      hint: 'Предположи, че първото дете казва истината. Какво следва за другите? После предположи, че лъже.', solution: lines, meta });
  }
  return null;
}

export function truth(rng, level) { return level === 'easy' ? whoDid(rng) : knights(rng); }

// --- претегляния -----------------------------------------------------------------------------------------
/** The fewest weighings on a pan balance to find the one lighter coin among n. */
export const weighings = (n) => { let k = 0, m = 1; while (m < n) { m *= 3; k++; } return k; };

export function weigh(rng, level) {
  const kind = level === 'easy' ? 'odd' : rng.pick(['odd', 'maxN', 'heaviest']);
  if (kind === 'odd') {
    const n = level === 'easy' ? between(rng, 3, 27) : between(rng, 28, 81), light = rng.chance(0.5), k = weighings(n);
    const word = light ? 'по-лека' : 'по-тежка';
    const chain = [];
    for (let m = n, i = 1; m > 1; i++) { const a = Math.ceil(m / 3); chain.push(`Претегляне ${i}: от ${m} монети слагаме по ${a} на всяко блюдо${m - 2 * a ? ` и ${m - 2 * a} отстрани` : ''}. Остават най-много ${a}.`); m = a; }
    return numberItem({ key: `weigh:odd:${n}:${light}`, answer: k, hint: 'Раздели монетите на три купчинки: две на везната и една отстрани. Какво научаваш от едно претегляне?',
      question: `Имаме ${n} еднакви на вид монети. Една от тях е фалшива и е ${word} от другите, а другите тежат еднакво. С най-малко колко претегляния на везна с две блюда, без теглилки, със сигурност ще намерим фалшивата монета?`,
      solution: ['Делим монетите на три купчинки: две еднакви на блюдата и една отстрани.',
        `Ако везната е в равновесие, фалшивата е отстрани. Ако не е, фалшивата е в ${light ? 'по-леката' : 'по-тежката'} купчинка.`,
        ...chain,
        `По-малко не стига: с ${k - 1} ${k - 1 === 1 ? 'претегляне' : 'претегляния'} има най-много ${3 ** (k - 1)} различни изхода (всеки път: наляво, надясно или равновесие), а монетите са ${n}.`,
        `Отговор: ${k}.`], meta: { g4: 'weigh', kind, n } });
  }
  if (kind === 'maxN') {
    const k = between(rng, 2, 4), ans = 3 ** k;
    return numberItem({ key: `weigh:maxN:${k}`, answer: ans, hint: 'Колко различни изхода има едно претегляне?',
      question: `Една от няколко еднакви на вид монети е по-лека от другите. Най-много колко монети може да има, за да намерим по-леката със сигурност с ${k} претегляния на везна с две блюда, без теглилки?`,
      solution: ['Всяко претегляне има 3 изхода: по-лекото е лявото блюдо, дясното блюдо или монетата е отстрани.',
        `С ${k} претегляния: ${Array(k).fill(3).join(' · ')} = ${ans} различни изхода. Всяка монета трябва да има свой изход, затова монетите са най-много ${ans}.`,
        `И ${ans} стигат: делим ги на три равни купчинки и повтаряме.`, `Отговор: ${ans}.`], meta: { g4: 'weigh', kind, k } });
  }
  const n = between(rng, 4, 20), ans = n - 1;
  return numberItem({ key: `weigh:heaviest:${n}`, answer: ans, hint: 'Колко тикви трябва да „загубят“, за да сме сигурни коя е най-тежката?',
    question: `Имаме ${n} тикви, всичките с различно тегло, и везна с две блюда, без теглилки. На всяко блюдо слагаме по една тиква. С най-малко колко претегляния със сигурност ще намерим най-тежката тиква?`,
    solution: ['Всяка тиква освен най-тежката трябва поне веднъж да е по-леката на везната, иначе не знаем, че не е най-тежката.',
      `При едно претегляне „губи“ точно една тиква. Значи трябват поне ${n} − 1 = ${ans} претегляния.`,
      `И толкова стигат: сравняваме две, по-тежката сравняваме със следващата и т.н. Всеки път една тиква отпада: след ${ans} претегляния остава най-тежката.`,
      `Отговор: ${ans}.`], meta: { g4: 'weigh', kind, n } });
}

// --- принцип на чекмеджетата -----------------------------------------------------------------------------
const BOXES = [
  { id: 'month', n: 12, ppl: 'деца', next: 'Следващото дете', where: 'В една група', same: 'са родени в един и същи месец', each: (k) => `за всеки от 12-те месеца има по ${k} ${k === 1 ? 'дете' : 'деца'}` },
  { id: 'week', n: 7, ppl: 'деца', next: 'Следващото дете', where: 'В една група', same: 'са родени в един и същи ден от седмицата', each: (k) => `за всеки от 7-те дни от седмицата има по ${k} ${k === 1 ? 'дете' : 'деца'}` },
  { id: 'marks', n: 5, ppl: 'ученици', next: 'Следващият ученик', where: 'В един клас', same: 'имат еднаква оценка на едно контролно (оценките са от 2 до 6)', each: (k) => `за всяка от 5-те оценки има по ${k} ${k === 1 ? 'ученик' : 'ученици'}` },
];
const HINT_BOXES = 'Представи си най-лошия случай: всички са разпределени възможно най-равно.';

export function boxes(rng, level) {
  const kind = level === 'easy' ? rng.pick(['least', 'socks', 'yesno']) : rng.pick(['least', 'most', 'yesno', 'socks']);
  const kMax = level === 'easy' ? 2 : rng.pick([3, 4, 5]);
  if (kind === 'socks') {
    const n = between(rng, 2, 6), k = level === 'easy' ? 2 : between(rng, 3, 5), ans = (k - 1) * n + 1;
    return numberItem({ key: `boxes:socks:${n}:${k}`, answer: ans, hint: HINT_BOXES,
      question: `В едно чекмедже има много чорапи в ${n} цвята. На тъмно вадим чорапи един по един. Колко чорапа най-малко трябва да извадим, за да е сигурно, че ${k} от тях са с еднакъв цвят?`,
      solution: [`Най-лошият случай: от всеки от ${n}-те цвята имаме по ${k - 1}, това са ${k - 1} · ${n} = ${(k - 1) * n} чорапа, и още няма ${k} еднакви.`,
        `Следващият чорап е от цвят, от който вече имаме ${k - 1}: ${(k - 1) * n} + 1 = ${ans}.`, `Отговор: ${ans}.`], meta: { g4: 'boxes', kind, n, k } });
  }
  const B = rng.pick(BOXES), n = B.n;
  if (kind === 'least') {
    const k = kMax, ans = (k - 1) * n + 1;
    return numberItem({ key: `boxes:least:${B.id}:${k}`, answer: ans, hint: HINT_BOXES,
      question: `Колко най-малко ${B.ppl} трябва да има ${B.where.toLowerCase()}, за да е сигурно, че поне ${k} от тях ${B.same}?`,
      solution: [`Най-лошият случай: ${B.each(k - 1)}. Това са ${k - 1} · ${n} = ${(k - 1) * n}, и още няма ${k} заедно.`,
        `${B.next} е там, където вече има ${k - 1}: ${(k - 1) * n} + 1 = ${ans}.`, `Отговор: ${ans}.`], meta: { g4: 'boxes', kind, n, k } });
  }
  if (kind === 'most') {
    const N = between(rng, n + 1, 10 * n), q = Math.floor(N / n), r = N % n, ans = Math.ceil(N / n);
    return numberItem({ key: `boxes:most:${B.id}:${N}`, answer: ans, hint: 'Ако ги разпределиш възможно най-равно, колко ще има на най-пълното място?',
      question: `${B.where} има ${N} ${B.ppl}. Кое е най-голямото число, за което е сигурно, че поне толкова от тях ${B.same}?`,
      solution: [`${N} = ${q} · ${n}${r ? ` + ${r}` : ''}.`,
        r ? `Ако навсякъде имаше най-много ${q}, щяха да са най-много ${q} · ${n} = ${q * n}, а те са ${N}. Значи някъде има поне ${q + 1}.` : `Ако навсякъде имаше по-малко от ${q}, щяха да са по-малко от ${N}. Значи някъде има поне ${q}.`,
        r ? `Повече не е сигурно: може на ${r} места да има по ${q + 1}, а на другите по ${q}.` : `Повече не е сигурно: може навсякъде да има точно по ${q}.`, `Отговор: ${ans}.`],
      meta: { g4: 'boxes', kind, n, N } });
  }
  const k = level === 'easy' ? rng.pick([2, 3]) : between(rng, 3, 6), lim = (k - 1) * n, yes = rng.chance(0.5);
  const N = yes ? between(rng, lim + 1, lim + n) : between(rng, Math.max(k, lim - n + 1), lim);
  return yesNo(rng, yes, { key: `boxes:yesno:${B.id}:${k}:${N}`, hint: HINT_BOXES,
    question: `${B.where} има ${N} ${B.ppl}. Сигурно ли е, че поне ${k} от тях ${B.same}?`,
    solution: [`Най-много без ${k} заедно: ${B.each(k - 1)}, това са ${k - 1} · ${n} = ${lim}.`,
      yes ? `${N} е повече от ${lim}, затова поне ${k} със сигурност са заедно.` : `${N} не е повече от ${lim}: може навсякъде да има най-много по ${k - 1}. Не е сигурно.`,
      `Отговор: ${yes ? 'да' : 'не'}.`], meta: { g4: 'boxes', kind, n, k, N } });
}
