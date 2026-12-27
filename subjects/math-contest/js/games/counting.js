/*! TeachMe — Състезателна математика · изброяване, броене на фигури, закономерности, везни, цифри · PolyForm Noncommercial 1.0.0 */
import { numberItem, stepsItem, kids, between, tri, listAnd, cap } from './util.js';
import { fan, pointsOnLine, grid, streets, scales as scalesFig, LETTERS } from '../figures.js';

const digitsOf = (n) => String(n).split('').map(Number);
const plural = (n, one, many) => (n === 1 ? one : many);

// --- систематично изброяване -----------------------------------------------------------------------
/** Numbers made of the given digits (each used once if `once`), with `len` digits, no leading 0. */
export function numbersFrom(ds, len, once) {
  const out = [];
  const go = (pre) => {
    if (pre.length === len) { out.push(Number(pre.join(''))); return; }
    for (const d of ds) {
      if (!pre.length && d === 0) continue;
      if (once && pre.filter((x) => x === d).length >= ds.filter((x) => x === d).length) continue;
      go([...pre, d]);
    }
  };
  go([]);
  return [...new Set(out)].sort((a, b) => a - b);
}
/** "Започват с 1: 123, 132." lines, by the first digit. */
const byFirst = (nums) => {
  const groups = new Map();
  for (const n of nums) { const f = String(n)[0]; groups.set(f, [...(groups.get(f) || []), n]); }
  return [...groups].map(([f, ns]) => `Започват с ${f}: ${ns.join(', ')}.`);
};
const HINT_LIST = 'Изброявай по ред: първо всички, които започват с най-малката цифра, после със следващата.';

export function list(rng, level) {
  const kind = level === 'easy' ? rng.pick(['perm3', 'outfit2', 'sum2', 'games']) : rng.pick(['perm0', 'two4', 'outfit3', 'games', 'sum3']);
  if (kind === 'perm3' || kind === 'perm0') {
    const ds = kind === 'perm0' ? [0, ...rng.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 2)].sort() : rng.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort();
    const nums = numbersFrom(ds, 3, true);
    return numberItem({ key: `list:${kind}:${ds.join('')}`, answer: nums.length, hint: HINT_LIST,
      question: `Колко различни трицифрени числа може да се напишат с цифрите ${listAnd(ds)}, ако всяка цифра се използва точно по веднъж?`,
      solution: [kind === 'perm0' ? 'Числото не може да започва с 0.' : null, ...byFirst(nums), `Общо ${nums.length}.`, `Отговор: ${nums.length}.`].filter(Boolean),
      meta: { kind, ds, nums } });
  }
  if (kind === 'two4') {
    const ds = rng.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 4).sort(), once = rng.chance(0.6);
    const nums = numbersFrom(once ? ds : [...ds, ...ds], 2, once);
    return numberItem({ key: `list:two4:${ds.join('')}:${once}`, answer: nums.length, hint: HINT_LIST,
      question: `Колко различни двуцифрени числа може да се напишат с цифрите ${listAnd(ds)}, ако ${once ? 'цифрите в едно число са различни' : 'една цифра може да се повтаря (например 11)'}?`,
      solution: [...byFirst(nums), `С всяка от 4-те цифри отпред има по ${once ? 3 : 4} числа: 4 · ${once ? 3 : 4} = ${nums.length}.`, `Отговор: ${nums.length}.`],
      meta: { kind, ds, once, nums } });
  }
  if (kind === 'outfit2' || kind === 'outfit3') {
    const kid = kids(rng, 1)[0], a = between(rng, 2, 5), b = between(rng, 2, 5), c = kind === 'outfit3' ? between(rng, 2, 4) : 1;
    const ans = a * b * c;
    return numberItem({ key: `list:${kind}:${a}:${b}:${c}`, answer: ans, hint: 'Вземи една блуза. С колко поли може да я облече?',
      question: kind === 'outfit2' ? `${kid.name} има ${a} блузи и ${b} поли. По колко различни начина може да се облече с една блуза и една пола?`
        : `${kid.name} има ${a} блузи, ${b} поли и ${c} шапки. По колко различни начина може да се облече с една блуза, една пола и една шапка?`,
      solution: [`С всяка блуза може да облече ${b} поли: ${b} начина.`, `Блузите са ${a}: ${a} · ${b} = ${a * b} начина.`,
        kind === 'outfit3' ? `С всеки от тях може да сложи ${c} шапки: ${a * b} · ${c} = ${ans}.` : null, `Отговор: ${ans}.`].filter(Boolean),
      meta: { kind, a, b, c } });
  }
  if (kind === 'games') {
    const n = level === 'easy' ? between(rng, 3, 5) : between(rng, 6, 9), ans = tri(n - 1);
    const terms = Array.from({ length: n - 1 }, (_, i) => n - 1 - i);
    return numberItem({ key: `list:games:${n}`, answer: ans, hint: 'Първото дете играе с всички останали. С колко нови деца играе второто?',
      question: `${n} деца играят шах. Всяко дете играе с всяко от другите точно по веднъж. Колко игри ще изиграят?`,
      solution: [`Първото дете играе с ${n - 1} деца. Второто играе с още ${n - 2} нови (с първото вече е играло). И така нататък, последното няма нови.`,
        `Общо: ${terms.join(' + ')} = ${ans}.`, `Внимавай: не е ${n} · ${n - 1} = ${n * (n - 1)}, защото така всяка игра е броена два пъти.`, `Отговор: ${ans}.`],
      meta: { kind, n } });
  }
  // sum of digits
  const len = kind === 'sum2' ? 2 : 3, s = kind === 'sum2' ? between(rng, 2, 10) : between(rng, 2, 5);
  const nums = [];
  for (let x = 10 ** (len - 1); x < 10 ** len; x++) if (digitsOf(x).reduce((a, b) => a + b, 0) === s) nums.push(x);
  return numberItem({ key: `list:${kind}:${s}`, answer: nums.length, hint: 'Изброявай по ред: първо с най-малката цифра отпред.',
    question: `Колко ${len === 2 ? 'двуцифрени' : 'трицифрени'} числа имат сбор на цифрите ${s}?`,
    solution: [...(len === 2 ? [`Изброяваме по ред: ${nums.join(', ')}.`] : byFirst(nums)), `Общо ${nums.length}.`, `Отговор: ${nums.length}.`],
    meta: { kind, s, nums } });
}

// --- броене на фигури --------------------------------------------------------------------------------
const HINT_COUNT = 'Броѝ по групи: първо най-малките, после от две части, от три и т.н.';
const partsName = (k) => (k === 1 ? '1 част' : `${k} съседни части`);

export function count(rng, level) {
  const kind = level === 'easy' ? rng.pick(['fan', 'points', 'strip']) : rng.pick(['fan2', 'squares', 'rects', 'paths']);
  if (kind === 'fan' || kind === 'fan2') {
    const n = kind === 'fan' ? between(rng, 2, 5) : between(rng, 3, 5), T = tri(n), ans = kind === 'fan' ? T : 2 * T;
    const groups = Array.from({ length: n }, (_, i) => n - i);
    return numberItem({ key: `count:${kind}:${n}`, figure: fan(n, kind === 'fan' ? 1 : 2), answer: ans, hint: HINT_COUNT,
      question: 'Колко триъгълника има на чертежа?',
      solution: [kind === 'fan2' ? 'Всеки триъгълник има връх горе. Броим отделно тези с основа на долната линия и тези с основа на средната линия.' : 'Всеки триъгълник има връх горе и основа долу.',
        ...groups.map((g, i) => `От ${partsName(i + 1)}: ${g}.`).slice(0, 4), n > 4 ? '…' : null,
        `${kind === 'fan2' ? 'На една линия: ' : ''}${groups.join(' + ')} = ${T}.`, kind === 'fan2' ? `На двете линии: ${T} + ${T} = ${ans}.` : null, `Отговор: ${ans}.`].filter(Boolean),
      meta: { kind, n } });
  }
  if (kind === 'points') {
    const n = between(rng, 3, 6), L = LETTERS.slice(0, n), segs = [];
    const lines = [];
    for (let i = 0; i < n - 1; i++) {
      const mine = L.slice(i + 1).map((b) => L[i] + b);
      segs.push(...mine);
      lines.push(`От ${L[i]} (нови): ${mine.join(', ')}, ${mine.length}.`);
    }
    return numberItem({ key: `count:points:${n}`, figure: pointsOnLine(n), answer: segs.length, hint: 'Започни от първата точка: с кои точки прави отсечка? После от втората, без да броиш пак същите.',
      question: `На една права са отбелязани точките ${listAnd(L)}. Колко отсечки с краища в тези точки има?`,
      solution: [...lines, `Общо: ${Array.from({ length: n - 1 }, (_, i) => n - 1 - i).join(' + ')} = ${segs.length}.`, `Отговор: ${segs.length}.`], meta: { kind, n } });
  }
  if (kind === 'strip') {
    const n = between(rng, 2, 6), ans = tri(n);
    return numberItem({ key: `count:strip:${n}`, figure: grid(n, 1), answer: ans, hint: HINT_COUNT,
      question: 'Колко правоъгълника има на чертежа? (Квадратите също са правоъгълници.)',
      solution: [...Array.from({ length: n }, (_, i) => `От ${i + 1} ${plural(i + 1, 'квадратче', 'квадратчета')}: ${n - i}.`),
        `Общо: ${Array.from({ length: n }, (_, i) => n - i).join(' + ')} = ${ans}.`, `Отговор: ${ans}.`], meta: { kind, n } });
  }
  if (kind === 'squares') {
    const n = between(rng, 2, 4), parts = Array.from({ length: n }, (_, i) => (n - i) ** 2), ans = parts.reduce((a, b) => a + b, 0);
    return numberItem({ key: `count:squares:${n}`, figure: grid(n, n), answer: ans, hint: 'Има малки и големи квадрати. Броѝ ги по размер.',
      question: 'Колко квадрата има на чертежа?',
      solution: [...parts.map((p, i) => `Квадрати ${i + 1} на ${i + 1}: ${p}.`), `Общо: ${parts.join(' + ')} = ${ans}.`, `Отговор: ${ans}.`], meta: { kind, n } });
  }
  if (kind === 'rects') {
    const n = between(rng, 2, 4), T = tri(n), ans = 3 * T;
    return numberItem({ key: `count:rects:${n}`, figure: grid(n, 2), answer: ans, hint: 'Броѝ поотделно: само в горния ред, само в долния ред и високите на два реда.',
      question: 'Колко правоъгълника има на чертежа? (Квадратите също са правоъгълници.)',
      solution: [`В един ред от ${n} квадратчета има ${Array.from({ length: n }, (_, i) => n - i).join(' + ')} = ${T} правоъгълника.`,
        `Само в горния ред: ${T}. Само в долния ред: ${T}. Високи на два реда: също ${T}.`, `Общо: ${T} + ${T} + ${T} = ${ans}.`, `Отговор: ${ans}.`], meta: { kind, n } });
  }
  // paths through a block town, only right or up
  const [c, r] = rng.pick([[1, 2], [2, 2], [2, 3], [3, 2], [3, 3], [1, 3], [1, 4], [2, 4]]);
  const W = Array.from({ length: r + 1 }, () => Array(c + 1).fill(1));
  for (let y = 1; y <= r; y++) for (let x = 1; x <= c; x++) W[y][x] = W[y - 1][x] + W[y][x - 1];
  const ans = W[r][c];
  return numberItem({ key: `count:paths:${c}:${r}`, figure: streets(c, r), answer: ans,
    hint: 'Пиши до всяка точка по колко начина се стига до нея: отляво + отдолу.',
    question: 'Тръгваш от A и стигаш до B, като вървиш по линиите само надясно или нагоре. Колко различни пътя има?',
    solution: ['До всяка точка на долната и на лявата линия се стига само по 1 начин.',
      'До всяка друга точка се стига или отляво, или отдолу: пишем сбора от двете числа.',
      ...W.map((row, y) => `${y ? `Ред ${y + 1}` : 'Долният ред'}: ${row.join(', ')}.`), `В B стои ${ans}.`, `Отговор: ${ans}.`], meta: { kind: 'paths', c, r } });
}

export function countGuided(rng) {
  const n = between(rng, 2, 4), T = tri(n);
  const steps = Array.from({ length: n }, (_, i) => ({ q: `Колко триъгълника са от ${partsName(i + 1)}?`, a: n - i,
    hint: i ? `Започни от левия край и местѝ триъгълника от ${i + 1} части надясно с по една част.` : 'Това са най-малките триъгълници.' }));
  steps.push({ q: 'Колко са всички триъгълници?', a: T, hint: 'Събери числата от предишните въпроси.' });
  return stepsItem({ key: `gcount:${n}`, figure: fan(n), question: 'Колко триъгълника има на чертежа? Броим по групи.', steps,
    solution: [...steps.slice(0, -1).map((s, i) => `От ${partsName(i + 1)}: ${s.a}.`), `Общо: ${steps.slice(0, -1).map((s) => s.a).join(' + ')} = ${T}.`, `Отговор: ${T}.`],
    meta: { kind: 'fan', n } });
}

// --- закономерности ---------------------------------------------------------------------------------
export function pattern(rng, level) {
  const kind = level === 'easy' ? rng.pick(['arith', 'down', 'alt', 'double']) : rng.pick(['grow', 'fib', 'inter', 'nth']);
  let seq, ans, lines, question = 'Кое число следва?';
  if (kind === 'arith' || kind === 'down') {
    const d = between(rng, 2, 12), a = kind === 'arith' ? between(rng, 1, 40) : between(rng, 60, 150);
    const sg = kind === 'arith' ? 1 : -1;
    seq = Array.from({ length: 5 }, (_, i) => a + sg * i * d);
    ans = a + sg * 5 * d;
    lines = [`Всяко следващо число е с ${d} ${sg > 0 ? 'по-голямо' : 'по-малко'}.`, `${seq[4]} ${sg > 0 ? '+' : '−'} ${d} = ${ans}.`];
  } else if (kind === 'alt') {
    const p = between(rng, 1, 9);
    let q = between(rng, 1, 9);
    if (q === p) q = p + 2;
    const a = between(rng, 1, 30);
    seq = [a];
    for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + (i % 2 ? p : q));
    ans = seq[5] + p;
    lines = [`Разликите се редуват: +${p}, +${q}, +${p}, +${q}, …`, `Сега идва +${p}: ${seq[5]} + ${p} = ${ans}.`];
  } else if (kind === 'double') {
    const a = between(rng, 1, 6);
    seq = Array.from({ length: 5 }, (_, i) => a * 2 ** i);
    ans = a * 32;
    lines = ['Всяко число е два пъти по-голямо от предишното.', `${seq[4]} · 2 = ${ans}.`];
  } else if (kind === 'grow') {
    const a = between(rng, 1, 20), d0 = between(rng, 1, 4);
    seq = [a];
    for (let i = 1; i < 6; i++) seq.push(seq[i - 1] + d0 + i - 1);
    ans = seq[5] + d0 + 5;
    lines = [`Разликите растат с по 1: ${Array.from({ length: 5 }, (_, i) => `+${d0 + i}`).join(', ')}, …`, `Следващата разлика е +${d0 + 5}: ${seq[5]} + ${d0 + 5} = ${ans}.`];
  } else if (kind === 'fib') {
    const a = between(rng, 1, 5), b = between(rng, 1, 6);
    seq = [a, b];
    for (let i = 2; i < 6; i++) seq.push(seq[i - 1] + seq[i - 2]);
    ans = seq[4] + seq[5];
    lines = [`Всяко число е сбор от двете преди него: ${seq[0]} + ${seq[1]} = ${seq[2]}, ${seq[1]} + ${seq[2]} = ${seq[3]}, …`, `${seq[4]} + ${seq[5]} = ${ans}.`];
  } else if (kind === 'inter') {
    const a = between(rng, 1, 10), d1 = between(rng, 2, 5), b = between(rng, 40, 70), d2 = between(rng, 2, 6);
    seq = [];
    for (let i = 0; i < 7; i++) seq.push(i % 2 ? b - ((i - 1) / 2) * d2 : a + (i / 2) * d1);
    ans = b - 3 * d2;
    lines = ['Тук има две редици, вплетени една в друга.', `На 1-во, 3-то, 5-о, 7-мо място: ${seq.filter((_, i) => !(i % 2)).join(', ')} (растат с ${d1}).`,
      `На 2-ро, 4-то, 6-о място: ${seq.filter((_, i) => i % 2).join(', ')} (намаляват с ${d2}).`, `Следващото е от втората редица: ${seq[5]} − ${d2} = ${ans}.`];
  } else {
    const a = between(rng, 1, 15), d = between(rng, 2, 9), N = rng.pick([10, 12, 15, 16, 19, 20, 25, 26, 29, 30]);
    seq = Array.from({ length: 4 }, (_, i) => a + i * d);
    ans = a + (N - 1) * d;
    question = `Кое е ${N}-ото число в тази редица?`;
    lines = [`Всяко следващо число е с ${d} по-голямо.`, `От 1-вото до ${N}-ото число има ${N - 1} стъпки по ${d}.`, `${a} + ${N - 1} · ${d} = ${a} + ${(N - 1) * d} = ${ans}.`];
    return numberItem({ key: `pat:nth:${a}:${d}:${N}`, question, display: `${seq.join(', ')}, …`, answer: ans,
      hint: 'С колко расте всяко число? Колко стъпки има от първото до търсеното?', solution: [...lines, `Отговор: ${ans}.`], meta: { kind, a, d, N } });
  }
  return numberItem({ key: `pat:${kind}:${seq.join(',')}`, question, display: `${seq.join(', ')}, _`, answer: ans,
    hint: 'Пиши разликите между съседните числа. Ако не се вижда правило, опитай с удвояване или със сбор на предишните.',
    solution: [...lines, `Отговор: ${ans}.`], meta: { kind, seq } });
}

// --- везни -----------------------------------------------------------------------------------------
const SH = { tri: ['триъгълниче', 'триъгълничета'], sq: ['квадратче', 'квадратчета'], ci: ['кръгче', 'кръгчета'] };
const nOf = (n, s) => `${n} ${n === 1 ? SH[s][0] : SH[s][1]}`;
const many = (n, s) => Array(n).fill(s);
const HINT_SCALES = 'Замени едната фигура с това, което тежи колкото нея.';

function chainData(rng) { return { a: between(rng, 2, 4), b: between(rng, 2, 4), m: between(rng, 2, 4) }; }
const chainFig = ({ a, b }) => scalesFig([{ left: ['tri'], right: many(a, 'sq') }, { left: ['sq'], right: many(b, 'ci') }]);
const chainText = ({ a, b, m }) => `Везните са в равновесие: 1 триъгълниче тежи колкото ${nOf(a, 'sq')}, а 1 квадратче тежи колкото ${nOf(b, 'ci')}. Колко кръгчета тежат колкото ${nOf(m, 'tri')}?`;
const chainLines = ({ a, b, m }) => [`${cap(nOf(m, 'tri'))} тежат колкото ${m} · ${a} = ${nOf(m * a, 'sq')}.`,
  `${cap(nOf(m * a, 'sq'))} тежат колкото ${m * a} · ${b} = ${nOf(m * a * b, 'ci')}.`, `Отговор: ${m * a * b}.`];

export function scales(rng, level) {
  const kind = level === 'easy' ? rng.pick(['chain', 'swap']) : rng.pick(['diff', 'sum', 'three']);
  if (kind === 'chain') {
    const d = chainData(rng);
    return numberItem({ key: `sc:chain:${d.a}:${d.b}:${d.m}`, figure: chainFig(d), question: chainText(d), answer: d.m * d.a * d.b, hint: HINT_SCALES,
      solution: chainLines(d), meta: { kind, ...d } });
  }
  if (kind === 'swap') {
    const k = between(rng, 2, 4), w = between(rng, 3, 40), S = (k + 1) * w;
    return numberItem({ key: `sc:swap:${k}:${w}`, unit: 'г', answer: w, hint: HINT_SCALES,
      figure: scalesFig([{ left: ['tri'], right: many(k, 'sq') }, { left: ['tri', 'sq'], right: [], rightText: `${S} г` }]),
      question: `1 триъгълниче тежи колкото ${nOf(k, 'sq')}. Триъгълниче и квадратче заедно тежат ${S} г. Колко грама тежи 1 квадратче?`,
      solution: [`Заменяме триъгълничето с ${nOf(k, 'sq')}. Тогава ${k} + 1 = ${nOf(k + 1, 'sq')} тежат ${S} г.`, `1 квадратче: ${S} : ${k + 1} = ${w} г.`,
        `Проверка: триъгълничето тежи ${k} · ${w} = ${k * w} г, а ${k * w} + ${w} = ${S} ✔`, `Отговор: ${w} г.`], meta: { kind, k, w, S } });
  }
  if (kind === 'diff') {
    const s = between(rng, 3, 40), t = between(rng, 3, 60), S1 = t + s, S2 = t + 2 * s;
    return numberItem({ key: `sc:diff:${s}:${t}`, unit: 'г', answer: t, hint: 'С какво се различават двете везни? С колко грама?',
      figure: scalesFig([{ left: ['tri', 'sq'], right: [], rightText: `${S1} г` }, { left: ['tri', 'sq', 'sq'], right: [], rightText: `${S2} г` }]),
      question: `Триъгълниче и квадратче тежат ${S1} г. Триъгълниче и 2 квадратчета тежат ${S2} г. Колко грама тежи триъгълничето?`,
      solution: [`Втората везна има едно квадратче повече и тежи с ${S2} − ${S1} = ${s} г повече. Значи квадратчето тежи ${s} г.`,
        `Триъгълничето: ${S1} − ${s} = ${t} г.`, `Отговор: ${t} г.`], meta: { kind, s, t } });
  }
  if (kind === 'sum') {
    const t = between(rng, 5, 60), s = between(rng, 5, 60), S1 = 2 * t + s, S2 = t + 2 * s;
    return numberItem({ key: `sc:sum:${t}:${s}`, unit: 'г', answer: t + s, hint: 'Сложи двете везни заедно. Колко триъгълничета и колко квадратчета стават?',
      figure: scalesFig([{ left: ['tri', 'tri', 'sq'], right: [], rightText: `${S1} г` }, { left: ['tri', 'sq', 'sq'], right: [], rightText: `${S2} г` }]),
      question: `2 триъгълничета и 1 квадратче тежат ${S1} г. 1 триъгълниче и 2 квадратчета тежат ${S2} г. Колко грама тежат 1 триъгълниче и 1 квадратче заедно?`,
      solution: [`Слагаме всичко от двете везни заедно: 3 триъгълничета и 3 квадратчета тежат ${S1} + ${S2} = ${S1 + S2} г.`,
        `Това са 3 двойки „триъгълниче и квадратче“: ${S1 + S2} : 3 = ${t + s} г.`, `Отговор: ${t + s} г.`], meta: { kind, t, s } });
  }
  // three shapes in a chain: ▲ = a ■, ■ = b ●, all three weigh S
  const a = between(rng, 2, 3), b = between(rng, 2, 3), w = between(rng, 2, 12), units = a * b + b + 1, S = units * w;
  return numberItem({ key: `sc:three:${a}:${b}:${w}`, unit: 'г', answer: a * b * w, hint: 'Изрази всичко в кръгчета.',
    figure: scalesFig([{ left: ['tri'], right: many(a, 'sq') }, { left: ['sq'], right: many(b, 'ci') }, { left: ['tri', 'sq', 'ci'], right: [], rightText: `${S} г` }]),
    question: `1 триъгълниче тежи колкото ${nOf(a, 'sq')}, а 1 квадратче тежи колкото ${nOf(b, 'ci')}. Триъгълниче, квадратче и кръгче заедно тежат ${S} г. Колко грама тежи триъгълничето?`,
    solution: [`Изразяваме всичко в кръгчета: квадратчето е ${nOf(b, 'ci')}, триъгълничето е ${a} · ${b} = ${nOf(a * b, 'ci')}.`,
      `Трите заедно са ${a * b} + ${b} + 1 = ${nOf(units, 'ci')} и тежат ${S} г.`, `1 кръгче: ${S} : ${units} = ${w} г.`,
      `Триъгълничето: ${a * b} · ${w} = ${a * b * w} г.`, `Отговор: ${a * b * w} г.`], meta: { kind, a, b, w } });
}

export function scalesGuided(rng) {
  const d = chainData(rng);
  return stepsItem({ key: `gsc:${d.a}:${d.b}:${d.m}`, figure: chainFig(d), question: chainText(d),
    steps: [{ q: `Колко квадратчета тежат колкото ${nOf(d.m, 'tri')}?`, a: d.m * d.a, hint: `Всяко триъгълниче е ${nOf(d.a, 'sq')}.` },
      { q: `Колко кръгчета тежат колкото ${nOf(d.m * d.a, 'sq')}?`, a: d.m * d.a * d.b, hint: `Всяко квадратче е ${nOf(d.b, 'ci')}.` }],
    solution: chainLines(d), meta: { kind: 'chain', ...d } });
}

// --- цифри и числа -------------------------------------------------------------------------------
/** How many times digit d is written in 1..N, by place: [units, tens, hundreds]. */
export function digitCount(d, N) {
  const by = [0, 0, 0];
  for (let x = 1; x <= N; x++) digitsOf(x).reverse().forEach((y, i) => { if (y === d) by[i]++; });
  return by;
}
const pagesDigits = (N) => (N <= 9 ? N : N <= 99 ? 9 + 2 * (N - 9) : 189 + 3 * (N - 99));

export function digits(rng, level) {
  const kind = level === 'easy' ? rng.pick(['pages', 'times']) : rng.pick(['pages', 'times', 'largest', 'smallest']);
  if (kind === 'pages') {
    const N = level === 'easy' ? between(rng, 12, 99) : between(rng, 100, 300), ans = pagesDigits(N);
    return numberItem({ key: `dig:pages:${N}`, answer: ans, hint: 'Раздели числата на едноцифрени, двуцифрени и трицифрени. По колко цифри има всяко?',
      question: `Страниците на една книжка са номерирани от 1 до ${N}. Колко цифри са написани общо?`,
      solution: ['От 1 до 9: 9 числа по 1 цифра, това са 9 цифри.',
        N <= 99 ? `От 10 до ${N}: ${N - 9} числа по 2 цифри, това са ${N - 9} · 2 = ${2 * (N - 9)} цифри.` : 'От 10 до 99: 90 числа по 2 цифри, това са 180 цифри.',
        N > 99 ? `От 100 до ${N}: ${N - 99} числа по 3 цифри, това са ${N - 99} · 3 = ${3 * (N - 99)} цифри.` : null,
        N <= 99 ? `Общо: 9 + ${2 * (N - 9)} = ${ans}.` : `Общо: 9 + 180 + ${3 * (N - 99)} = ${ans}.`, `Отговор: ${ans}.`].filter(Boolean), meta: { kind, N } });
  }
  if (kind === 'times') {
    const d = between(rng, 1, 9), N = level === 'easy' ? between(rng, Math.max(20, d * 10 + 1), 100) : between(rng, 120, 200);
    const by = digitCount(d, N), ans = by[0] + by[1] + by[2];
    const unitsList = [];
    for (let x = d; x <= N; x += 10) unitsList.push(x);
    const tens = [];
    for (let x = 1; x <= N; x++) if (Math.floor(x / 10) % 10 === d) tens.push(x);
    const range = (a) => (a.length > 3 ? `от ${a[0]} до ${a[a.length - 1]}` : a.join(', '));
    return numberItem({ key: `dig:times:${d}:${N}`, answer: ans, hint: 'Броѝ отделно: колко пъти е на мястото на единиците и колко пъти на мястото на десетиците.',
      question: `Пишем всички числа от 1 до ${N}. Колко пъти пишем цифрата ${d}?`,
      solution: [`На мястото на единиците: ${unitsList.length > 6 ? `${unitsList.slice(0, 3).join(', ')}, …, ${unitsList[unitsList.length - 1]}` : unitsList.join(', ')}, това са ${by[0]} пъти.`,
        `На мястото на десетиците: ${tens.length ? (N >= 100 ? `числата с ${d} десетици (${by[1]} на брой)` : range(tens)) : 'нито веднъж'}, това са ${by[1]} пъти.`,
        by[2] ? `На мястото на стотиците: от 100 до ${N}, това са ${by[2]} пъти.` : null,
        `Общо: ${by.filter((x, i) => x || i < 2).join(' + ')} = ${ans}.`, `Отговор: ${ans}.`].filter(Boolean), meta: { kind, d, N } });
  }
  // the largest or smallest three-digit number with different digits and digit sum s
  const s = between(rng, 6, 24), big = kind === 'largest';
  const all = [];
  for (let x = 100; x <= 999; x++) { const g = digitsOf(x); if (new Set(g).size === 3 && g[0] + g[1] + g[2] === s) all.push(x); }
  if (!all.length) return null;
  const ans = big ? all[all.length - 1] : all[0], [h, t, u] = digitsOf(ans);
  return numberItem({ key: `dig:${kind}:${s}`, answer: ans, hint: big ? 'Сложи на първото място възможно най-голямата цифра.' : 'Сложи на първото място възможно най-малката цифра.',
    question: `Кое е най-${big ? 'голямото' : 'малкото'} трицифрено число с различни цифри, на което сборът на цифрите е ${s}?`,
    solution: big ? [`За да е числото най-голямо, на първото място слагаме най-голямата възможна цифра: ${h}.`,
      h < Math.min(9, s) ? 'С по-голяма не става: другите две цифри трябва да са различни помежду си и от нея.' : null,
      `Остават ${s - h} за другите две цифри. На второто място най-голямата възможна: ${t}, на третото ${u}.`, `Проверка: ${h} + ${t} + ${u} = ${s}, цифрите са различни ✔`, `Отговор: ${ans}.`].filter(Boolean)
      : [`За да е числото най-малко, на първото място слагаме най-малката възможна цифра: ${h}.`,
        h > 1 ? `С по-малка не става: другите две цифри са различни и дават най-много 9 + 8 = 17.` : null,
        `Остават ${s - h} за другите две цифри. На второто място най-малката възможна: ${t}, на третото ${u}.`, `Проверка: ${h} + ${t} + ${u} = ${s}, цифрите са различни ✔`, `Отговор: ${ans}.`].filter(Boolean),
    meta: { kind, s } });
}
