/*! TeachMe — Математика · grade IV modes for the existing games: big numbers, Roman numerals, circle, degrees, solids, area · PolyForm Noncommercial 1.0.0 */
// G4 = {gameId: {skillId: (ctx) => item}}; games/index.js adds these modes to the games with the same id.
// Number ranges come from the skills' params (curriculum/grade-4.yaml), as everywhere else.
import { operands, calc, fmt, num, SYM } from '../arith.js';
import { circleFig, protractor, angleDeg, solid, shape, figure, gridPoly } from '../draw.js';
import { choice, forSkills, numberItem, P, distinctNums, uniq } from './util.js';
import { quick, hiddenItem, hunt, calcLine, tf, pickTF, tfCalc, columnBoard } from './calc.js';
import { compareItem } from './numbers.js';
import { withUnit } from '../text.js';

// --- numbers in words ---------------------------------------------------------------------------------------------
const ONE = { n: 'едно', f: 'една', m: 'един' }, TWO = { n: 'две', f: 'две', m: 'два' };
const UNITS = ['', '', '', 'три', 'четири', 'пет', 'шест', 'седем', 'осем', 'девет'];
const TEENS = ['десет', 'единадесет', 'дванадесет', 'тринадесет', 'четиринадесет', 'петнадесет', 'шестнадесет', 'седемнадесет', 'осемнадесет', 'деветнадесет'];
const TENS = ['', '', 'двадесет', 'тридесет', 'четиридесет', 'петдесет', 'шестдесет', 'седемдесет', 'осемдесет', 'деветдесет'];
const HUNDREDS = ['', 'сто', 'двеста', 'триста', 'четиристотин', 'петстотин', 'шестстотин', 'седемстотин', 'осемстотин', 'деветстотин'];
const unitWord = (u, g) => (u === 1 ? ONE[g] : u === 2 ? TWO[g] : UNITS[u]);

/** The words of 1..999 as parts: 325 → ['триста', 'двадесет', 'пет']; g: the gender of what is counted (n, f, m). */
function groupParts(n, g) {
  const h = Math.floor(n / 100), r = n % 100, out = [];
  if (h) out.push(HUNDREDS[h]);
  if (r >= 10 && r < 20) out.push(TEENS[r - 10]);
  else {
    if (r >= 20) out.push(TENS[Math.floor(r / 10)]);
    if (r % 10) out.push(unitWord(r % 10, g));
  }
  return out;
}
/** "и" before the last part: ['триста', 'двадесет', 'пет'] → 'триста двадесет и пет'. */
const joinParts = (ps) => (ps.length > 1 ? `${ps.slice(0, -1).join(' ')} и ${ps[ps.length - 1]}` : ps[0] || '');

/**
 * A number from 1 to 1 000 000 in words, as Bulgarian reads an abstract number: 25 304 → „двадесет и пет хиляди
 * триста и четири“, 2 005 000 → „два милиона и пет хиляди“. "и" stands before the last part of each group, and before
 * the last group when that group is one word.
 */
export function numberWords(n) {
  if (n === 0) return 'нула';
  const mil = Math.floor(n / 1e6), th = Math.floor((n % 1e6) / 1000), un = n % 1000;
  const groups = [];
  if (mil) groups.push(mil === 1 ? ['един милион'] : [...groupParts(mil, 'm').slice(0, -1), `${groupParts(mil, 'm').slice(-1)[0]} милиона`]);
  if (th) groups.push(th === 1 ? ['хиляда'] : [...groupParts(th, 'f').slice(0, -1), `${groupParts(th, 'f').slice(-1)[0]} хиляди`]);
  if (un) groups.push(groupParts(un, 'n'));
  const words = groups.map((g, i) => (i === groups.length - 1 && g.length === 1 && groups.length > 1 ? `и ${g[0]}` : joinParts(g)));
  return words.join(' ');
}

// --- Roman numerals ---------------------------------------------------------------------------------------------
const ROMAN = [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export function toRoman(n) {
  let s = '';
  for (const [v, r] of ROMAN) while (n >= v) { s += r; n -= v; }
  return s;
}
/** The numbers the programme names: 1 to 20, 50 and 100. */
const ROMAN_NUMS = [...Array.from({ length: 20 }, (_, i) => i + 1), 50, 100];
const romanWhy = (n) => {
  const r = toRoman(n);
  if (n === 4 || n === 9 || n === 14 || n === 19) return `${r}: I пред V или X значи „едно по-малко“, затова ${r} = ${n}.`;
  return `${r} = ${n}: I = 1, V = 5, X = 10, L = 50, C = 100.`;
};

function romanBuild(ctx) {
  const rng = ctx.rng, n = rng.pick(ROMAN_NUMS);
  if (rng.chance(0.55)) {
    return numberItem(ctx, { answer: n, question: 'Кое число е записано с римски цифри?', display: `${toRoman(n)} = _`, key: `rom:read:${n}`, explain: romanWhy(n) });
  }
  const near = uniq([n + 1, n - 1, n + 5, n - 5, n + 10].filter((x) => ROMAN_NUMS.includes(x) && x !== n));
  const special = { 4: 'IIII', 9: 'VIIII', 6: 'IV', 11: 'IX', 50: 'C', 100: 'L' }[n];
  const wrongs = uniq([...rng.shuffle(near).slice(0, 2).map(toRoman), special, n >= 50 ? 'X' : null].filter(Boolean)).slice(0, 3);
  return choice(rng, toRoman(n), wrongs.filter((w) => w !== toRoman(n)), { question: `Как се пише ${n} с римски цифри?`, key: `rom:write:${n}`, explain: romanWhy(n) });
}
function romanCompare(ctx) {
  const [a, b] = ctx.rng.sample(ROMAN_NUMS.filter((x) => x <= 20), 2);
  return compareItem(ctx, toRoman(a), toRoman(b), a, b, `rom:${a}:${b}`, `${toRoman(a)} = ${a}, ${toRoman(b)} = ${b}.`);
}
function romanTF(ctx) {
  const rng = ctx.rng, n = rng.pick(ROMAN_NUMS), ok = rng.chance(0.5);
  const shown = ok ? n : rng.pick([n + 1, n - 1, n === 4 ? 6 : n === 6 ? 4 : n === 9 ? 11 : n === 11 ? 9 : n + 2].filter((x) => x > 0 && x !== n));
  return tf(ctx, `${toRoman(n)} = ${shown}`, ok, { explain: romanWhy(n) });
}
function romanOrder(ctx) {
  const xs = ctx.rng.sample(ROMAN_NUMS, 4), answer = xs.slice().sort((a, b) => a - b).map(toRoman);
  return { kind: 'order', question: 'Подреди от най-малкото до най-голямото число.', items: ctx.rng.shuffle(answer.slice()), answer,
    key: `rom:ord:${answer.join(',')}`, explain: xs.slice().sort((a, b) => a - b).map((x) => `${toRoman(x)} = ${x}`).join(', ') };
}

// --- big numbers -------------------------------------------------------------------------------------------------
const PLACES = ['единиците', 'десетиците', 'стотиците', 'хилядите', 'десетохилядите', 'стохилядите'];
const digitAt = (n, k) => Math.floor(n / 10 ** k) % 10;
/** A number of 4 to 6 digits, often with zeros inside (the hard ones to read and write). */
function bigNumber(ctx, { zeros = 0.45 } = {}) {
  const rng = ctx.rng, max = Math.min(P(ctx).max || 1e6, 999999), d = 4 + rng.int(String(max).length - 3);
  let s = String(1 + rng.int(9));
  for (let i = 1; i < d; i++) s += rng.chance(zeros) ? '0' : String(rng.int(10));
  const n = Number(s);
  return n > max ? Math.floor(n / 10) : n;
}
/** Wrong numbers that a child writes for n: a digit moved, a zero lost or added, two digits swapped. */
function misreads(rng, n) {
  const s = String(n), out = new Set();
  const z = s.indexOf('0', 1);
  if (z > 0) out.add(Number(s.slice(0, z) + s.slice(z + 1)));
  if (s.length < 6) out.add(Number(s.slice(0, 1) + '0' + s.slice(1)));
  for (let i = 0; i < s.length - 1; i++) if (s[i] !== s[i + 1]) out.add(Number(s.slice(0, i) + s[i + 1] + s[i] + s.slice(i + 2)));
  out.add(n * 10 <= 999999 ? n * 10 : Math.floor(n / 10));
  out.delete(n);
  return rng.shuffle([...out].filter((x) => x >= 1000));
}

function bigWords(ctx) {
  const rng = ctx.rng, n = bigNumber(ctx);
  if (rng.chance(0.5)) {
    const wrongs = misreads(rng, n).slice(0, 2);
    if (wrongs.length < 2) return null;
    return choice(rng, num(n), wrongs.map(num), { question: 'Кое число е написано с думи?', display: numberWords(n), key: `big:w2n:${n}`,
      explain: `${numberWords(n)} = ${num(n)}` });
  }
  const wrongs = misreads(rng, n).slice(0, 2).map(numberWords);
  if (wrongs.length < 2) return null;
  return choice(rng, numberWords(n), wrongs, { question: 'Как се чете числото?', display: num(n), key: `big:n2w:${n}`, optionStyle: 'sentence',
    explain: `${num(n)} — ${numberWords(n)}.` });
}
function bigSequence(ctx) {
  const rng = ctx.rng, step = rng.pick([1, 10, 100, 1000, 10000]), back = rng.chance(0.4);
  // land on a round number on the way, where counting is hardest: 9 998, 9 999, 10 000
  const round = step * 10 * (1 + rng.int(Math.max(1, Math.floor(99999 / step))));
  const k = rng.int(3), start = back ? round + step * (1 + k) : round - step * (3 - k);
  const seq = [0, 1, 2].map((i) => start + (back ? -1 : 1) * i * step), ans = start + (back ? -3 : 3) * step;
  if (ans < 0 || Math.max(...seq, ans) > (P(ctx).max || 1e6)) return null;
  return numberItem(ctx, { answer: ans, question: back ? 'Брой назад. Кое е следващото число?' : 'Брой напред. Кое е следващото число?',
    display: `${seq.map(num).join(', ')}, _`, key: `big:seq:${start}:${step}:${back}`, explain: `Всяко следващо число е с ${num(step)} ${back ? 'по-малко' : 'повече'}: ${num(ans)}.`,
    hint: { a: seq[2], op: back ? '-' : '+', b: step } });
}
function bigNeighbours(ctx) {
  const rng = ctx.rng, unit = rng.pick([1000, 10000, 100000]), r = unit * (1 + rng.int(9)), ok = rng.chance(0.5), kind = rng.int(3);
  if (kind === 0) {
    const shown = ok ? r : rng.pick([r - 10, r + 1, r - 1000 + 1].filter((x) => x !== r));
    return tf(ctx, `След ${num(r - 1)} идва ${num(shown)}.`, ok, { explain: `${num(r - 1)} + 1 = ${num(r)}` });
  }
  if (kind === 1) {
    const shown = ok ? r - 1 : rng.pick([r - 10, r - 101, r + 1]);
    return tf(ctx, `Преди ${num(r)} е ${num(shown)}.`, ok, { explain: `${num(r)} − 1 = ${num(r - 1)}` });
  }
  const [word, size] = rng.pick([['десетохиляди', 10000], ['хиляди', 1000], ['стохиляди', 100000]]);
  const k = 1 + rng.int(9), n = k * size, say = ok ? k : rng.pick([k * 10, k + 1, Math.max(1, k - 1)].filter((x) => x !== k));
  return tf(ctx, `${num(n)} = ${say} ${word}`, ok, { explain: `${num(n)} = ${k} ${word}` });
}
function bigOrder(ctx) {
  const rng = ctx.rng, base = bigNumber(ctx, { zeros: 0.2 }), xs = uniq([base, ...misreads(rng, base)]).filter((x) => x <= (P(ctx).max || 1e6)).slice(0, 4);
  if (xs.length < 4) return null;
  const up = rng.chance(0.6), answer = xs.slice().sort((a, b) => (up ? a - b : b - a)).map(num);
  return { kind: 'order', question: up ? 'Подреди от най-малкото до най-голямото.' : 'Подреди от най-голямото до най-малкото.', items: rng.shuffle(answer.slice()), answer,
    key: `big:ord:${answer.join(',')}`, explain: `${answer.join(up ? ' < ' : ' > ')}. Числото с повече цифри е по-голямо; при еднакъв брой цифри гледаме отляво надясно.` };
}
function bigDigitsSort(ctx) {
  const rng = ctx.rng, bins = ['четирицифрени', 'петцифрени', 'шестцифрени'], cards = [];
  for (let d = 4; d <= 6; d++) for (let i = 0; i < 2; i++) cards.push({ text: num(10 ** (d - 1) + rng.int(9 * 10 ** (d - 1))), bin: d - 4 });
  if (new Set(cards.map((c) => c.text)).size !== cards.length) return null;
  return { kind: 'sort', question: 'Колко цифри има числото? Подреди в кутиите.', bins, cards: rng.shuffle(cards), key: `big:dig:${cards.map((c) => c.text).join(',')}`,
    explain: 'Броим цифрите. Интервалът след хилядите помага: 45 302 има 5 цифри.' };
}

// --- classes and places -------------------------------------------------------------------------------------------
const expanded = (n) => String(n).split('').map((d, i, a) => Number(d) * 10 ** (a.length - 1 - i)).filter((x) => x);
function classDigit(ctx) {
  const rng = ctx.rng, n = bigNumber(ctx, { zeros: 0.25 }), k = rng.int(String(n).length), d = digitAt(n, k);
  const wrongs = uniq([0, 1, 2, 3, 4, 5].filter((j) => j !== k && j < String(n).length).map((j) => digitAt(n, j)).filter((x) => x !== d));
  return numberItem(ctx, { answer: d, question: `Коя цифра е в реда на ${PLACES[k]} в числото ${num(n)}?`, key: `cls:dig:${n}:${k}`,
    explain: `${num(n)} = ${expanded(n).map(num).join(' + ')}. В реда на ${PLACES[k]} е ${d}.`, extraHints: Object.fromEntries(wrongs.map((w) => [w, 'Броим редовете отдясно наляво: единици, десетици, стотици, хиляди, десетохиляди, стохиляди.'])) });
}
function classExpanded(ctx) {
  const n = bigNumber(ctx), parts = expanded(n);
  if (parts.length < 2) return null;
  return numberItem(ctx, { answer: n, question: 'Кое число е това?', display: `${parts.map(num).join(' + ')} = _`, key: `cls:exp:${n}`,
    explain: `${parts.map(num).join(' + ')} = ${num(n)}`, extraHints: Object.fromEntries(misreads(ctx.rng, n).slice(0, 3).map((w) => [w, 'Внимавай за нулите: всеки ред, в който няма нищо, пишем 0.'])) });
}
function classHidden(ctx) {
  const n = bigNumber(ctx), parts = expanded(n);
  if (parts.length < 3) return null;
  const k = ctx.rng.int(parts.length), shown = parts.map((x, i) => (i === k ? '_' : num(x)));
  return numberItem(ctx, { answer: parts[k], question: 'Кое число е скрито?', display: `${num(n)} = ${shown.join(' + ')}`, key: `cls:hid:${n}:${k}`,
    explain: `${num(n)} = ${parts.map(num).join(' + ')}`, extraHints: { [parts[k] / 10]: 'Провери в кой ред е цифрата.', [parts[k] * 10]: 'Провери в кой ред е цифрата.' } });
}
function classTF(ctx) {
  const rng = ctx.rng, n = bigNumber(ctx, { zeros: 0.2 }), len = String(n).length, k = rng.int(len), ok = rng.chance(0.5);
  const j = ok ? k : rng.pick([...Array(len).keys()].filter((x) => x !== k && digitAt(n, x) !== digitAt(n, k)));
  if (j == null) return null;
  return tf(ctx, `В числото ${num(n)} цифрата ${digitAt(n, k)} е в реда на ${PLACES[j]}.`, ok, { explain: `${num(n)} = ${expanded(n).map(num).join(' + ')}` });
}

// --- compare ---------------------------------------------------------------------------------------------------------
function bigPair(ctx) {
  const rng = ctx.rng, a = bigNumber(ctx, { zeros: 0.2 });
  const b = rng.chance(0.1) ? a : rng.chance(0.75) ? (misreads(rng, a)[0] ?? a + 1000) : bigNumber(ctx, { zeros: 0.2 });
  return [a, Math.min(b, P(ctx).max || 1e6)];
}
const CMP_WHY = 'Повече цифри — по-голямо число. При еднакъв брой цифри сравняваме отляво надясно.';
function bigCompare(ctx) {
  const [a, b] = bigPair(ctx);
  return compareItem(ctx, num(a), num(b), a, b, `big:${a}:${b}`, `${num(a)} ${a > b ? '>' : a < b ? '<' : '='} ${num(b)}. ${CMP_WHY}`);
}
function bigCompareTF(ctx) {
  const [a, b] = bigPair(ctx), rel = ctx.rng.pick(['>', '<']), ok = rel === '>' ? a > b : a < b;
  if (a === b) return null;
  return tf(ctx, `${num(a)} ${rel} ${num(b)}`, ok, { explain: `${num(a)} ${a > b ? '>' : '<'} ${num(b)}. ${CMP_WHY}` });
}
function bigSortAround(ctx) {
  const rng = ctx.rng, T = (1 + rng.int(9)) * rng.pick([10000, 100000]);
  const xs = uniq([T + rng.int(T / 10), T - 1 - rng.int(T / 10), T + 10 ** (String(T).length - 2), T - 10, ...misreads(rng, T + 1 + rng.int(999))]).filter((x) => x !== T && x > 0 && x < 1e6);
  const cards = rng.shuffle(xs).slice(0, 6).map((x) => ({ text: num(x), bin: x < T ? 0 : 1 }));
  if (!cards.some((c) => c.bin === 0) || !cards.some((c) => c.bin === 1)) return null;
  return { kind: 'sort', question: 'Подреди числата в кутиите.', bins: [`по-малки от ${num(T)}`, `по-големи от ${num(T)}`], cards, key: `big:around:${T}:${cards.map((c) => c.text).join(',')}`,
    explain: CMP_WHY };
}

// --- circle ---------------------------------------------------------------------------------------------------------
function circleName(ctx) {
  const rng = ctx.rng, r = 2 + rng.int(3), kind = rng.int(3);
  if (kind === 0) {
    const disc = rng.chance(0.5);
    return choice(rng, disc ? 'кръг' : 'окръжност', [disc ? 'окръжност' : 'кръг', 'квадрат'], { question: 'Каква е фигурата?', figure: circleFig(r, { disc, radius: false, gridOn: false }),
      key: `cir:name:${disc}:${r}`, explain: disc ? 'Кръгът е цялата част, оградена от окръжността.' : 'Окръжността е само линията — затворена крива линия.' });
  }
  if (kind === 1) {
    const chord = rng.chance(0.5), a = rng.pick([0, 90, 180, 270, 30, 135]);
    return choice(rng, chord ? 'не е радиус' : 'радиус', [chord ? 'радиус' : 'не е радиус'], { question: 'Отсечката, отбелязана с цвят, радиус ли е?',
      figure: circleFig(r, { radius: !chord, chord, angleDeg: a, gridOn: false }), key: `cir:rad:${chord}:${a}:${r}`,
      explain: chord ? 'Радиусът започва от центъра O. Тази отсечка не минава през O.' : 'Отсечката OA свързва центъра O с точка от окръжността: тя е радиус.' });
  }
  return choice(rng, 'O', ['A', 'няма център'], { question: 'Коя точка е центърът на окръжността?', figure: circleFig(r, { angleDeg: rng.pick([0, 45, 90, 180]), gridOn: false }),
    key: `cir:centre:${r}`, explain: 'Центърът е точката в средата, на еднакво разстояние от всички точки на окръжността: O.' });
}
function circleTF(ctx) {
  const r = 2 + ctx.rng.int(3);
  return pickTF(ctx, [
    ['Всички радиуси на една окръжност са равни.', true, 'Всяка точка на окръжността е на еднакво разстояние от центъра.'],
    ['Радиусът свързва две точки от окръжността.', false, 'Радиусът свързва центъра с точка от окръжността.'],
    ['Центърът на окръжността лежи на самата окръжност.', false, 'Центърът е вътре, в средата.'],
    ['Окръжността е затворена крива линия.', true, 'Тя няма начало и край и не е права.'],
    ['Окръжност чертаем с пергел.', true, 'Забождаме пергела в центъра и го завъртаме.'],
    ['Отсечката OA е радиус на окръжността.', true, 'O е центърът, A е на окръжността.', circleFig(r, { angleDeg: ctx.rng.pick([0, 90, 180]), gridOn: false })],
    ['Отсечката, отбелязана с цвят, е радиус.', false, 'Тя не започва от центъра O.', circleFig(r, { radius: false, chord: true, angleDeg: ctx.rng.pick([0, 60, 200]), gridOn: false })],
  ]);
}
function circleRadius(ctx) {
  const rng = ctx.rng, r = 2 + rng.int(5), a = rng.pick([0, 90, 180, 270]);
  return numberItem(ctx, { answer: r, unit: 'см', question: 'Всяко квадратче е 1 см. Колко сантиметра е радиусът OA?', figure: circleFig(r, { angleDeg: a }), key: `cir:len:${r}:${a}`,
    explain: `От центъра O до точката A има ${r} квадратчета: r = ${r} см.`, extraHints: { [2 * r]: 'Радиусът е от центъра до окръжността, а не през цялата окръжност.' } });
}

// --- degrees and the protractor -------------------------------------------------------------------------------------
const KIND_OF = (d) => (d < 90 ? 'остър ъгъл' : d === 90 ? 'прав ъгъл' : 'тъп ъгъл');
const DEG_WHY = 'Правият ъгъл е 90°. По-малкият е остър, по-големият (до 180°) е тъп.';
const someDeg = (rng) => rng.pick([90, 5 * (2 + rng.int(16)), 5 * (19 + rng.int(16))]);
function degSort(ctx) {
  const rng = ctx.rng, ds = uniq([90, 5 * (2 + rng.int(16)), 5 * (2 + rng.int(16)), 5 * (19 + rng.int(16)), 5 * (19 + rng.int(16)), someDeg(rng)]);
  const bins = ['остър ъгъл', 'прав ъгъл', 'тъп ъгъл'], cards = ds.map((d) => ({ text: `${d}°`, bin: bins.indexOf(KIND_OF(d)) }));
  if (bins.some((_, i) => !cards.some((c) => c.bin === i))) return null;
  return { kind: 'sort', question: 'Какъв е ъгълът? Подреди в кутиите.', bins, cards: rng.shuffle(cards), key: `deg:sort:${ds.sort((a, b) => a - b).join(',')}`, explain: DEG_WHY };
}
function degTF(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.25)) {
    return pickTF(ctx, [
      ['Правият ъгъл е 90°.', true, 'Да: прав ъгъл = 90°.'], ['Правият ъгъл е 100°.', false, 'Правият ъгъл е 90°.'],
      ['Градусът е мярка за ъгъл.', true, 'Големината на ъгъла мерим в градуси (°).'], ['Градусът е мярка за време.', false, 'Градусът е мярка за ъгъл.'],
      ['Два прави ъгъла заедно са 180°.', true, '90° + 90° = 180°.'],
    ]);
  }
  const d = someDeg(rng), say = rng.pick(['остър ъгъл', 'прав ъгъл', 'тъп ъгъл']);
  return tf(ctx, `Ъгъл от ${d}° е ${say}.`, KIND_OF(d) === say, { explain: `${d}° ${d < 90 ? '< 90°: остър' : d === 90 ? '= 90°: прав' : '> 90°: тъп'}.` });
}
function degShape(ctx) {
  const rng = ctx.rng, d = someDeg(rng), base = rng.pick([0, 0, 20, 90, 180 - d]);
  return choice(rng, KIND_OF(d), ['остър ъгъл', 'прав ъгъл', 'тъп ъгъл'].filter((x) => x !== KIND_OF(d)), { question: 'Какъв е ъгълът?', figure: angleDeg(d, base), key: `deg:shape:${d}:${base}`,
    explain: DEG_WHY });
}
function degCompare(ctx) {
  const rng = ctx.rng, a = someDeg(rng), b = rng.chance(0.15) ? a : someDeg(rng);
  return compareItem(ctx, `${a}°`, `${b}°`, a, b, `deg:${a}:${b}`, `${a}° ${a > b ? '>' : a < b ? '<' : '='} ${b}°`);
}
const PROT_WHY = (d) => `Едното рамо е на 0. Другото сочи ${d}. Броим от 0 по същата скала: ${d}°.`;
function protRead(ctx) {
  const rng = ctx.rng, d = 5 * (2 + rng.int(33));
  return numberItem(ctx, { answer: d, unit: '°', question: 'Колко градуса е ъгълът?', figure: protractor(d), key: `prot:read:${d}`, explain: PROT_WHY(d),
    extraHints: d !== 90 ? { [180 - d]: 'Чети по скалата, която започва от 0 при първото рамо.' } : null });
}
function protChoice(ctx) {
  const rng = ctx.rng, d = 10 * (1 + rng.int(17));
  if (d === 90) return null;
  return choice(rng, `${d}°`, uniq([`${180 - d}°`, `${d + 10}°`, `${d - 10}°`]).filter((x) => x !== `${d}°` && x !== '0°' && x !== '180°').slice(0, 2), {
    question: 'Колко градуса е ъгълът?', figure: protractor(d), key: `prot:ch:${d}`, explain: PROT_WHY(d) });
}
function protTF(ctx) {
  const rng = ctx.rng, d = 10 * (1 + rng.int(17)), ok = rng.chance(0.5), shown = ok ? d : rng.pick(d === 90 ? [80, 100] : [180 - d, d + 10]);
  return tf(ctx, `Ъгълът е ${shown}°.`, ok, { figure: protractor(d), explain: PROT_WHY(d) });
}

// --- solids -----------------------------------------------------------------------------------------------------------
const SOLID = { cube: 'куб', box: 'правоъгълен паралелепипед', cylinder: 'цилиндър', pyramid: 'пирамида', cone: 'конус', sphere: 'кълбо' };
const ROLLS = { cube: false, box: false, pyramid: false, cylinder: true, cone: true, sphere: true };
const THINGS = [['зар', 'cube'], ['кубче лед', 'cube'], ['кутия за обувки', 'box'], ['тухла', 'box'], ['консерва', 'cylinder'], ['чаша без дръжка', 'cylinder'],
  ['фунийка за сладолед', 'cone'], ['шапка на клоун', 'cone'], ['топка', 'sphere'], ['портокал', 'sphere'], ['пирамидите в Египет', 'pyramid'], ['палатка с квадратно дъно', 'pyramid']];
const solidFig = (k, rng) => solid(k, k === 'box' ? { w: 0.8 + 0.5 * rng.next(), h: 0.7 + 0.6 * rng.next() } : {});
function solidName(ctx) {
  const rng = ctx.rng, k = rng.pick(Object.keys(SOLID));
  if (rng.chance(0.35)) {
    const [thing, kk] = rng.pick(THINGS);
    return choice(rng, SOLID[kk], rng.sample(Object.values(SOLID).filter((x) => x !== SOLID[kk]), 2), { question: `Каква форма има ${thing}?`, key: `sol:thing:${thing}`,
      explain: `${thing[0].toUpperCase() + thing.slice(1)} прилича на ${SOLID[kk]}.` });
  }
  return choice(rng, SOLID[k], rng.sample(Object.values(SOLID).filter((x) => x !== SOLID[k]), 2), { question: 'Какво е това тяло?', figure: solidFig(k, rng),
    key: `sol:name:${k}:${rng.int(50)}`, explain: `Това е ${SOLID[k]}.` });
}
function solidSort(ctx) {
  const rng = ctx.rng, ks = rng.shuffle(Object.keys(SOLID)).slice(0, 5), letters = 'АБВГД';
  const cards = ks.map((k, i) => ({ text: letters[i], figure: solidFig(k, rng), bin: ROLLS[k] ? 0 : 1 }));
  if (!cards.some((c) => c.bin === 0) || !cards.some((c) => c.bin === 1)) return null;
  return { kind: 'sort', question: 'Кое тяло може да се търкаля? Подреди в кутиите.', bins: ['търкаля се', 'не се търкаля'], cards, key: `sol:roll:${ks.join(',')}`,
    explain: 'Цилиндърът, конусът и кълбото имат извита повърхност и се търкалят. Кубът, паралелепипедът и пирамидата — не.' };
}
function solidTF(ctx) {
  const rng = ctx.rng, k = rng.pick(Object.keys(SOLID)), ok = rng.chance(0.5), say = ok ? k : rng.pick(Object.keys(SOLID).filter((x) => x !== k));
  return tf(ctx, `Това е ${SOLID[say]}.`, ok, { figure: solidFig(k, rng), explain: `Това е ${SOLID[k]}.` });
}

const PARTS = { cube: { стени: 6, ръба: 12, върха: 8 }, box: { стени: 6, ръба: 12, върха: 8 } };
const PART_WHY = 'Кубът и правоъгълният паралелепипед имат по 6 стени, 12 ръба и 8 върха.';
function partsCount(ctx) {
  const rng = ctx.rng, k = rng.pick(['cube', 'box']), what = rng.pick(['стени', 'ръба', 'върха']);
  return numberItem(ctx, { answer: PARTS[k][what], question: `Колко ${what} има ${k === 'cube' ? 'кубът' : 'правоъгълният паралелепипед'}?`, figure: solidFig(k, rng),
    key: `part:n:${k}:${what}:${rng.int(20)}`, explain: PART_WHY,
    extraHints: { 4: 'Брой и тези отзад (с прекъсната линия).', 9: 'Брой и тези отзад (с прекъсната линия).', 3: 'Брой и тези отзад (с прекъсната линия).' } });
}
function partsName(ctx) {
  const rng = ctx.rng, k = rng.pick(['cube', 'box']), m = rng.pick(['face', 'edge', 'vertex']), name = { face: 'стена', edge: 'ръб', vertex: 'връх' };
  return choice(rng, name[m], Object.values(name).filter((x) => x !== name[m]), { question: 'Какво е отбелязано с цвят?', figure: solid(k, { mark: { [m]: true } }),
    key: `part:name:${k}:${m}`, explain: 'Стената е плоска част, ръбът е отсечка между две стени, върхът е точка, в която се срещат ръбовете.' });
}
function partsTF(ctx) {
  const rng = ctx.rng, k = rng.pick(['cube', 'box']), what = rng.pick(['стени', 'ръба', 'върха']), ok = rng.chance(0.5);
  const n = ok ? PARTS[k][what] : rng.pick([4, 6, 8, 12].filter((x) => x !== PARTS[k][what]));
  const who = k === 'cube' ? 'Кубът' : 'Правоъгълният паралелепипед';
  if (rng.chance(0.2)) return pickTF(ctx, [['Всички стени на куба са квадрати.', true, 'Кубът има 6 еднакви квадратни стени.'], ['Ръбът е плоска част от тялото.', false, 'Плоската част е стена; ръбът е отсечка.'],
    ['Всички стени на правоъгълния паралелепипед са правоъгълници.', true, 'Да, 6 стени — правоъгълници.']]);
  return tf(ctx, `${who} има ${n} ${n === 6 && what === 'стени' ? 'стени' : what}.`, ok, { figure: solidFig(k, rng), explain: PART_WHY });
}
function partsHunt(ctx) {
  const rng = ctx.rng, facts = [['Кубът има 6 стени.', 'Кубът има 4 стени.'], ['Кубът има 12 ръба.', 'Кубът има 8 ръба.'], ['Кубът има 8 върха.', 'Кубът има 6 върха.'],
    ['Паралелепипедът има 6 стени.', 'Паралелепипедът има 8 стени.'], ['Паралелепипедът има 12 ръба.', 'Паралелепипедът има 10 ръба.'], ['Паралелепипедът има 8 върха.', 'Паралелепипедът има 12 върха.']];
  return hunt(ctx, () => { const [t, w] = rng.pick(facts); return { text: t, wrong: w }; }, 3);
}

// --- area ---------------------------------------------------------------------------------------------------------------
const AREA_WHY = (a, b, u = 'см') => `Лице = дължина · широчина = ${a} · ${b} = ${a * b} кв. ${u}.`;
function rectSides(ctx, maxArea = P(ctx).max || 1000) {
  const rng = ctx.rng;
  for (let t = 0; t < 30; t++) {
    const a = 2 + rng.int(rng.chance(0.6) ? 10 : 40), b = 2 + rng.int(rng.chance(0.6) ? 8 : 25);
    if (a !== b && a * b <= maxArea) return [Math.max(a, b), Math.min(a, b)];
  }
  return null;
}
function areaFigure(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.35)) {   // count the squares on squared paper
    const w = 2 + rng.int(7), h = 2 + rng.int(4);
    return numberItem(ctx, { answer: w * h, unit: 'кв. см', question: 'Всяко квадратче е 1 кв. см. Колко е лицето на правоъгълника?',
      figure: gridPoly([[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]], { cols: w + 2, rows: h + 2 }), key: `area:grid:${w}:${h}`,
      explain: `${h} реда по ${w} квадратчета: ${w} · ${h} = ${w * h} кв. см.`, hint: { areaWrong: 2 * (w + h), a: w, op: '*', b: h } });
  }
  const s = rectSides(ctx);
  if (!s) return null;
  const [a, b] = s, sq = rng.chance(0.2), x = sq ? b : a;
  return numberItem(ctx, { answer: x * b, unit: 'кв. см', question: `Намери лицето на ${sq ? 'квадрата' : 'правоъгълника'}.`,
    figure: figure([[0, 0], [x, 0], [x, b], [0, b]], { labels: [`${x} см`, `${b} см`, '', ''], rightAngles: true }), key: `area:fig:${x}:${b}`,
    explain: AREA_WHY(x, b), hint: { areaWrong: 2 * (x + b), a: x, op: '*', b } });
}
function areaTF(ctx) {
  const s = rectSides(ctx);
  if (!s) return null;
  const [a, b] = s, ok = ctx.rng.chance(0.5), shown = ok ? a * b : ctx.rng.pick([2 * (a + b), a + b, a * b + 10].filter((x) => x !== a * b));
  return tf(ctx, `Правоъгълник ${a} см на ${b} см има лице ${shown} кв. см.`, ok, { explain: AREA_WHY(a, b) });
}
function areaHunt(ctx) {
  return hunt(ctx, () => {
    const s = rectSides(ctx, 400);
    if (!s) return null;
    const [a, b] = s, area = ctx.rng.chance(0.6);
    return area ? { text: `${a} см и ${b} см: S = ${a * b} кв. см`, wrong: `${a} см и ${b} см: S = ${2 * (a + b)} кв. см` }
      : { text: `${a} см и ${b} см: P = ${2 * (a + b)} см`, wrong: `${a} см и ${b} см: P = ${a * b} см` };
  }, 3);
}
function areaCompare(ctx) {
  const s1 = rectSides(ctx, 200), s2 = rectSides(ctx, 200);
  if (!s1 || !s2) return null;
  const [a, b] = s1, [c, d] = s2;
  return compareItem(ctx, `лицето на ${a} см × ${b} см`, `лицето на ${c} см × ${d} см`, a * b, c * d, `area:${a}:${b}:${c}:${d}`,
    `${a} · ${b} = ${a * b} кв. см, ${c} · ${d} = ${c * d} кв. см.`);
}

const AREA_UNITS = ['mm2', 'cm2', 'dm2', 'm2', 'dka', 'km2'];
/** Neighbouring area units: 1 кв. см = 100 кв. мм, 1 кв. дм = 100 кв. см, 1 кв. м = 100 кв. дм, 1 дка = 1000 кв. м, 1 кв. км = 1000 дка. */
function areaConversions(ctx) {
  const U = ctx.content.unit;
  return AREA_UNITS.slice(1).map((id, i) => ({ big: U[id], small: U[AREA_UNITS[i]], factor: U[id].base / U[AREA_UNITS[i]].base })).filter((c) => c.big && c.small);
}
function areaConvert(ctx) {
  const rng = ctx.rng, convs = areaConversions(ctx);
  if (!convs.length) return null;
  const c = rng.pick(convs), n = 1 + rng.int(rng.chance(0.7) ? 9 : 99), up = rng.chance(0.3);
  const ans = up ? n : n * c.factor;
  const display = up ? `${withUnit(n * c.factor, c.small)} = _ ${c.big.symbol}` : `${withUnit(n, c.big)} = _ ${c.small.symbol}`;
  const wrong = up ? [n * 10, (n * c.factor) / 10] : [n * 10, n * (c.factor === 100 ? 1000 : 100)];
  return numberItem(ctx, { answer: ans, question: 'Превърни.', display, key: `aunit:${c.big.id}:${n}:${up}`, explain: `${withUnit(1, c.big)} = ${withUnit(c.factor, c.small)}.`,
    hint: { unitWrong: wrong.filter((x) => Number.isInteger(x) && x !== ans) } });
}
function areaUnitTF(ctx) {
  const rng = ctx.rng, convs = areaConversions(ctx);
  if (!convs.length) return null;
  const c = rng.pick(convs), ok = rng.chance(0.5), f = ok ? c.factor : rng.pick([10, 100, 1000].filter((x) => x !== c.factor));
  return tf(ctx, `${withUnit(1, c.big)} = ${withUnit(f, c.small)}`, ok, { explain: `${withUnit(1, c.big)} = ${withUnit(c.factor, c.small)}` });
}
const AREA_THINGS = [['тетрадка', 'кв. см'], ['пощенска марка', 'кв. см'], ['учебник', 'кв. см'], ['нокът', 'кв. мм'], ['копче', 'кв. мм'], ['стая', 'кв. м'], ['класна стая', 'кв. м'],
  ['двор', 'кв. м'], ['нива', 'дка'], ['лозе', 'дка'], ['град', 'кв. км'], ['държава', 'кв. км'], ['езеро', 'кв. км'], ['врата', 'кв. дм'], ['прозорец', 'кв. дм']];
function areaUnitSort(ctx) {
  const rng = ctx.rng, bins = ['кв. мм или кв. см', 'кв. дм или кв. м', 'дка или кв. км'];
  const binOf = (u) => (u === 'кв. мм' || u === 'кв. см' ? 0 : u === 'кв. дм' || u === 'кв. м' ? 1 : 2);
  const picks = rng.sample(AREA_THINGS, 6), cards = picks.map(([t, u]) => ({ text: t, bin: binOf(u) }));
  if (bins.some((_, i) => !cards.some((c) => c.bin === i))) return null;
  return { kind: 'sort', question: 'С какви мерни единици мерим лицето? Подреди в кутиите.', bins, cards, key: `aunit:sort:${picks.map((p) => p[0]).sort().join(',')}`,
    explain: 'Малки неща мерим в кв. мм и кв. см, стаи и дворове — в кв. м, ниви — в декари, градове и държави — в кв. км.' };
}
function areaUnitCompare(ctx) {
  const rng = ctx.rng, convs = areaConversions(ctx);
  if (!convs.length) return null;
  const c = rng.pick(convs.filter((x) => x.factor <= 100)), n = 1 + rng.int(9), exact = n * c.factor;
  const m = rng.pick([exact, exact + 10 * (1 + rng.int(5)), exact - 10 * (1 + rng.int(5)), n * 10].filter((x) => x > 0));
  const flip = rng.chance(0.5), L = withUnit(n, c.big), R = withUnit(m, c.small);
  return flip ? compareItem(ctx, R, L, m, exact, `aunit:${m}:${n}:${c.big.id}`, `${withUnit(1, c.big)} = ${withUnit(c.factor, c.small)}`)
    : compareItem(ctx, L, R, exact, m, `aunit:${n}:${m}:${c.big.id}`, `${withUnit(1, c.big)} = ${withUnit(c.factor, c.small)}`);
}

function sideFromArea(ctx) {
  const s = rectSides(ctx);
  if (!s) return null;
  const [a, b] = s, S = a * b;
  return numberItem(ctx, { answer: b, unit: 'см', question: `Лицето на правоъгълника е ${S} кв. см. Едната страна е ${a} см. Колко сантиметра е другата страна?`,
    figure: figure([[0, 0], [a, 0], [a, b], [0, b]], { labels: [`${a} см`, '?', '', ''], rightAngles: true }), key: `aside:${a}:${b}`,
    explain: `Лице = a · b, затова другата страна е ${S} : ${a} = ${b} см.`, hint: { a: S, op: '/', b: a, wrongOp: S - a } });
}
function sideHidden(ctx) {
  const s = rectSides(ctx);
  if (!s) return null;
  const [a, b] = s;
  return numberItem(ctx, { answer: b, question: 'Кое число е скрито?', display: `${a} см · _ см = ${a * b} кв. см`, key: `aside:hid:${a}:${b}`,
    explain: `${a * b} : ${a} = ${b}`, hint: { a: a * b, op: '/', b: a, wrongOp: a * b - a } });
}
function sideTF(ctx) {
  const s = rectSides(ctx);
  if (!s) return null;
  const [a, b] = s, ok = ctx.rng.chance(0.5), shown = ok ? b : ctx.rng.pick([b + 1, b - 1, a * b - a].filter((x) => x > 0 && x !== b));
  return tf(ctx, `Правоъгълник с лице ${a * b} кв. см и страна ${a} см има друга страна ${shown} см.`, ok, { explain: `${a * b} : ${a} = ${b}` });
}
function sideHunt(ctx) {
  return hunt(ctx, () => {
    const s = rectSides(ctx, 300);
    if (!s) return null;
    const [a, b] = s;
    return { text: `S = ${a * b} кв. см, a = ${a} см, b = ${a * b} : ${a} = ${b} см`, wrong: `S = ${a * b} кв. см, a = ${a} см, b = ${a * b} − ${a} = ${a * b - a} см` };
  }, 3);
}

/** Area or perimeter from a figure, for the word-problem skill of area and perimeter (sides in metres). */
function areaOrPerimeter(ctx) {
  const rng = ctx.rng, a = 5 + rng.int(60), b = 3 + rng.int(40);
  if (a === b) return null;
  const area = rng.chance(0.5), ans = area ? a * b : 2 * (a + b);
  return numberItem(ctx, { answer: ans, unit: area ? 'кв. м' : 'м', question: area ? 'Колко квадратни метра е лицето на градината?' : 'Колко метра ограда трябват около градината?',
    figure: figure([[0, 0], [a, 0], [a, b], [0, b]], { labels: [`${a} м`, `${b} м`, '', ''], rightAngles: true }), key: `ap:${area}:${a}:${b}`,
    explain: area ? `Лице: ${a} · ${b} = ${a * b} кв. м.` : `Обиколка: (${a} + ${b}) · 2 = ${2 * (a + b)} м.`, hint: { areaWrong: area ? 2 * (a + b) : a * b } });
}

// --- unknown subtrahend and divisor -------------------------------------------------------------------------------------
function unknownLine(ctx, op) {
  return () => {
    const [a, , b] = operands(ctx.skill, ctx.rng, ctx, [op]), c = calc([a, op, b]);
    const wrong = op === '-' ? a + c : a * c;
    return { text: `${num(a)} ${SYM[op]} x = ${num(c)}, x = ${num(b)}`, wrong: `${num(a)} ${SYM[op]} x = ${num(c)}, x = ${num(wrong)}` };
  };
}
function unknownTF(ctx, op) {
  const [a, , b] = operands(ctx.skill, ctx.rng, ctx, [op]), c = calc([a, op, b]), ok = ctx.rng.chance(0.5);
  const shown = ok ? b : op === '-' ? a + c : ctx.rng.pick([b + 1, a * c]);
  return tf(ctx, `Ако ${num(a)} ${SYM[op]} x = ${num(c)}, то x = ${num(shown)}.`, ok, { explain: `x = ${num(a)} ${SYM[op]} ${num(c)} = ${num(b)}` });
}

// --- calculations ---------------------------------------------------------------------------------------------------------
const ADDSUB4 = ['g4.num.addsub_big', 'g4.num.addsub_big_cross'];
const MULDIV4 = ['g4.num.mul_1digit_big', 'g4.num.div_1digit_big', 'g4.num.mul_2digit', 'g4.num.div_2digit'];
function column4(ctx) {
  let e;
  for (let t = 0; t < 40; t++) {
    e = operands(ctx.skill, ctx.rng, ctx);
    if (e[0] >= 1000 && e[2] >= (e[1] === '*' ? 2 : 100) && calc(e) >= 1000) break;
  }
  const [a, op, b] = e, ans = calc(e);
  return { kind: 'cells', question: 'Пресметни в колонка отдясно наляво.', board: columnBoard(a, op, b), answer: num(ans), key: `col4:${a}${op}${b}`,
    explain: `Пишем единици под единици, десетици под десетици … и смятаме отдясно наляво: ${fmt(e)} = ${num(ans)}.` };
}

export const G4 = {
  facts: { ...forSkills([...ADDSUB4, ...MULDIV4], quick) },
  hidden: {
    ...forSkills(ADDSUB4, (ctx) => hiddenItem(ctx)),
    ...forSkills(MULDIV4, (ctx) => hiddenItem(ctx, ctx.rng.pick([0, 2]))),
    'g4.num.unknown_subtrahend': (ctx) => hiddenItem(ctx, 1, operands(ctx.skill, ctx.rng, ctx, ['-'])),
    'g4.num.unknown_divisor': (ctx) => hiddenItem(ctx, 1, operands(ctx.skill, ctx.rng, ctx, ['/'])),
    'g4.num.classes': classHidden,
    'g4.meas.side_from_area': sideHidden,
  },
  bughunt: {
    ...forSkills([...ADDSUB4, ...MULDIV4], (ctx) => hunt(ctx, calcLine(ctx), 3)),
    'g4.num.unknown_subtrahend': (ctx) => hunt(ctx, unknownLine(ctx, '-'), 3),
    'g4.num.unknown_divisor': (ctx) => hunt(ctx, unknownLine(ctx, '/'), 3),
    'g4.geo.solid_parts': partsHunt,
    'g4.meas.area': areaHunt,
    'g4.meas.side_from_area': sideHunt,
  },
  column: forSkills([...ADDSUB4, 'g4.num.mul_1digit_big'], column4),
  truefalse: {
    ...forSkills([...ADDSUB4, ...MULDIV4], tfCalc),
    'g4.num.big': bigNeighbours,
    'g4.num.classes': classTF,
    'g4.num.compare_big': bigCompareTF,
    'g4.num.roman': romanTF,
    'g4.geo.circle': circleTF,
    'g4.num.unknown_subtrahend': (ctx) => unknownTF(ctx, '-'),
    'g4.num.unknown_divisor': (ctx) => unknownTF(ctx, '/'),
    'g4.geo.degree': degTF,
    'g4.geo.protractor': protTF,
    'g4.geo.solids': solidTF,
    'g4.geo.solid_parts': partsTF,
    'g4.meas.area': areaTF,
    'g4.meas.area_units': areaUnitTF,
    'g4.meas.side_from_area': sideTF,
  },
  build: {
    'g4.num.big': bigWords,
    'g4.num.classes': (ctx) => (ctx.rng.chance(0.5) ? classDigit(ctx) : classExpanded(ctx)),
    'g4.num.roman': romanBuild,
  },
  numline: { 'g4.num.big': bigSequence },
  compare: {
    'g4.num.compare_big': bigCompare,
    'g4.num.roman': romanCompare,
    'g4.geo.degree': degCompare,
    'g4.meas.area': areaCompare,
    'g4.meas.area_units': areaUnitCompare,
  },
  order: {
    'g4.num.big': bigOrder,
    'g4.num.compare_big': bigOrder,
    'g4.num.roman': romanOrder,
  },
  sorter: {
    'g4.num.big': bigDigitsSort,
    'g4.num.compare_big': bigSortAround,
    'g4.geo.degree': degSort,
    'g4.geo.solids': solidSort,
    'g4.meas.area_units': areaUnitSort,
  },
  shapes: {
    'g4.geo.circle': circleName,
    'g4.geo.degree': degShape,
    'g4.geo.protractor': protChoice,
    'g4.geo.solids': solidName,
    'g4.geo.solid_parts': (ctx) => (ctx.rng.chance(0.5) ? partsName(ctx) : partsCount(ctx)),
  },
  ruler: {
    'g4.geo.circle': circleRadius,
    'g4.geo.protractor': protRead,
  },
  perimeter: {
    'g4.meas.area': areaFigure,
    'g4.meas.side_from_area': sideFromArea,
    'g4.model.area_perimeter': areaOrPerimeter,
  },
  units: { 'g4.meas.area_units': areaConvert },
};

