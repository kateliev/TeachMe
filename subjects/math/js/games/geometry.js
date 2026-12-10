/*! TeachMe — Математика · geometry games: Фигури, Чертожна дъска, Линийка, Обиколка · PolyForm Noncommercial 1.0.0 */
import { shape, linear, angle, figure, trianglePts, ruler, gridPoly } from '../draw.js';
import { choice, forSkills, numberItem, P } from './util.js';

const L3 = ['A', 'B', 'C', 'D'];
/** Triangle points from its three sides (p0p1 = a, p1p2 = b, p2p0 = c). */
export function triFromSides(a, b, c) {
  const x = (a * a + c * c - b * b) / (2 * a);
  return [[0, 0], [a, 0], [x, -Math.sqrt(Math.max(0.01, c * c - x * x))]];
}
/** Side lengths of a triangle of a kind by sides. */
export function sidesOfKind(kind, rng) {
  for (let t = 0; t < 100; t++) {
    const a = 3 + rng.int(8);
    let s;
    if (kind === 'equilateral') s = [a, a, a];
    else if (kind === 'isosceles') { const b = 2 + rng.int(9); s = rng.shuffle([a, a, b]); if (b === a) continue; }
    else { s = [a, 3 + rng.int(8), 3 + rng.int(8)]; if (new Set(s).size < 3) continue; }
    const [x, y, z] = s.slice().sort((p, q) => p - q);
    if (x + y > z + 1) return s;
  }
  return [5, 5, 5];
}
const TRI_SIDES = { equilateral: 'равностранен', isosceles: 'равнобедрен', scalene: 'разностранен' };
const TRI_ANGLES = { right: 'правоъгълен', acute: 'остроъгълен', obtuse: 'тъпоъгълен' };

// --- Фигури ---------------------------------------------------------------------------------------------------
function nameShape(ctx, names) {
  const rng = ctx.rng, k = rng.pick(Object.keys(names));
  return choice(rng, names[k], Object.values(names).filter((x) => x !== names[k]), { question: 'Каква е фигурата?', figure: shape(k, rng), key: `shp:name:${k}:${rng.int(1e4)}`,
    explain: names.rectangle ? { triangle: 'Три страни и три върха — триъгълник.', square: 'Четири равни страни — квадрат.', circle: 'Кръгла, без върхове — кръг.', rectangle: 'Четири страни, срещуположните са равни — правоъгълник.' }[k]
      : `Това е ${names[k]}.` });
}

function countParts(ctx) {
  const rng = ctx.rng, k = rng.pick(['triangle', 'square', 'rectangle']), n = k === 'triangle' ? 3 : 4, what = rng.pick(['страни', 'върха']);
  return numberItem(ctx, { answer: n, question: `Колко ${what} има фигурата?`, figure: shape(k, rng), key: `shp:count:${k}:${what}:${rng.int(1e4)}`,
    explain: `${k === 'triangle' ? 'Триъгълникът' : k === 'square' ? 'Квадратът' : 'Правоъгълникът'} има ${n} страни и ${n} върха.` });
}

function triangleBySides(ctx) {
  const rng = ctx.rng, kind = rng.pick(Object.keys(TRI_SIDES)), s = sidesOfKind(kind, rng);
  return choice(rng, TRI_SIDES[kind] + ' триъгълник', Object.entries(TRI_SIDES).filter(([k]) => k !== kind).map(([, v]) => v + ' триъгълник'), {
    question: 'Какъв е триъгълникът според страните?', figure: figure(triFromSides(...s), { labels: s.map((x) => `${x} см`) }), key: `shp:tside:${s.join(',')}`,
    explain: `Страни ${s.join(' см, ')} см: ${kind === 'equilateral' ? 'трите са равни' : kind === 'isosceles' ? 'две са равни' : 'всички са различни'}.` });
}

function triangleByAngles(ctx) {
  const rng = ctx.rng, kind = rng.pick(Object.keys(TRI_ANGLES));
  return choice(rng, TRI_ANGLES[kind] + ' триъгълник', Object.entries(TRI_ANGLES).filter(([k]) => k !== kind).map(([, v]) => v + ' триъгълник'), {
    question: 'Какъв е триъгълникът според ъглите?', figure: figure(trianglePts(kind, rng), { rightAngles: true }), key: `shp:tang:${kind}:${rng.int(1e4)}`,
    explain: { right: 'Има прав ъгъл (отбелязан с квадратче).', acute: 'Трите ъгъла са остри.', obtuse: 'Единият ъгъл е тъп.' }[kind] });
}

function angleKind(ctx) {
  const rng = ctx.rng, kind = rng.pick(['right', 'acute', 'obtuse']), A = { right: 'прав ъгъл', acute: 'остър ъгъл', obtuse: 'тъп ъгъл' };
  return choice(rng, A[kind], Object.values(A).filter((x) => x !== A[kind]), { question: 'Какъв е ъгълът?', figure: angle(kind, rng).markup, key: `shp:ang:${kind}:${rng.int(1e4)}`,
    explain: kind === 'right' ? 'Като ъгъла на лист хартия: прав.' : kind === 'acute' ? 'По-малък от правия: остър.' : 'По-голям от правия: тъп.' });
}

function lineKind(ctx) {
  const rng = ctx.rng, kind = rng.pick(['line', 'ray', 'segment', 'curve']), N = { line: 'права линия', ray: 'лъч', segment: 'отсечка', curve: 'крива линия' };
  return choice(rng, N[kind], Object.values(N).filter((x) => x !== N[kind]), { question: 'Какво е начертано?', figure: linear(kind), key: `shp:line:${kind}`,
    explain: { line: 'Няма начало и край.', ray: 'Има начало, но няма край.', segment: 'Има начало и край.', curve: 'Линията не е права.' }[kind] });
}

function pickSegment(ctx) {
  const rng = ctx.rng, opts = ['отсечка', 'извита черта', 'кръг'];
  return choice(rng, 'отсечка', opts.slice(1), { question: 'Коя е отсечката?', optionFigures: [linear('segment'), linear('curve'), shape('circle', rng)], key: 'shp:pickseg',
    explain: 'Отсечката е права черта между две точки.' });
}

function squareIsRect(ctx) {
  const rng = ctx.rng, k = rng.pick(['square', 'rectangle']);
  const right = k === 'square' ? 'квадрат, и правоъгълник' : 'правоъгълник, но не квадрат';
  return choice(rng, right, [k === 'square' ? 'само квадрат, не правоъгълник' : 'квадрат', 'триъгълник'], { question: 'Каква е фигурата?', figure: shape(k, rng), key: `shp:sqr:${k}:${rng.int(1e4)}`,
    explain: 'Квадратът е правоъгълник, на който всички страни са равни.' });
}

function naming(ctx) {
  const rng = ctx.rng, k = rng.int(2);
  if (k === 0) {
    const pts = [[1, 6], [9, 6], [5, 1]];
    return choice(rng, 'триъгълник ABC', ['триъгълник ABD', 'отсечка AB'], { question: 'Как се казва фигурата?', figure: gridPoly(pts, { cols: 10, rows: 7, letters: ['A', 'B', 'C'] }),
      key: 'shp:nameabc', explain: 'Фигурата се назовава с главните букви на върховете си.' });
  }
  const a = rng.pick(['A', 'M', 'K']), b = rng.pick(['B', 'N', 'P']);
  return choice(rng, `отсечка ${a}${b}`, [`права ${a}${b}`, `лъч ${a}`], { question: 'Как се казва фигурата?', figure: linear('segment', [a, b]), key: `shp:nameseg:${a}${b}`,
    explain: `Отсечката има два края: ${a} и ${b}.` });
}

function gridSize(ctx) {
  const rng = ctx.rng, w = 2 + rng.int(6), h = 1 + rng.int(4);
  if (w === h) return null;
  const pts = [[2, 1], [2 + w, 1], [2 + w, 1 + h], [2, 1 + h]];
  return choice(rng, `${w} и ${h} квадратчета`, [`${w + 1} и ${h} квадратчета`, `${w} и ${h + 1} квадратчета`], { question: 'Колко квадратчета са страните на правоъгълника?',
    figure: gridPoly(pts, { cols: w + 4, rows: h + 2 }), key: `shp:gsize:${w}:${h}`, explain: `Броим квадратчетата по страните: ${w} и ${h}.` });
}

export const shapes = {
  id: 'shapes', title: 'Фигури', icon: 'category',
  modes: {
    'g1.geo.shapes': (ctx) => nameShape(ctx, { triangle: 'триъгълник', square: 'квадрат', circle: 'кръг' }),
    'g1.geo.segment': pickSegment,
    'g1.geo.rect_elements': (ctx) => (ctx.rng.chance(0.5) ? countParts(ctx) : nameShape(ctx, { triangle: 'триъгълник', square: 'квадрат', rectangle: 'правоъгълник', circle: 'кръг' })),
    'g1.geo.draw_grid': gridSize,
    'g2.geo.draw_grid': gridSize,
    'g2.geo.triangle_sides': triangleBySides,
    'g3.geo.lines': lineKind,
    'g3.geo.angle': (ctx) => (ctx.rng.chance(0.8) ? angleKind(ctx) : numberItem(ctx, { answer: 2, question: 'Колко рамена има ъгълът?', figure: angle('acute', ctx.rng).markup, key: 'shp:arms', explain: 'Ъгълът има два лъча — рамене — и един връх.' })),
    'g3.geo.triangle_angles': triangleByAngles,
    'g3.geo.square_rect': squareIsRect,
    'g3.geo.naming': naming,
    'g3.geo.draw_triangle': (ctx) => {
      const rng = ctx.rng, pts = [[1 + rng.int(3), 5 + rng.int(2)], [7 + rng.int(3), 5 + rng.int(2)], [3 + rng.int(4), 1 + rng.int(2)]];
      const kinds = { right: 'правоъгълен', acute: 'остроъгълен', obtuse: 'тъпоъгълен' };
      const k = Object.keys(kinds).find((x) => triKind(pts) === x);
      if (!k) return null;
      return choice(rng, kinds[k] + ' триъгълник', Object.entries(kinds).filter(([x]) => x !== k).map(([, v]) => v + ' триъгълник'), {
        question: 'Начертан е триъгълник ABC. Какъв е той според ъглите?', figure: gridPoly(pts, { cols: 11, rows: 8, letters: ['A', 'B', 'C'] }), key: `shp:gtri:${pts.flat().join(',')}`,
        explain: 'Виж дали някой ъгъл е като ъгъла на квадратчето (прав ъгъл) или по-голям от него.' });
    },
  },
};

/** right / acute / obtuse for a triangle on grid points (exact, with integer arithmetic). */
export function triKind(pts) {
  let kind = 'acute';
  for (let i = 0; i < 3; i++) {
    const o = pts[i], a = pts[(i + 1) % 3], b = pts[(i + 2) % 3];
    const dot = (a[0] - o[0]) * (b[0] - o[0]) + (a[1] - o[1]) * (b[1] - o[1]);
    if (dot === 0) return 'right';
    if (dot < 0) kind = 'obtuse';
  }
  const cross = (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]);
  return cross === 0 ? null : kind;
}

// --- Чертожна дъска -----------------------------------------------------------------------------------------------
function drawRect(ctx, unit = 'квадратчета') {
  const rng = ctx.rng, max = Math.min(P(ctx).max || 6, 8), sq = rng.chance(0.35);
  const w = 2 + rng.int(max - 1), h = sq ? w : 1 + rng.int(Math.min(5, max - 1));
  if (!sq && w === h) return null;
  return { kind: 'grid', cols: 12, rows: 8, target: { type: 'rect', w, h },
    question: sq ? `Начертай квадрат със страна ${w} ${unit}.` : `Начертай правоъгълник със страни ${w} и ${h} ${unit}.`,
    answer: sq ? `квадрат ${w} на ${w}` : `правоъгълник ${w} на ${h}`, key: `grid:rect:${w}:${h}`, explain: 'Страните вървят по линиите на мрежата. Затвори фигурата в първата точка.' };
}

function drawSegment(ctx, unit) {
  const len = 2 + ctx.rng.int(9);
  return { kind: 'grid', cols: 12, rows: 6, target: { type: 'segment', length: len }, question: `Начертай отсечка, дълга ${len} ${unit}.`,
    hint: 'Докосни две точки: началото и края на отсечката.', answer: `отсечка от ${len} ${unit}`, key: `grid:seg:${len}`, explain: `Броим ${len} квадратчета от началото до края.` };
}

function drawTriangle(ctx, extra = false) {
  const rng = ctx.rng;
  for (let t = 0; t < 30; t++) {
    const pts = [[1 + rng.int(4), 5 + rng.int(3)], [6 + rng.int(5), 4 + rng.int(4)], [2 + rng.int(8), rng.int(3)]];
    if (!triKind(pts)) continue;
    const given = pts.map((p, i) => [p[0], p[1], L3[i]]);
    if (extra) {
      const d = [1 + rng.int(10), 1 + rng.int(6)];
      if (pts.some((p) => p[0] === d[0] && p[1] === d[1])) continue;
      given.push([d[0], d[1], 'D']);
    }
    return { kind: 'grid', cols: 12, rows: 8, given, target: { type: 'polygon', points: pts }, question: 'Начертай триъгълник ABC: свържи върховете A, B и C.',
      answer: 'триъгълник ABC', key: `grid:tri:${pts.flat().join(',')}${extra ? ':d' : ''}`, explain: 'Свързваме трите върха и затваряме фигурата в първия.' };
  }
  return null;
}

function drawAngle(ctx) {
  const kind = ctx.rng.pick(['right', 'acute', 'obtuse']), A = { right: 'прав', acute: 'остър', obtuse: 'тъп' };
  return { kind: 'grid', cols: 12, rows: 8, target: { type: 'angle', kind }, question: `Начертай ${A[kind]} ъгъл.`,
    hint: 'Докосни три точки: края на едното рамо, върха и края на другото рамо.', answer: `${A[kind]} ъгъл`, key: `grid:ang:${kind}`,
    explain: kind === 'right' ? 'Правият ъгъл е като ъгъла на квадратчето.' : kind === 'acute' ? 'Острият ъгъл е по-малък от правия.' : 'Тъпият ъгъл е по-голям от правия.' };
}

export const grid = {
  id: 'grid', title: 'Чертожна дъска', icon: 'draw',
  modes: {
    'g1.geo.draw_grid': (ctx) => (ctx.rng.chance(0.25) ? drawSegment(ctx, 'квадратчета') : drawRect(ctx)),
    'g1.meas.measure_segment': (ctx) => { const it = drawSegment(ctx, 'см'); return { ...it, question: `Всяко квадратче е 1 см. ${it.question}` }; },
    'g2.geo.draw_grid': (ctx) => (ctx.rng.chance(0.35) ? drawTriangle(ctx) : drawRect(ctx, 'см (едно квадратче е 1 см)')),
    'g3.geo.draw_triangle': (ctx) => drawTriangle(ctx, true),
    'g3.geo.naming': (ctx) => drawTriangle(ctx, true),
    'g3.geo.angle': drawAngle,
  },
};

// --- Линийка ------------------------------------------------------------------------------------------------
function measure(ctx, { mm = false, dm = false } = {}) {
  const rng = ctx.rng;
  if (mm) {
    const len = 15 + rng.int(80);
    return numberItem(ctx, { answer: len, unit: 'мм', question: 'Колко милиметра е отсечката?', figure: ruler(len, { mm: true, total: Math.ceil(len / 10) + 1 }), key: `rul:mm:${len}`,
      explain: `${Math.floor(len / 10)} см и ${len % 10} мм = ${len} мм.`, hint: { unitWrong: [Math.floor(len / 10), Math.round(len / 10)] } });
  }
  if (dm) {
    const d = 1 + rng.int(3);
    return numberItem(ctx, { answer: d, unit: 'дм', question: 'Колко дециметра е отсечката?', figure: ruler(10 * d, { total: 10 * d + 1 }), key: `rul:dm:${d}`,
      explain: `1 дм = 10 см, ${10 * d} см = ${d} дм.`, hint: { unitWrong: [10 * d] } });
  }
  const len = 2 + rng.int(Math.min(P(ctx).max || 12, 12) - 1), start = rng.chance(0.25) ? 1 + rng.int(3) : 0;
  return numberItem(ctx, { answer: len, unit: 'см', question: 'Колко сантиметра е отсечката?', figure: ruler(len, { start }), key: `rul:${len}:${start}`,
    explain: start ? `Отсечката започва от ${start}, а не от 0: ${start + len} − ${start} = ${len}.` : `Започва от 0 и стига до ${len}.`, hint: start ? { unitWrong: [start + len] } : null });
}

function gridSide(ctx, unitCm) {
  const rng = ctx.rng, w = 2 + rng.int(7), h = 1 + rng.int(5);
  if (w === h) return null;
  const pts = [[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]];
  const which = rng.int(2), sq = which ? h : w;
  return numberItem(ctx, { answer: sq * unitCm, unit: 'см', question: `Всяко квадратче е ${unitCm} см. Колко сантиметра е страната ${which ? 'BC' : 'AB'}?`,
    figure: gridPoly(pts, { cols: w + 2, rows: h + 2, letters: ['A', 'B', 'C', 'D'] }), key: `rul:grid:${w}:${h}:${which}:${unitCm}`,
    explain: `${sq} квадратчета по ${unitCm} см = ${sq * unitCm} см.`, hint: { unitWrong: unitCm > 1 ? [sq] : [] } });
}

export const rulerGame = {
  id: 'ruler', title: 'Линийка', icon: 'straighten',
  modes: {
    'g1.meas.measure_segment': (ctx) => measure(ctx),
    'g1.meas.measure_sides': (ctx) => gridSide(ctx, 1),
    'g2.geo.grid_lengths': (ctx) => gridSide(ctx, ctx.rng.pick([1, 2])),
    'g2.meas.dm_m': (ctx) => measure(ctx, { dm: true }),
    'g3.meas.mm_km': (ctx) => measure(ctx, { mm: true }),
  },
};

// --- Обиколка ---------------------------------------------------------------------------------------------------
function perimeterOf(ctx, { grade1 = false, ways = false, unit = 'см' } = {}) {
  const rng = ctx.rng, max = grade1 ? 20 : P(ctx).max, k = rng.int(3);
  if (k === 0) {
    const s = sidesOfKind(rng.pick(['scalene', 'isosceles', 'equilateral']), rng), sum = s[0] + s[1] + s[2];
    if (sum > max) return null;
    return numberItem(ctx, { answer: sum, unit, question: grade1 ? 'Колко сантиметра са трите страни заедно?' : 'Намери обиколката на триъгълника.',
      figure: figure(triFromSides(...s), { labels: s.map((x) => `${x} ${unit}`) }), key: `per:tri:${s.join(',')}`, explain: `${s.join(' + ')} = ${sum}`,
      hint: { partial: s[0] + s[1], a: s[0], op: '+', b: s[1] } });
  }
  const sq = k === 1, a = 2 + rng.int(grade1 ? 4 : 15), b = sq ? a : 1 + rng.int(grade1 ? 4 : 12);
  if (!sq && a === b) return null;
  const sum = 2 * (a + b);
  if (sum > max) return null;
  const labels = sq ? [`${a} ${unit}`, ways ? '' : `${a} ${unit}`, ways ? '' : `${a} ${unit}`, ways ? '' : `${a} ${unit}`] : [`${a} ${unit}`, `${b} ${unit}`, ways ? '' : `${a} ${unit}`, ways ? '' : `${b} ${unit}`];
  return numberItem(ctx, { answer: sum, unit, question: grade1 ? 'Колко сантиметра са всички страни заедно?' : `Намери обиколката на ${sq ? 'квадрата' : 'правоъгълника'}.`,
    figure: figure([[0, 0], [a, 0], [a, b], [0, b]], { labels, ticks: ways ? (sq ? [1, 1, 1, 1] : [1, 2, 1, 2]) : null, rightAngles: true }), key: `per:${sq ? 'sq' : 'rect'}:${a}:${b}:${ways}`,
    explain: sq ? `${a} + ${a} + ${a} + ${a} = 4 · ${a} = ${sum}` : `${a} + ${b} + ${a} + ${b} = (${a} + ${b}) · 2 = ${sum}`,
    hint: { partial: a + b, wrongOp: sq ? 2 * a : a * b } });
}

function sideFromPerimeter(ctx) {
  const rng = ctx.rng, a = 3 + rng.int(15), b = 2 + rng.int(12);
  if (a === b) return null;
  const Pm = 2 * (a + b);
  return numberItem(ctx, { answer: b, unit: 'см', question: `Обиколката на правоъгълника е ${Pm} см. Едната страна е ${a} см. Колко е другата?`,
    figure: figure([[0, 0], [a, 0], [a, b], [0, b]], { labels: [`${a} см`, '?', '', ''], rightAngles: true }), key: `per:side:${a}:${b}`,
    explain: `(${Pm} − ${a} − ${a}) : 2 = ${b}, или ${Pm} : 2 = ${a + b}, ${a + b} − ${a} = ${b}.`, hint: { partial: Pm - a, wrongOp: Pm - a } });
}

export const perimeter = {
  id: 'perimeter', title: 'Обиколка', icon: 'crop_square',
  modes: {
    'g1.meas.measure_sides': (ctx) => perimeterOf(ctx, { grade1: true }),
    'g2.meas.perimeter': (ctx) => perimeterOf(ctx),
    'g2.meas.perimeter_ways': (ctx) => (ctx.rng.chance(0.5) ? perimeterOf(ctx, { ways: true }) : sideFromPerimeter(ctx)),
    'g2.meas.missing_side': sideFromPerimeter,
    'g2.geo.grid_lengths': (ctx) => {
      const rng = ctx.rng, w = 2 + rng.int(6), h = 1 + rng.int(4), u = rng.pick([1, 2]);
      if (w === h) return null;
      return numberItem(ctx, { answer: 2 * (w + h) * u, unit: 'см', question: `Всяко квадратче е ${u} см. Намери обиколката на правоъгълника.`,
        figure: gridPoly([[1, 1], [1 + w, 1], [1 + w, 1 + h], [1, 1 + h]], { cols: w + 2, rows: h + 2 }), key: `per:grid:${w}:${h}:${u}`,
        explain: `Страни ${w * u} см и ${h * u} см: (${w * u} + ${h * u}) · 2 = ${2 * (w + h) * u}.`, hint: { partial: (w + h) * u, unitWrong: [2 * (w + h)] } });
    },
    'g3.model.shop': (ctx) => perimeterOf(ctx, { unit: 'м' }),
  },
};
