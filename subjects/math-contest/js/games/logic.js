/*! TeachMe — Състезателна математика · таблица за логически задачи, най-лошият случай, четност · PolyForm Noncommercial 1.0.0 */
import { numberItem, choiceItem, kids, cap, between, listAnd, tri } from './util.js';
import { logicTable } from '../figures.js';

// --- таблица -----------------------------------------------------------------------------------------
const CATS = [
  { things: ['котка', 'куче', 'папагал', 'костенурка'], def: ['котката', 'кучето', 'папагала', 'костенурката'],
    yes: (n, t) => `${n} има ${t}.`, no: (n, t) => `${n} няма ${t}.`, no2: (n, a, b) => `${n} няма нито ${a}, нито ${b}.`,
    q: (d) => `Кой има ${d}?`, is: (n, d) => `${n} има ${d}`,
    intro: (names, list) => `${names} имат различни домашни любимци: ${list}. Всяко дете има точно един.` },
  { things: ['плуване', 'футбол', 'тенис', 'шах'], def: ['плуване', 'футбол', 'тенис', 'шах'],
    yes: (n, t) => `${n} тренира ${t}.`, no: (n, t) => `${n} не тренира ${t}.`, no2: (n, a, b) => `${n} не тренира нито ${a}, нито ${b}.`,
    q: (d) => `Кой тренира ${d}?`, is: (n, d) => `${n} тренира ${d}`,
    intro: (names, list) => `${names} тренират различни спортове: ${list}. Всяко дете тренира точно един.` },
  { things: ['червена', 'синя', 'зелена', 'жълта'], def: ['червената', 'синята', 'зелената', 'жълтата'],
    yes: (n, t) => `${n} е ${sa(t)} ${t} блуза.`, no: (n, t) => `${n} не е ${sa(t)} ${t} блуза.`, no2: (n, a, b) => `${n} не е нито ${sa(a)} ${a}, нито ${sa(b)} ${b} блуза.`,
    q: (d) => `Кой е ${sa(d)} ${d} блуза?`, is: (n, d) => `${n} е ${sa(d)} ${d} блуза`,
    intro: (names, list) => `${names} са с блузи в различни цветове: ${list}.` },
];
const sa = (w) => (/^[сз]/.test(w) ? 'със' : 'с');

/** All ways to give k things to k children: arrays p with p[child] = thing. */
const perms = (k) => (k === 1 ? [[0]] : perms(k - 1).flatMap((p) => Array.from({ length: k }, (_, i) => [...p.slice(0, i), k - 1, ...p.slice(i)])));
const PERMS = { 3: perms(3), 4: perms(4) };
const fits = (p, clues) => clues.every((c) => (p[c.who] === c.what) === c.yes);

/**
 * Solve with crosses only: a child with one thing left gets it; a thing with one child left goes to that child.
 * Returns the steps (for the solution) or null when this simple method does not finish.
 */
export function solveByCrosses(k, clues) {
  const ok = Array.from({ length: k }, () => Array(k).fill(true));
  const set = (w, t) => { for (let j = 0; j < k; j++) ok[w][j] = j === t; for (let i = 0; i < k; i++) if (i !== w) ok[i][t] = false; };
  for (const c of clues) { if (c.yes) set(c.who, c.what); else ok[c.who][c.what] = false; }
  const steps = [], done = new Set();
  for (let guard = 0; guard < 20 && done.size < k; guard++) {
    let moved = false;
    for (let w = 0; w < k; w++) {
      if (done.has(w)) continue;
      const left = [...ok[w].keys()].filter((t) => ok[w][t]);
      if (left.length === 1) { set(w, left[0]); done.add(w); steps.push({ type: 'row', w, t: left[0] }); moved = true; }
    }
    for (let t = 0; t < k; t++) {
      const left = [...ok.keys()].filter((w) => ok[w][t]);
      if (left.length === 1 && !done.has(left[0])) { set(left[0], t); done.add(left[0]); steps.push({ type: 'col', w: left[0], t }); moved = true; }
    }
    if (!moved) break;
  }
  return done.size === k ? steps : null;
}

export function logic(rng, level) {
  const k = level === 'easy' ? 3 : 4;
  const C = rng.pick(CATS);
  const ch = kids(rng, k).map((x) => x.name);
  const things = rng.sample([...C.things.keys()], k);   // thing ids into C.things
  for (let t = 0; t < 60; t++) {
    const p = rng.pick(PERMS[k]);
    // clues: crosses only for the easy level; the hard level may have one tick
    const pool = [];
    for (let w = 0; w < k; w++) for (let j = 0; j < k; j++) if (p[w] !== j) pool.push({ who: w, what: j, yes: false });
    if (level === 'hard') pool.push({ ...(() => { const w = rng.int(k); return { who: w, what: p[w] }; })(), yes: true });
    let clues = [];
    for (const c of rng.shuffle(pool)) {
      clues.push(c);
      if (PERMS[k].filter((q) => fits(q, clues)).length === 1 && solveByCrosses(k, clues)) break;
    }
    if (PERMS[k].filter((q) => fits(q, clues)).length !== 1) continue;
    // drop the clues that are not needed
    for (const c of rng.shuffle(clues.slice())) {
      const rest = clues.filter((x) => x !== c);
      if (PERMS[k].filter((q) => fits(q, rest)).length === 1 && solveByCrosses(k, rest)) clues = rest;
    }
    const steps = solveByCrosses(k, clues);
    if (!steps || clues.length < 2) continue;
    // ask about a thing that no clue gives straight away
    const given = new Set(clues.filter((c) => c.yes).map((c) => c.what));
    const askable = [...Array(k).keys()].filter((j) => !given.has(j));
    const j = rng.pick(askable);
    const owner = p.indexOf(j);
    const T = (j2) => C.things[things[j2]], D = (j2) => C.def[things[j2]];
    // two crosses of one child become one sentence
    const lines = [];
    const byWho = new Map();
    for (const c of clues) if (!c.yes) byWho.set(c.who, [...(byWho.get(c.who) || []), c.what]);
    const used = new Set();
    for (const c of rng.shuffle(clues)) {
      if (used.has(c)) continue;
      if (c.yes) { lines.push(C.yes(ch[c.who], T(c.what))); used.add(c); continue; }
      const mine = clues.filter((x) => !x.yes && x.who === c.who && !used.has(x));
      if (mine.length >= 2 && rng.chance(0.7)) {
        lines.push(C.no2(ch[c.who], T(mine[0].what), T(mine[1].what)));
        used.add(mine[0]); used.add(mine[1]);
      } else { lines.push(C.no(ch[c.who], T(c.what))); used.add(c); }
    }
    const intro = C.intro(listAnd(ch), listAnd(things.map((i) => C.things[i])));
    const solution = ['Начертай таблица: децата в редовете, нещата в колоните. За всяко „не“ сложи ✗, за всяко „да“ сложи ✓.'];
    for (const s of steps) solution.push(s.type === 'row' ? `В реда на ${ch[s.w]} остава само ${T(s.t)}: ${C.is(ch[s.w], D(s.t))}.`
      : `${cap(D(s.t))} може да е само на ${ch[s.w]}: ${C.is(ch[s.w], D(s.t))}.`);
    solution.push(`Отговор: ${ch[owner]}.`);
    return choiceItem(rng, {
      key: `logic:${C.things[0]}:${ch.join(',')}:${p.join('')}:${j}:${clues.length}`,
      question: `${intro} ${lines.join(' ')} ${C.q(D(j))}`,
      right: ch[owner], wrongs: ch.filter((x) => x !== ch[owner]), keepOrder: true, order: ch,
      figure: level === 'easy' ? logicTable(ch, things.map((i) => C.things[i])) : null,
      hint: 'Попълни таблицата: ✗ за всяко „не“. Търси ред или колона, в които е останало само едно празно място.',
      solution, meta: { k, clues, p, j },
    });
  }
  return null;
}

// --- най-лошият случай --------------------------------------------------------------------------------
const COLORS = [{ f: 'червена', pl: 'червени' }, { f: 'синя', pl: 'сини' }, { f: 'зелена', pl: 'зелени' }, { f: 'жълта', pl: 'жълти' }, { f: 'бяла', pl: 'бели' }];
const OBJECTS = [{ sg: 'топка', pl: 'топки' }, { sg: 'химикалка', pl: 'химикалки' }, { sg: 'гумичка', pl: 'гумички' }];
const HINT_WORST = 'Представи си, че нямаш никакъв късмет: какво е най-лошото, което може да извадиш?';

export function worst(rng, level) {
  const k = level === 'easy' ? 2 : 3;
  const cols = rng.sample(COLORS, k), O = rng.pick(OBJECTS);
  const counts = cols.map(() => between(rng, 2, level === 'easy' ? 12 : 15));
  const total = counts.reduce((a, b) => a + b, 0);
  const bag = `В една торба има ${listAnd(cols.map((c, i) => `${counts[i]} ${c.pl}`))} ${O.pl}. Без да гледаме, вадим ${O.pl} една по една.`;
  const how = `Колко ${O.pl} най-малко трябва да извадим, за да е сигурно, че`;
  const kind = level === 'easy' ? rng.pick(['pair', 'one', 'each']) : rng.pick(['one', 'each', 'some', 'same3']);
  const X = rng.int(k);
  let ans, question, lines, r = null;
  if (kind === 'pair') {
    ans = k + 1;
    question = `${bag} ${how} има две с еднакъв цвят?`;
    lines = [`Най-лошият случай: вадим по една от всеки цвят, това са ${k} ${O.pl}, и още нямаме две еднакви.`,
      `Следващата е от цвят, който вече имаме. ${k} + 1 = ${k + 1}.`, `Отговор: ${k + 1}.`];
  } else if (kind === 'one') {
    const others = total - counts[X];
    ans = others + 1;
    question = `${bag} ${how} има поне една ${cols[X].f}?`;
    lines = [`Най-лошият случай: първо вадим всички, които не са ${cols[X].pl}: ${listAnd(cols.map((c, i) => (i === X ? null : `${counts[i]} ${c.pl}`)).filter(Boolean))}, общо ${others}.`,
      `Следващата със сигурност е ${cols[X].f}: ${others} + 1 = ${ans}.`, `Отговор: ${ans}.`];
  } else if (kind === 'each') {
    const min = Math.min(...counts), rest = total - min;
    ans = rest + 1;
    question = `${bag} ${how} има поне по една от всеки цвят?`;
    lines = [k === 2 ? `Най-лошият случай: първо вадим всички от цвета, който е повече: ${rest}.`
      : `Най-лошият случай: първо вадим всички от двата цвята, които са най-много: ${rest}.`,
    `Още ни липсва един цвят. Следващата е от него: ${rest} + 1 = ${ans}.`, `Отговор: ${ans}.`];
  } else if (kind === 'some') {
    r = between(rng, 2, Math.min(4, counts[X]));
    const others = total - counts[X];
    ans = others + r;
    question = `${bag} ${how} има поне ${r} ${cols[X].pl}?`;
    lines = [`Най-лошият случай: първо вадим всички, които не са ${cols[X].pl}: ${others}.`,
      `После всяка следваща е ${cols[X].f}. Трябват ни ${r}: ${others} + ${r} = ${ans}.`, `Отговор: ${ans}.`];
  } else {
    // three of one colour: at most two of each colour can come out first (fewer if a colour has fewer)
    if (!counts.some((c) => c >= 3)) return null;
    const firsts = counts.map((c) => Math.min(c, 2)), s = firsts.reduce((a, b) => a + b, 0);
    ans = s + 1;
    question = `${bag} ${how} има три с еднакъв цвят?`;
    lines = [`Най-лошият случай: вадим по 2 от всеки цвят${counts.some((c) => c < 2) ? ' (от цвят с по-малко — колкото има)' : ''}: ${firsts.join(' + ')} = ${s}. Още нямаме три еднакви.`,
      `Следващата прави три от някой цвят: ${s} + 1 = ${ans}.`, `Отговор: ${ans}.`];
  }
  return numberItem({ key: `worst:${kind}:${counts.join(',')}:${X}`, question, answer: ans, hint: HINT_WORST, solution: lines, meta: { kind, counts, X, r } });
}

// --- четност ------------------------------------------------------------------------------------
const par = (n) => (n % 2 ? 'нечетно' : 'четно');
const EVEN_ODD = ['четно', 'нечетно'];
const YES_NO = ['да', 'не'];

/** All results of 1 ± 2 ± 3 … ± n, each with one way to get it. */
export function signResults(n) {
  const out = new Map();
  for (let mask = 0; mask < 1 << (n - 1); mask++) {
    let v = 1, s = '1';
    for (let i = 2; i <= n; i++) { const minus = (mask >> (i - 2)) & 1; v += minus ? -i : i; s += minus ? ` − ${i}` : ` + ${i}`; }
    if (!out.has(v)) out.set(v, s);
  }
  return out;
}

export function parity(rng, level) {
  const kid = kids(rng, 1)[0];
  const kind = level === 'easy' ? rng.pick(['odds', 'mixed', 'evens']) : rng.pick(['can', 'signs', 'coins']);
  if (kind === 'odds' || kind === 'mixed') {
    const k = between(rng, 2, 9), e = kind === 'mixed' ? between(rng, 2, 9) : 0, ans = par(k);
    const what = e ? `${e} четни и ${k} нечетни числа` : `${k} нечетни числа`;
    return choiceItem(rng, { key: `par:${kind}:${k}:${e}`, right: ans, wrongs: EVEN_ODD.filter((x) => x !== ans), keepOrder: true, order: EVEN_ODD,
      question: `${kid.name} написа ${what} и ги събра. Какво е числото, което получи: четно или нечетно?`,
      hint: 'Две нечетни числа дават четно: 3 + 5 = 8. Групирай нечетните по две.',
      solution: [e ? 'Четните числа не променят четността на сбора. Важни са само нечетните.' : null,
        'Две нечетни числа дават четно число: 3 + 5 = 8.',
        k % 2 ? `${k} нечетни числа са ${(k - 1) / 2} ${(k - 1) / 2 === 1 ? 'двойка' : 'двойки'} и още едно. Двойките дават четно, последното нечетно число прави сбора нечетен.`
          : `${k} нечетни числа са ${k / 2} ${k / 2 === 1 ? 'двойка' : 'двойки'}. Всяка двойка дава четно, затова сборът е четен.`,
        `Отговор: ${ans}.`].filter(Boolean), meta: { kind, k } });
  }
  if (kind === 'evens') {
    const a = between(rng, 1, 120), b = a + between(rng, 10, 70);
    const e1 = a % 2 ? a + 1 : a, e2 = b % 2 ? b - 1 : b, ans = (e2 - e1) / 2 + 1;
    return numberItem({ key: `par:evens:${a}:${b}`, question: `Колко са четните числа от ${a} до ${b}?`, answer: ans,
      hint: 'Намери първото и последното четно число. Те вървят през 2.',
      solution: [`Първото четно число е ${e1}, последното е ${e2}.`, `От ${e1} до ${e2} вървим през 2: ${e2} − ${e1} = ${e2 - e1}, това са ${(e2 - e1) / 2} стъпки.`,
        `Числата са с едно повече от стъпките: ${(e2 - e1) / 2} + 1 = ${ans}.`, `Отговор: ${ans}.`], meta: { kind, a, b } });
  }
  if (kind === 'can') {
    const k = between(rng, 3, 9), yes = rng.chance(0.5);
    let S = between(rng, k + 1, 60);
    if ((S % 2 === k % 2) !== yes) S += 1;
    const ans = yes ? 'да' : 'не';
    const ex = `${Array(k - 1).fill(1).join(' + ')} + ${S - (k - 1)} = ${S}`;
    return choiceItem(rng, { key: `par:can:${k}:${S}`, right: ans, wrongs: ['да', 'не'].filter((x) => x !== ans), keepOrder: true, order: YES_NO,
      question: `Може ли сборът на ${k} нечетни числа да е ${S}?`, hint: `Сборът на ${k} нечетни числа четно или нечетно число е?`,
      solution: [`Сборът на ${k} нечетни числа е ${par(k)} число (групирай ги по две).`, `${S} е ${par(S)} число.`,
        yes ? `Може, например: ${ex}.` : 'Не може: четността не съвпада.', `Отговор: ${ans}.`], meta: { kind, k, S } });
  }
  if (kind === 'signs') {
    const n = between(rng, 4, 9), T = tri(n), res = signResults(n);
    const yes = rng.chance(0.5);
    const cands = [...Array(T + 1).keys()].filter((r) => r >= 0 && (yes ? res.has(r) : r % 2 !== T % 2));
    const R = rng.pick(cands), ans = yes ? 'да' : 'не';
    return choiceItem(rng, { key: `par:signs:${n}:${R}`, right: ans, wrongs: ['да', 'не'].filter((x) => x !== ans), keepOrder: true, order: YES_NO,
      question: `Пишем числата от 1 до ${n} по ред и между всеки две съседни слагаме знак + или −. Може ли резултатът да е ${R}?`,
      hint: 'Какво става с четността, когато сменим един знак + с −?',
      solution: [`Ако навсякъде е +, сборът е 1 + 2 + … + ${n} = ${T}, ${par(T)} число.`,
        'Когато сменим + с − пред някое число, резултатът намалява с два пъти това число, тоест с четно число. Четността не се променя.',
        yes ? `${R} е ${par(R)} като ${T}. Може, например: ${res.get(R)} = ${R}.` : `Затова резултатът винаги е ${par(T)}, а ${R} е ${par(R)}. Не може.`,
        `Отговор: ${ans}.`], meta: { kind, n, R } });
  }
  // coins: can they be split into two groups of the same sum?
  const odd = rng.chance(0.5);
  const a = odd ? 2 * between(rng, 0, 5) + 1 : 2 * between(rng, 1, 5), b = between(rng, 1, 7);
  const T = a + 2 * b, ans = odd ? 'не' : 'да';
  const half = T / 2, twos = Math.min(b, Math.floor(half / 2)), ones = half - 2 * twos;
  return choiceItem(rng, { key: `par:coins:${a}:${b}`, right: ans, wrongs: ['да', 'не'].filter((x) => x !== ans), keepOrder: true, order: YES_NO,
    question: `${kid.name} има ${a} ${a === 1 ? 'монета' : 'монети'} по 1 евро и ${b} ${b === 1 ? 'монета' : 'монети'} по 2 евро. Може ли да ги раздели на две групи с еднаква сума?`,
    hint: 'Колко евро са всичките? Може ли това число да се раздели на две равни части?',
    solution: [`Всичките са ${a} + ${b} · 2 = ${T} евро.`,
      odd ? `${T} е нечетно число: не може да се раздели на две равни части.` : `${T} е четно. Всяка група трябва да има ${half} евро, например ${twos ? `${twos} по 2 евро` : ''}${twos && ones ? ' и ' : ''}${ones ? `${ones} по 1 евро` : ''}.`,
      `Отговор: ${ans}.`], meta: { kind, a, b } });
}
