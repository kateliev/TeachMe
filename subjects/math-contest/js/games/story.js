/*! TeachMe — Състезателна математика · обратен ход, отсечки, предположение, възраст и календар · PolyForm Noncommercial 1.0.0 */
// Each maker returns {item, guided?} data for a level ('easy' | 'hard'); js/games/index.js turns them into games.
// `meta` holds the numbers behind a problem, so that the tests can check the answer another way.
import { numberItem, choiceItem, stepsItem, kids, cap, between } from './util.js';
import { bars } from '../figures.js';

// --- обратен ход ------------------------------------------------------------------------------------
const FIRST = { '+': (a) => `добавих към него ${a}`, '-': (a) => `извадих от него ${a}`, '*': (a) => `умножих го по ${a}`, '/': (a) => `разделих го на ${a}` };
const NEXT = { '+': (a) => `добавих ${a}`, '-': (a) => `извадих ${a}`, '*': (a) => `умножих по ${a}`, '/': (a) => `разделих на ${a}` };
const SIGN = { '+': '+', '-': '−', '*': '·', '/': ':' };
const INV = { '+': '−', '-': '+', '*': ':', '/': '·' };
export const apply = (v, [op, a]) => (op === '+' ? v + a : op === '-' ? v - a : op === '*' ? v * a : v / a);
const undo = (v, [op, a]) => (op === '+' ? v - a : op === '-' ? v + a : op === '*' ? v / a : v * a);

/** A chain of n operations from x, every value a whole number from 1 to max, with at least one · or :. */
function chain(rng, n, max, xMax) {
  for (let t = 0; t < 300; t++) {
    const x = between(rng, 2, xMax);
    let v = x;
    const ops = [];
    for (let i = 0; i < n; i++) {
      const prev = ops[ops.length - 1]?.[0];
      const op = rng.pick(['+', '-', '*', '/'].filter((k) => k !== prev && !(prev && '*/'.includes(prev) && '*/'.includes(k))));
      let a = null;
      if (op === '+') a = between(rng, 2, max > 200 ? 60 : 20);
      else if (op === '-' && v > 3) a = between(rng, 1, Math.min(v - 1, max > 200 ? 60 : 20));
      else if (op === '*') { a = between(rng, 2, 9); if (v * a > max) a = null; }
      else if (op === '/') { const ds = [2, 3, 4, 5, 6, 7, 8, 9].filter((d) => v % d === 0 && v > d); a = ds.length ? rng.pick(ds) : null; }
      if (a == null) break;
      ops.push([op, a]);
      v = apply(v, [op, a]);
    }
    if (ops.length === n && v >= 1 && v <= max && ops.some((o) => '*/'.includes(o[0]))) return { x, ops, r: v };
  }
  return null;
}

const checkLine = (x, ops) => {
  let v = x;
  return `Проверка: ${ops.map((o) => { const w = apply(v, o); const s = `${v} ${SIGN[o[0]]} ${o[1]} = ${w}`; v = w; return s; }).join(', ')} ✔`;
};

function backSolution(x, ops, r, words) {
  const lines = [`Тръгваме от края: ${r}.`];
  let v = r;
  for (let i = ops.length - 1; i >= 0; i--) {
    const p = undo(v, ops[i]);
    lines.push(`Преди „${words[i]}“: ${v} ${INV[ops[i][0]]} ${ops[i][1]} = ${p}.`);
    v = p;
  }
  lines.push(checkLine(x, ops), `Отговор: ${x}.`);
  return lines;
}

const HINT_BACK = 'Тръгни от края. Какво е било числото преди последното действие? Направи обратното действие.';

function backNumber(rng, level) {
  const c = chain(rng, level === 'easy' ? 2 : 3, level === 'easy' ? 100 : 500, level === 'easy' ? 25 : 40);
  if (!c) return null;
  const { x, ops, r } = c;
  const parts = ops.map((o, i) => (i ? NEXT : FIRST)[o[0]](o[1]));
  const joined = parts.length === 2 ? `${cap(parts[0])}, после ${parts[1]}` : `${cap(parts[0])}, после ${parts[1]}, накрая ${parts[2]}`;
  const question = `Намислих число. ${joined} и получих ${r}. Кое число намислих?`;
  const words = ops.map((o) => NEXT[o[0]](o[1]));
  return { x, ops, r, question, words, key: `back:${x}:${ops.flat().join(',')}` };
}

const STORY = {
  '+': [(a) => `получи ${a} евро от баба си`, (a) => `намери ${a} евро`, (a) => `получи ${a} евро за рождения си ден`],
  '-': [(a) => `купи книжка за ${a} евро`, (a) => `даде ${a} евро на брат си`, (a) => `плати ${a} евро за кино`],
};

/** A money story with +, − and "похарчи половината" (: 2). */
function backStory(rng) {
  for (let t = 0; t < 200; t++) {
    const x = 2 * between(rng, 5, 60);
    const kinds = rng.pick([['/', '-', '+'], ['-', '/', '+'], ['+', '/', '-'], ['/', '+', '-'], ['-', '/', '-'], ['+', '/', '/']]);
    let v = x;
    const ops = [];
    let ok = true;
    for (const k of kinds) {
      let o;
      if (k === '/') { if (v % 2) { ok = false; break; } o = ['/', 2]; }
      else if (k === '+') o = ['+', between(rng, 2, 30)];
      else { if (v < 4) { ok = false; break; } o = ['-', between(rng, 1, Math.min(v - 2, 30))]; }
      ops.push(o);
      v = apply(v, o);
    }
    if (!ok || v < 1) continue;
    const kid = kids(rng, 1)[0];
    const words = ops.map((o) => (o[0] === '/' ? 'похарчи половината от парите си' : rng.pick(STORY[o[0]])(o[1])));
    const question = `${kid.name} имаше някакви пари. ${cap(words[0])}, после ${words[1]}, накрая ${words[2]} и остана с ${v} евро. Колко евро имаше ${kid.name} в началото?`;
    const lines = [`Тръгваме от края: ${v} евро.`];
    let w = v;
    for (let i = ops.length - 1; i >= 0; i--) {
      const p = undo(w, ops[i]);
      lines.push(ops[i][0] === '/' ? `Преди „похарчи половината“ парите са били два пъти повече: ${w} · 2 = ${p}.`
        : `Преди „${words[i]}“: ${w} ${INV[ops[i][0]]} ${ops[i][1]} = ${p}.`);
      w = p;
    }
    lines.push(checkLine(x, ops), `Отговор: ${x} евро.`);
    return numberItem({ key: `backs:${x}:${ops.flat().join(',')}`, question, answer: x, unit: 'евро', hint: HINT_BACK, solution: lines, meta: { x, ops, r: v } });
  }
  return null;
}

export function back(rng, level) {
  if (level === 'hard' && rng.chance(0.5)) return backStory(rng);
  const b = backNumber(rng, level);
  if (!b) return null;
  return numberItem({ key: b.key, question: b.question, answer: b.x, hint: HINT_BACK, solution: backSolution(b.x, b.ops, b.r, b.words), meta: { x: b.x, ops: b.ops, r: b.r } });
}

export function backGuided(rng) {
  const b = backNumber(rng, 'easy');
  if (!b) return null;
  let v = b.r;
  const steps = [];
  for (let i = b.ops.length - 1; i >= 0; i--) {
    v = undo(v, b.ops[i]);
    steps.push({ q: i ? `Какво е било числото преди „${b.words[i]}“?` : `Преди „${b.words[i]}“ е намисленото число. Кое е то?`, a: v, hint: `Направи обратното на „${b.words[i]}“.` });
  }
  return stepsItem({ key: `gback:${b.key}`, question: b.question, steps, solution: backSolution(b.x, b.ops, b.r, b.words), meta: { x: b.x, ops: b.ops, r: b.r } });
}

// --- отсечки ---------------------------------------------------------------------------------------
const THINGS = ['топчета', 'картички', 'марки', 'стикерчета', 'бонбончета', 'моливчета', 'книжки', 'ябълки'];
const HINT_BARS = 'Начертай отсечка за всяко дете. Махни разликата, за да станат отсечките равни.';

function sumDiff(rng) {
  const [A, B] = kids(rng, 2);
  const s = between(rng, 6, 60), D = between(rng, 2, 25), th = rng.pick(THINGS);
  return { A: A.name, B: B.name, s, D, S: 2 * s + D, th };
}
const sumDiffLines = ({ A, B, s, D, S }, askBig) => [
  `Отсечката на ${A} е по-дълга от отсечката на ${B} с ${D}.`,
  `Махаме разликата: ${S} − ${D} = ${2 * s}. Сега двете отсечки са равни.`,
  `Една отсечка: ${2 * s} : 2 = ${s}. Толкова има ${B}.`,
  `${A} има ${s} + ${D} = ${s + D}.`,
  `Проверка: ${s} + ${s + D} = ${S} ✔`,
  `Отговор: ${askBig ? s + D : s}.`,
];
const sumDiffFigure = ({ A, B, s, D, S }) => bars([
  { label: A, parts: [{ len: s, label: '?' }, { len: D, label: D, shade: true }] },
  { label: B, parts: [{ len: s, label: '?' }] }], { total: S });

export function barsMake(rng, level) {
  if (level === 'easy') {
    const p = sumDiff(rng), askBig = rng.chance(0.5);
    return numberItem({ key: `bars:sd:${p.s}:${p.D}:${askBig}`, figure: sumDiffFigure(p), hint: HINT_BARS,
      question: `${p.A} и ${p.B} имат общо ${p.S} ${p.th}. ${p.A} има с ${p.D} ${p.th} повече от ${p.B}. Колко ${p.th} има ${askBig ? p.A : p.B}?`,
      answer: askBig ? p.s + p.D : p.s, solution: sumDiffLines(p, askBig), meta: { kind: 'sd', ...p, askBig } });
  }
  const kind = rng.pick(['times', 'timesDiff', 'three']);
  const th = rng.pick(THINGS);
  if (kind === 'three') {
    const [A, B, C] = kids(rng, 3).map((k) => k.name);
    const p = between(rng, 5, 50), d1 = between(rng, 2, 20);
    let d2 = between(rng, 2, 20);
    if (d2 === d1) d2 = d1 + 3;
    const T = 3 * p + d1 + d2, ask = rng.pick([A, B, C]);
    const ans = ask === A ? p + d1 : ask === C ? p + d2 : p;
    return numberItem({ key: `bars:3:${p}:${d1}:${d2}:${ask}`, hint: 'Махни излишъка, за да станат трите отсечки равни.',
      figure: bars([{ label: A, parts: [{ len: p, label: '?' }, { len: d1, label: d1, shade: true }] }, { label: B, parts: [{ len: p, label: '?' }] },
        { label: C, parts: [{ len: p, label: '?' }, { len: d2, label: d2, shade: true }] }], { total: T }),
      question: `${A}, ${B} и ${C} имат общо ${T} ${th}. ${A} има с ${d1} повече от ${B}, а ${C} има с ${d2} повече от ${B}. Колко ${th} има ${ask}?`,
      answer: ans, meta: { kind, p, d1, d2, T, ans },
      solution: [`Махаме излишъка на ${A} и на ${C}: ${T} − ${d1} − ${d2} = ${3 * p}. Сега трите отсечки са равни.`,
        `Една отсечка: ${3 * p} : 3 = ${p}. Толкова има ${B}.`, `${A} има ${p} + ${d1} = ${p + d1}, а ${C} има ${p} + ${d2} = ${p + d2}.`,
        `Проверка: ${p + d1} + ${p} + ${p + d2} = ${T} ✔`, `Отговор: ${ans}.`] });
  }
  const [A, B] = kids(rng, 2).map((k) => k.name);
  const k = between(rng, 2, 5), p = between(rng, 3, kind === 'times' ? 50 : 40), askBig = rng.chance(0.5);
  const ans = askBig ? k * p : p;
  const fig = bars([{ label: A, parts: Array.from({ length: k }, () => ({ len: p, label: '?' })) }, { label: B, parts: [{ len: p, label: '?' }] }],
    { total: kind === 'times' ? (k + 1) * p : null });
  if (kind === 'times') {
    const T = (k + 1) * p;
    return numberItem({ key: `bars:t:${k}:${p}:${askBig}`, figure: fig, hint: `Отсечката на ${B} е 1 част. Колко такива части има общо?`,
      question: `${A} и ${B} имат общо ${T} ${th}. ${A} има ${k} пъти повече ${th} от ${B}. Колко ${th} има ${askBig ? A : B}?`,
      answer: ans, meta: { kind, k, p, T, ans },
      solution: [`Отсечката на ${B} е 1 част, а отсечката на ${A} е ${k} такива части.`, `Всичко са ${k} + 1 = ${k + 1} части и те са ${T}.`,
        `Една част: ${T} : ${k + 1} = ${p}. Толкова има ${B}.`, `${A} има ${p} · ${k} = ${k * p}.`, `Проверка: ${k * p} + ${p} = ${T} ✔`, `Отговор: ${ans}.`] });
  }
  const D = (k - 1) * p;
  return numberItem({ key: `bars:td:${k}:${p}:${askBig}`, figure: fig, hint: `Отсечката на ${B} е 1 част. С колко части е по-дълга отсечката на ${A}?`,
    question: `${A} има ${k} пъти повече ${th} от ${B} и с ${D} повече. Колко ${th} има ${askBig ? A : B}?`,
    answer: ans, meta: { kind, k, p, D, ans },
    solution: [`Отсечката на ${B} е 1 част, а отсечката на ${A} е ${k} такива части.`, `Разликата е ${k} − 1 = ${k - 1} ${k - 1 === 1 ? 'част' : 'части'} и тя е ${D}.`,
      k - 1 === 1 ? `Тази 1 част е ${D}. Толкова има ${B}.` : `Една част: ${D} : ${k - 1} = ${p}. Толкова има ${B}.`, `${A} има ${p} · ${k} = ${k * p}.`, `Проверка: ${k * p} − ${p} = ${D} ✔`, `Отговор: ${ans}.`] });
}

export function barsGuided(rng) {
  const p = sumDiff(rng);
  return stepsItem({ key: `gbars:${p.s}:${p.D}`, figure: sumDiffFigure(p),
    question: `${p.A} и ${p.B} имат общо ${p.S} ${p.th}. ${p.A} има с ${p.D} ${p.th} повече от ${p.B}. Колко има всяко дете?`,
    steps: [
      { q: `Махни разликата ${p.D}. Колко остават?`, a: 2 * p.s, hint: `Извади разликата от общото: ${p.S} − ${p.D}.` },
      { q: `Сега двете отсечки са равни. Колко има ${p.B}?`, a: p.s, hint: 'Раздели на две равни части.' },
      { q: `Колко има ${p.A}?`, a: p.s + p.D, hint: `${p.A} има с ${p.D} повече от ${p.B}.` }],
    solution: sumDiffLines(p, true), meta: { kind: 'sd', ...p, askBig: true } });
}

// --- предположение -----------------------------------------------------------------------------------
const PAIRS = [
  { id: 'hens', a: 2, b: 4, unit: 'крака', lowPl: 'кокошки', lowDef: 'кокошките', highDef: 'зайците', swap: 'една кокошка със заек',
    say: (N, L) => `В двора има кокошки и зайци. Те имат общо ${N} глави и ${L} крака.`, real: 'Краката всъщност са',
    ifAll: 'Ако всички бяха кокошки, колко крака щяха да имат?' },
  { id: 'ducks', a: 2, b: 4, unit: 'крака', lowPl: 'патици', lowDef: 'патиците', highDef: 'кучетата', swap: 'една патица с куче',
    say: (N, L) => `Във фермата има патици и кучета. Те имат общо ${N} глави и ${L} крака.`, real: 'Краката всъщност са',
    ifAll: 'Ако всички бяха патици, колко крака щяха да имат?' },
  { id: 'bikes', a: 2, b: 3, unit: 'колела', lowPl: 'велосипеди', lowDef: 'велосипедите', highDef: 'триколките', swap: 'един велосипед с триколка',
    say: (N, L) => `В двора има велосипеди и триколки, общо ${N} на брой. Те имат общо ${L} колела.`, real: 'Колелата всъщност са',
    ifAll: 'Ако всички бяха велосипеди, колко колела щяха да имат?' },
  { id: 'cars', a: 2, b: 4, unit: 'колела', lowPl: 'мотоциклети', lowDef: 'мотоциклетите', highDef: 'колите', swap: 'един мотоциклет с кола', hard: true,
    say: (N, L) => `На паркинга има коли и мотоциклети, общо ${N} на брой. Те имат общо ${L} колела.`, real: 'Колелата всъщност са',
    ifAll: 'Ако всички бяха мотоциклети, колко колела щяха да имат?' },
  { id: 'coins', a: 1, b: 2, unit: 'евро', lowPl: 'монети по 1 евро', lowDef: 'монетите по 1 евро', highDef: 'монетите по 2 евро', swap: 'монета от 1 евро с монета от 2 евро', hard: true,
    say: (N, L) => `В касичката има ${N} монети по 1 евро и по 2 евро. Всичките са ${L} евро.`, real: 'Сумата всъщност е',
    ifAll: 'Ако всички монети бяха по 1 евро, колко евро щяха да са?' },
  { id: 'coins25', a: 2, b: 5, unit: 'евро', lowPl: 'монети', lowDef: 'монетите', highDef: 'банкнотите', swap: 'една монета с банкнота', hard: true,
    say: (N, L) => `В портмонето има общо ${N} монети и банкноти: монетите са по 2 евро, банкнотите са по 5 евро. Всичките са ${L} евро.`,
    real: 'Сумата всъщност е', ifAll: 'Ако всичките бяха монети, колко евро щяха да са?' },
];
const HINT_ASSUME = 'Да предположим, че всички са от по-малкия вид. Колко не достигат? Колко добавя всяка смяна?';

function assumeData(rng, level) {
  const pairs = PAIRS.filter((p) => (level === 'easy' ? !p.hard : true));
  const P = rng.pick(pairs);
  const N = level === 'easy' ? between(rng, 5, 12) : between(rng, 12, 30);
  const x = between(rng, 1, N - 1);   // the higher kind
  const L = P.a * (N - x) + P.b * x;
  return { P, N, x, L };
}
function assumeLines({ P, N, x, L }, askHigh) {
  const Na = N * P.a, diff = L - Na, d = P.b - P.a;
  return [
    `Да предположим, че всички ${N} са ${P.lowPl}. Тогава ще имаме ${N} · ${P.a} = ${Na} ${P.unit}.`,
    `${P.real} ${L}: с ${L} − ${Na} = ${diff} повече.`,
    `Когато сменим ${P.swap}, добавяме ${P.b} − ${P.a} = ${d} ${P.unit}.`,
    d === 1 ? `Значи ${P.highDef} са ${diff}.` : `Значи ${P.highDef} са ${diff} : ${d} = ${x}.`,
    `${cap(P.lowDef)} са ${N} − ${x} = ${N - x}.`,
    `Проверка: ${N - x} · ${P.a} + ${x} · ${P.b} = ${L} ✔`,
    `Отговор: ${askHigh ? x : N - x}.`,
  ];
}

export function assume(rng, level) {
  const d = assumeData(rng, level), askHigh = rng.chance(0.65);
  return numberItem({ key: `assume:${d.P.id}:${d.N}:${d.x}:${askHigh}`, hint: HINT_ASSUME,
    question: `${d.P.say(d.N, d.L)} Колко са ${askHigh ? d.P.highDef : d.P.lowDef}?`,
    answer: askHigh ? d.x : d.N - d.x, solution: assumeLines(d, askHigh), meta: { a: d.P.a, b: d.P.b, N: d.N, L: d.L, askHigh } });
}

export function assumeGuided(rng) {
  const d = assumeData(rng, 'easy');
  const Na = d.N * d.P.a, diff = d.L - Na;
  return stepsItem({ key: `gassume:${d.P.id}:${d.N}:${d.x}`, question: `${d.P.say(d.N, d.L)} Колко са ${d.P.highDef}?`,
    steps: [{ q: d.P.ifAll, a: Na, hint: `${d.N} · ${d.P.a}` },
      { q: `В задачата са ${d.L}. С колко повече?`, a: diff, hint: `${d.L} − ${Na}` },
      { q: `Колко са ${d.P.highDef}?`, a: d.x, hint: `Всяка смяна добавя ${d.P.b - d.P.a}.` }],
    solution: assumeLines(d, true), meta: { a: d.P.a, b: d.P.b, N: d.N, L: d.L, askHigh: true } });
}

// --- възраст и календар ---------------------------------------------------------------------------
export const DAYS = ['понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота', 'неделя'];
const MONTHS = [['януари', 31], ['март', 31], ['април', 30], ['май', 31], ['юни', 30], ['юли', 31], ['август', 31], ['септември', 30], ['октомври', 31], ['ноември', 30]];
const dayChoice = (rng, o) => choiceItem(rng, { ...o, right: DAYS[o.ans], wrongs: DAYS.filter((_, i) => i !== o.ans), keepOrder: true, order: DAYS });
const weekLines = (n, w0, ans) => {
  const q = Math.floor(n / 7), r = n % 7;
  return [
    `Седмицата има 7 дни: след 7, 14, 21, … дни денят е пак ${DAYS[w0]}.`,
    r ? `${n} = ${q} · 7 + ${r}. След ${q} ${q === 1 ? 'седмица' : 'седмици'} е ${DAYS[w0]}, после още ${r} ${r === 1 ? 'ден' : 'дни'} напред: ${DAYS[ans]}.`
      : `${n} = ${q} · 7: цели седмици, затова денят е пак ${DAYS[w0]}.`,
    `Отговор: ${DAYS[ans]}.`,
  ];
};
const HINT_WEEK = 'Седмицата се повтаря през 7 дни. Колко цели седмици има и колко дни остават?';

export function time(rng, level) {
  const kind = level === 'easy' ? rng.pick(['sum', 'diff', 'week']) : rng.pick(['times', 'after', 'months']);
  if (kind === 'sum') {
    const [A, B] = kids(rng, 2), S = between(rng, 8, 30), k = between(rng, 2, 10);
    return numberItem({ key: `age:sum:${S}:${k}`, hint: 'Колко години ще добави всеки от двамата?',
      question: `Сега ${A.name} и ${B.name} са общо на ${S} години. На колко години ще са общо след ${k} години?`,
      answer: S + 2 * k, meta: { kind, S, k },
      solution: [`След ${k} години всеки от двамата ще е с ${k} години по-голям.`, `Общо: ${S} + ${k} + ${k} = ${S + 2 * k}.`,
        `Внимавай: не е ${S} + ${k}, защото остаряват и двамата.`, `Отговор: ${S + 2 * k}.`] });
  }
  if (kind === 'diff') {
    const [A, B] = kids(rng, 2), d = between(rng, 2, 9), k = between(rng, 3, 20), a = A.girl ? 'а' : '';
    return numberItem({ key: `age:diff:${d}:${k}`, hint: 'И двамата остаряват еднакво бързо.',
      question: `${A.name} е с ${d} години по-голям${a} от ${B.name}. С колко години ще е по-голям${a} ${A.name} след ${k} години?`,
      answer: d, meta: { kind, d },
      solution: [`След ${k} години и двамата ще са с по ${k} години по-големи.`, `Разликата между тях не се променя: ${d} години.`, `Отговор: ${d}.`] });
  }
  if (kind === 'week') {
    const [m] = rng.pick(MONTHS), d1 = between(rng, 1, 9), n = between(rng, 7, 20), w0 = rng.int(7), ans = (w0 + n) % 7;
    return dayChoice(rng, { key: `week:${d1}:${n}:${w0}`, ans, hint: HINT_WEEK,
      question: `${d1} ${m} е ${DAYS[w0]}. Кой ден от седмицата е ${d1 + n} ${m}?`,
      solution: [`От ${d1} до ${d1 + n} ${m} има ${d1 + n} − ${d1} = ${n} дни.`, ...weekLines(n, w0, ans)], meta: { kind, n, w0 } });
  }
  if (kind === 'after') {
    const n = between(rng, 15, 200), w0 = rng.int(7), ans = (w0 + n) % 7;
    return dayChoice(rng, { key: `week:after:${n}:${w0}`, ans, hint: HINT_WEEK,
      question: `Днес е ${DAYS[w0]}. Кой ден от седмицата ще бъде след ${n} дни?`, solution: weekLines(n, w0, ans), meta: { kind, n, w0 } });
  }
  if (kind === 'months') {
    const i = between(rng, 1, MONTHS.length - 2);   // from март: the month after it is the next in the list
    const [m1, len] = MONTHS[i], next = MONTHS[i + 1][0];
    const d1 = between(rng, 15, len), d2 = between(rng, 1, 15), w0 = rng.int(7);
    const n = len - d1 + d2, ans = (w0 + n) % 7;
    return dayChoice(rng, { key: `week:m:${m1}:${d1}:${d2}:${w0}`, ans, hint: `${cap(m1)} има ${len} дни. Колко дни има от ${d1} ${m1} до ${d2} ${next}?`,
      question: `${d1} ${m1} е ${DAYS[w0]}. Кой ден от седмицата е ${d2} ${next}? (${cap(m1)} има ${len} дни.)`,
      solution: [`До края на ${m1} има ${len} − ${d1} = ${len - d1} дни, после още ${d2}: общо ${n} дни.`, ...weekLines(n, w0, ans)], meta: { kind, n, w0 } });
  }
  // times: a parent k times as old as the child
  for (let t = 0; t < 100; t++) {
    const [A] = kids(rng, 1), c = between(rng, 3, 12), P = between(rng, 26, 45), k = between(rng, 2, 4);
    const D = P - c;
    if (D % (k - 1)) continue;
    const later = D / (k - 1), x = later - c;
    if (x < 1 || x > 25) continue;
    const pron = A.girl ? 'ѝ' : 'му', him = A.girl ? 'нея' : 'него';
    return numberItem({ key: `age:times:${c}:${P}:${k}`, hint: 'Разликата между годините им никога не се променя. Начертай отсечки.',
      question: `${A.name} е на ${c} години, а майка ${pron} е на ${P}. След колко години майка ${pron} ще бъде ${k} пъти по-голяма от ${him}?`,
      answer: x, meta: { kind, c, P, k, x },
      solution: [`Разликата между годините им винаги е ${P} − ${c} = ${D}.`,
        `Когато майката е ${k} пъти по-голяма, детето е 1 част, майката е ${k} части, а разликата е ${k} − 1 = ${k - 1} ${k - 1 === 1 ? 'част' : 'части'}.`,
        k - 1 === 1 ? `Една част е ${D}: толкова години ще е ${A.name}.` : `Една част: ${D} : ${k - 1} = ${later}. Толкова години ще е ${A.name}.`,
        `${later} − ${c} = ${x} години.`, `Проверка: след ${x} години ${A.name} е на ${later}, майката е на ${P + x} = ${later} · ${k} ✔`, `Отговор: след ${x} години.`] });
  }
  return null;
}
