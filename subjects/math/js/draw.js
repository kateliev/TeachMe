/*! TeachMe — Математика · on-screen manipulatives as SVG: dots, blocks, number line, clock, money, ruler, shapes · PolyForm Noncommercial 1.0.0 */
// Every function returns markup made from numbers only (no text from the data), for item.figure.
// Strokes use currentColor; fills use the classes in shared/css/app.css (.shade, .accent, .coin, .note, .muted-fill).
import { polygon, n2 } from './sheets/figures.js';
import { num } from './arith.js';

export const svg = (w, h, body, cls = '') => `<svg viewBox="0 0 ${n2(w)} ${n2(h)}" class="${cls}" font-size="5" aria-hidden="true">${body}</svg>`;
const line = (x1, y1, x2, y2, w = 0.6, extra = '') => `<line x1="${n2(x1)}" y1="${n2(y1)}" x2="${n2(x2)}" y2="${n2(y2)}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
const text = (x, y, s, size = 5, extra = '', anchor = 'middle') => `<text x="${n2(x)}" y="${n2(y)}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central"${extra}>${s}</text>`;
const circle = (x, y, r, cls = '', extra = '') => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" class="${cls}"${extra}/>`;

/** n counters in rows of five (a "ten frame" feel); `cls` per counter, e.g. a second colour for the added ones. */
export function dots(n, { per = 5, marked = 0 } = {}) {
  const R = 4, G = 11, rows = Math.max(1, Math.ceil(n / per));
  let s = '';
  for (let i = 0; i < n; i++) {
    const x = 7 + (i % per) * G + (i % per >= 5 ? 4 : 0), y = 7 + Math.floor(i / per) * G;
    s += circle(x, y, R, i >= n - marked ? 'shade' : 'accent', ' stroke="currentColor" stroke-width="0.4"');
  }
  return svg(Math.min(n, per) * G + 4 + (per > 5 && n > 5 ? 4 : 0), rows * G + 3, s);
}

/** Two groups of counters, for "5 and 3" or comparing. */
export function twoGroups(a, b) {
  const g = (n, ox, cls) => Array.from({ length: n }, (_, i) => circle(ox + 6 + (i % 5) * 9, 6 + Math.floor(i / 5) * 9, 3.4, cls, ' stroke="currentColor" stroke-width="0.4"')).join('');
  const w = 5 * 9 + 6, h = Math.max(Math.ceil(a / 5), Math.ceil(b / 5), 1) * 9 + 3;
  return svg(2 * w + 8, h, g(a, 0, 'accent') + line(w + 4, 1, w + 4, h - 1, 0.4, ' stroke-dasharray="1.5 1.5"') + g(b, w + 8, 'shade'));
}

/** A rectangular r × c array of dots for multiplication, optionally split at `splitRow` or `splitCol`. */
export function dotArray(rows, cols, { splitRow = 0, splitCol = 0 } = {}) {
  const G = cols > 10 ? 7.5 : 9.5, R = cols > 10 ? 2.6 : 3.3, gap = 4;
  let s = '';
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = 6 + c * G + (splitCol && c >= splitCol ? gap : 0);
    const y = 6 + r * G + (splitRow && r >= splitRow ? gap : 0);
    const second = (splitRow && r >= splitRow) || (splitCol && c >= splitCol);
    s += circle(x, y, R, second ? 'shade' : 'accent', ' stroke="currentColor" stroke-width="0.4"');
  }
  const W = cols * G + 4 + (splitCol ? gap : 0), H = rows * G + 4 + (splitRow ? gap : 0);
  if (splitCol > 0 && splitCol < cols) {
    const lx = 6 + (splitCol - 0.5) * G + gap / 2;
    s += line(lx, 1.5, lx, H - 1.5, 0.45, ' stroke-dasharray="1.6 1.4"');
  }
  if (splitRow > 0 && splitRow < rows) {
    const ly = 6 + (splitRow - 0.5) * G + gap / 2;
    s += line(1.5, ly, W - 1.5, ly, 0.45, ' stroke-dasharray="1.6 1.4"');
  }
  return svg(W, H, s);
}

/** Base-ten blocks: hundreds (10 × 10 squares), tens (rods) and units (cubes). */
export function blocks(n) {
  const H = Math.floor(n / 100), T = Math.floor((n % 100) / 10), U = n % 10, c = 2.4;
  let s = '', x = 2;
  for (let i = 0; i < H; i++) {
    s += `<rect x="${n2(x)}" y="2" width="${10 * c}" height="${10 * c}" class="shade" stroke="currentColor" stroke-width="0.4"/>`;
    for (let k = 1; k < 10; k++) s += line(x + k * c, 2, x + k * c, 2 + 10 * c, 0.15) + line(x, 2 + k * c, x + 10 * c, 2 + k * c, 0.15);
    x += 10 * c + 3;
  }
  for (let i = 0; i < T; i++) {
    s += `<rect x="${n2(x)}" y="2" width="${c}" height="${10 * c}" class="accent" stroke="currentColor" stroke-width="0.4" fill-opacity="0.75"/>`;
    for (let k = 1; k < 10; k++) s += line(x, 2 + k * c, x + c, 2 + k * c, 0.15);
    x += c + 1.6;
  }
  if (T) x += 2;
  for (let i = 0; i < U; i++) {
    s += `<rect x="${n2(x + (i % 2) * (c + 1))}" y="${n2(2 + 10 * c - c - Math.floor(i / 2) * (c + 1))}" width="${c}" height="${c}" class="muted-fill" stroke="currentColor" stroke-width="0.4"/>`;
  }
  if (U) x += 2 * (c + 1);
  return svg(Math.max(x + 2, 30), 10 * c + 4, s);
}

/**
 * A number line from `from` to `to`, a tick every `step`, labels every `label` (default: every tick, or the ends).
 * marks: [{v, text}] numbers shown; point: v marked with "?"; jumps: [{from, to, text}] arcs above the line.
 */
export function numberLine({ from, to, step = 1, label = null, marks = [], point = null, jumps = [], showAll = false }) {
  const W = 200, L = 8, Rr = W - 8, y = 30;
  const X = (v) => L + ((v - from) / (to - from)) * (Rr - L);
  const ticks = Math.round((to - from) / step);
  const lab = label ?? (ticks <= 20 ? step : (to - from) / 2);
  let s = line(L - 4, y, Rr + 4, y, 0.6) + `<path d="M ${Rr + 4} ${y} l -2.5 -1.6 v 3.2 z" fill="currentColor"/>`;
  const fs = ticks > 15 ? 4 : 5;
  for (let i = 0; i <= ticks; i++) {
    const v = from + i * step, x = X(v), big = (v - from) % lab === 0;
    s += line(x, y - (big ? 3 : 2), x, y + (big ? 3 : 2), big ? 0.5 : 0.35);
    const shown = marks.find((m) => m.v === v);
    if (shown) s += text(x, y + 8, shown.text ?? num(v), fs, ' font-weight="700"');
    else if (point !== v && (showAll || (big && !marks.length) || v === from || v === to)) s += text(x, y + 8, num(v), fs);
  }
  if (point != null) s += circle(X(point), y, 2, 'accent') + text(X(point), y + 9, '?', 6, ' font-weight="700"');
  for (const j of jumps) {
    const x1 = X(j.from), x2 = X(j.to), mx = (x1 + x2) / 2, hh = Math.min(18, 6 + Math.abs(x2 - x1) / 4);
    s += `<path d="M ${n2(x1)} ${y - 3} Q ${n2(mx)} ${n2(y - 3 - 2 * hh)} ${n2(x2)} ${y - 3}" fill="none" class="accent-stroke" stroke="currentColor" stroke-width="0.7"/>`;
    s += `<path d="M ${n2(x2)} ${y - 3} l ${x2 > x1 ? -2.4 : 2.4} -2 l ${x2 > x1 ? 0.6 : -0.6} 2.8 z" fill="currentColor"/>`;
    if (j.text) s += text(mx, y - 4 - hh, j.text, 4.5, ' font-weight="700"');
  }
  return svg(W, 44, s);
}

/** An analog clock showing h:m. */
export function clock(h, m) {
  const C = 30, R = 26;
  let s = circle(C, C, R, 'muted-fill', ' stroke="currentColor" stroke-width="1"');
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 2 * Math.PI, big = i % 5 === 0;
    s += line(C + Math.sin(a) * (R - (big ? 3.5 : 1.5)), C - Math.cos(a) * (R - (big ? 3.5 : 1.5)), C + Math.sin(a) * (R - 0.6), C - Math.cos(a) * (R - 0.6), big ? 0.7 : 0.25);
  }
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * 2 * Math.PI;
    s += text(C + Math.sin(a) * (R - 8), C - Math.cos(a) * (R - 8), i, 5);
  }
  const ah = (((h % 12) + m / 60) / 12) * 2 * Math.PI, am = (m / 60) * 2 * Math.PI;
  s += line(C, C, C + Math.sin(ah) * 13, C - Math.cos(ah) * 13, 2.2);
  s += line(C, C, C + Math.sin(am) * 20, C - Math.cos(am) * 20, 1.2, ' class="accent-stroke"');
  s += circle(C, C, 1.6, '', ' fill="currentColor"');
  return svg(60, 60, s);
}

const coinLabel = (v) => (v >= 100 ? [`${v / 100}`, 'евро'] : [`${v}`, v === 1 ? 'цент' : 'цента']);
/** Coins and notes (values in cents), generic drawings. */
export function money(values) {
  let s = '', x = 2, rowH = 0;
  const items = values.map((v) => {
    const [a, b] = coinLabel(v);
    if (v >= 500) return { w: 40, h: 22, body: (ox) => `<rect x="${ox}" y="2" width="38" height="20" rx="2" class="note" stroke-width="0.6"/>` + text(ox + 19, 10, a, 8, ' font-weight="700"') + text(ox + 19, 17.5, b, 4) };
    const r = v >= 100 ? 10 : v >= 10 ? 9 : 7.5;
    return { w: 2 * r + 2, h: 2 * r + 4, body: (ox) => circle(ox + r, 2 + r, r, v >= 10 && v < 100 ? 'coin gold' : 'coin', ' stroke-width="0.7"') + text(ox + r, 2 + r - 1.6, a, r > 8 ? 7 : 6, ' font-weight="700"') + text(ox + r, 2 + r + 4.4, b, 3.2) };
  });
  for (const it of items) { s += it.body(x); x += it.w + 2; rowH = Math.max(rowH, it.h); }
  return svg(x, rowH + 2, s);
}

/**
 * A segment of `len` cm (or mm when mm = true) above a ruler. start: where on the ruler it begins (0 for a fair
 * measurement; another start is the classic trick). Scale: 1 cm = 10 units.
 */
export function ruler(len, { start = 0, total = null, mm = false, unitText = 'см' } = {}) {
  const cmLen = mm ? len / 10 : len;
  const T = total ?? Math.max(10, Math.ceil(start + cmLen) + 1), S = 10, ox = 6, W = T * S + 12;
  let s = `<rect x="${ox - 3}" y="18" width="${T * S + 6}" height="16" rx="1.5" class="muted-fill" stroke="currentColor" stroke-width="0.4"/>`;
  for (let i = 0; i <= T * 10; i++) {
    const x = ox + i, big = i % 10 === 0, half = i % 5 === 0;
    if (!mm && !big && !half) continue;
    s += line(x, 18, x, 18 + (big ? 6 : half ? 4.5 : 2.5), big ? 0.4 : 0.2);
    if (big) s += text(x, 28.5, i / 10, 4);
  }
  s += text(ox + T * S - 4, 31.5, unitText, 3);
  const x1 = ox + start * S, x2 = x1 + cmLen * S;
  s += line(x1, 12, x2, 12, 1.2, ' class="accent-stroke"') + circle(x1, 12, 1.2, '', ' fill="currentColor"') + circle(x2, 12, 1.2, '', ' fill="currentColor"');
  s += line(x1, 12, x1, 18, 0.2, ' stroke-dasharray="1 1"') + line(x2, 12, x2, 18, 0.2, ' stroke-dasharray="1 1"');
  return svg(W, 36, s);
}

/** A segment drawn on squared paper, `len` squares long (1 square = 1 cm), for "how long is it?". */
export function gridSegment(len, { cols = 12, rows = 3, vertical = false } = {}) {
  const S = 8, W = cols * S + 4, H = rows * S + 4;
  let s = '';
  for (let x = 0; x <= cols; x++) s += line(2 + x * S, 2, 2 + x * S, H - 2, 0.2, ' opacity="0.5"');
  for (let y = 0; y <= rows; y++) s += line(2, 2 + y * S, W - 2, 2 + y * S, 0.2, ' opacity="0.5"');
  const x0 = 2 + S * Math.floor((cols - (vertical ? 0 : len)) / 2), y0 = 2 + S * Math.floor((rows - (vertical ? len : 0)) / 2) + (vertical ? 0 : S);
  const x1 = vertical ? x0 : x0 + len * S, y1 = vertical ? y0 + len * S : y0;
  s += line(x0, y0, x1, y1, 1.4, ' class="accent-stroke"') + circle(x0, y0, 1.4, '', ' fill="currentColor"') + circle(x1, y1, 1.4, '', ' fill="currentColor"');
  return svg(W, H, s);
}

// --- shapes ------------------------------------------------------------------------------------------------
const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The angle at vertex o (degrees). */
export const angleAt = (a, o, b) => {
  const u = [a[0] - o[0], a[1] - o[1]], v = [b[0] - o[0], b[1] - o[1]];
  return (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI;
};
export const sidesOf = (pts) => pts.map((p, i) => D(p, pts[(i + 1) % pts.length]));
export const anglesOf = (pts) => pts.map((p, i) => angleAt(pts[(i + pts.length - 1) % pts.length], p, pts[(i + 1) % pts.length]));

const rot = (pts, a) => pts.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
/** Triangle points of a kind: by sides (equilateral, isosceles, scalene) or by angles (right, acute, obtuse). */
export function trianglePts(kind, rng) {
  for (let t = 0; t < 200; t++) {
    let pts;
    switch (kind) {
      case 'equilateral': pts = [[0, 0], [30, 0], [15, 15 * Math.sqrt(3)]]; break;
      case 'isosceles': { const b = 18 + rng.int(14), hh = 18 + rng.int(16); pts = [[0, 0], [b, 0], [b / 2, -hh]]; break; }
      case 'scalene': pts = [[0, 0], [24 + rng.int(14), 0], [6 + rng.int(22), -(14 + rng.int(18))]]; break;
      case 'right': { const a = 16 + rng.int(18), b = 14 + rng.int(16); pts = [[0, 0], [a, 0], [0, -b]]; break; }
      case 'acute': pts = [[0, 0], [28 + rng.int(8), 0], [10 + rng.int(14), -(22 + rng.int(10))]]; break;
      case 'obtuse': pts = [[0, 0], [24 + rng.int(12), 0], [-(6 + rng.int(12)), -(9 + rng.int(10))]]; break;
      default: throw new Error(kind);
    }
    const tilt = kind === 'right' ? (rng.chance(0.6) ? (rng.next() - 0.5) * 0.9 : 0) : (rng.next() - 0.5) * 0.5;
    pts = rot(pts, (rng.int(4) * Math.PI) / 2 + tilt);
    if (triangleKind(pts, kind)) return pts;
  }
  throw new Error(`no triangle ${kind}`);
}

/** Does the triangle match its declared kind (with a tolerance that keeps every kind clearly visible)? */
export function triangleKind(pts, kind) {
  const s = sidesOf(pts).sort((a, b) => a - b), a = anglesOf(pts);
  const eq = (x, y) => Math.abs(x - y) / Math.max(x, y) < 0.01, far = (x, y) => Math.abs(x - y) / Math.max(x, y) > 0.12;
  switch (kind) {
    case 'equilateral': return eq(s[0], s[2]);
    case 'isosceles': return (eq(s[0], s[1]) || eq(s[1], s[2])) && !eq(s[0], s[2]) && far(s[0], s[2]);
    case 'scalene': return far(s[0], s[1]) && far(s[1], s[2]);
    case 'right': return a.some((x) => Math.abs(x - 90) < 0.5);
    case 'acute': return a.every((x) => x < 78);
    case 'obtuse': return a.some((x) => x > 102);
    default: return false;
  }
}

/** A polygon figure from points (any units), scaled into a box, with optional side labels and equal-side ticks. */
export function figure(pts, o = {}) {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const w = Math.max(...xs) - Math.min(...xs) || 1, h = Math.max(...ys) - Math.min(...ys) || 1;
  const k = Math.min(70 / w, 46 / h), M = 9;
  const q = pts.map(([x, y]) => [M + (x - Math.min(...xs)) * k, M + (y - Math.min(...ys)) * k]);
  const right = o.rightAngles ? q.map((p, i) => (Math.abs(angleAt(q[(i + q.length - 1) % q.length], p, q[(i + 1) % q.length]) - 90) < 0.5 ? rightMark(q[(i + q.length - 1) % q.length], p, q[(i + 1) % q.length]) : '')).join('') : '';
  return svg(w * k + 2 * M, h * k + 2 * M, polygon(q, { fill: o.fill || 'none', labels: o.labels, ticks: o.ticks, vlabels: o.vlabels }) + right, 'shape');
}

function rightMark(a, o, b, r = 3) {
  const u = [(a[0] - o[0]) / D(a, o), (a[1] - o[1]) / D(a, o)], v = [(b[0] - o[0]) / D(b, o), (b[1] - o[1]) / D(b, o)];
  const p1 = [o[0] + u[0] * r, o[1] + u[1] * r], p2 = [p1[0] + v[0] * r, p1[1] + v[1] * r], p3 = [o[0] + v[0] * r, o[1] + v[1] * r];
  return `<polyline points="${[p1, p2, p3].map((p) => p.map(n2).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="0.35"/>`;
}

/** Simple shapes by name, for recognising them (tilted as well as upright, to avoid prototype bias). */
export function shape(name, rng) {
  const jit = () => (rng ? rng.next() * 0.6 - 0.3 : 0);
  const tilt = () => (!rng ? 0 : rng.chance(0.25) ? Math.PI / 4 : rng.chance(0.45) ? (rng.next() - 0.5) * 0.9 : 0);
  switch (name) {
    case 'circle': return svg(60, 50, circle(30, 25, 18 + 4 * jit(), '', ' fill="none" stroke="currentColor" stroke-width="0.8"'), 'shape');
    case 'square': return figure(rot([[0, 0], [30, 0], [30, 30], [0, 30]], tilt()), { rightAngles: true });
    case 'rectangle': {
      const w = 40 + 8 * jit(), h = 20 + 6 * jit();
      const a = rng ? (rng.int(2) * Math.PI) / 2 + (rng.chance(0.55) ? (rng.next() - 0.5) * 0.85 : 0) : 0;
      return figure(rot([[0, 0], [w, 0], [w, h], [0, h]], a), { rightAngles: true });
    }
    case 'triangle': return figure(trianglePts(rng ? rng.pick(['scalene', 'isosceles', 'right', 'acute']) : 'acute', rng || { int: () => 0, next: () => 0.5, chance: () => false }));
    case 'segment': return linear('segment');
    default: throw new Error(name);
  }
}

/** A straight line (no ends), a ray (one end), a segment (two ends) or a curve, with letters. */
export function linear(kind, letters = ['A', 'B']) {
  const y = 20;
  let s = '';
  if (kind === 'curve') s = `<path d="M 8 26 C 30 2, 50 38, 70 14 S 100 10, 112 22" fill="none" stroke="currentColor" stroke-width="0.9"/>`;
  else {
    const x1 = kind === 'line' || kind === 'ray' ? 4 : 20, x2 = kind === 'segment' ? 100 : 116;
    s = line(kind === 'ray' ? 20 : x1, y, x2, y, 0.9);
    if (kind === 'segment' || kind === 'ray') s += circle(20, y, 1.4, '', ' fill="currentColor"') + text(20, y + 7, letters[0], 5.5);
    if (kind === 'segment') s += circle(100, y, 1.4, '', ' fill="currentColor"') + text(100, y + 7, letters[1], 5.5);
    if (kind === 'ray') s += circle(70, y, 1.4, '', ' fill="currentColor"') + text(70, y + 7, letters[1], 5.5) + `<path d="M 118 ${y} l -3 -1.8 v 3.6 z" fill="currentColor"/>`;
    if (kind === 'line') s += text(110, y - 6, 'a', 5.5, ' font-style="italic"') + `<path d="M 118 ${y} l -3 -1.8 v 3.6 z" fill="currentColor"/><path d="M 2 ${y} l 3 -1.8 v 3.6 z" fill="currentColor"/>`;
  }
  return svg(120, 34, s, 'shape');
}

/** An angle of a kind (right, acute, obtuse), vertex O, arms OA and OB. */
export function angle(kind, rng) {
  const deg = kind === 'right' ? 90 : kind === 'acute' ? 30 + rng.int(40) : 110 + rng.int(45);
  const base = rng.int(4) * 90 + (rng.chance(0.65) ? rng.int(64) - 32 : 0);
  const r = (d) => (d * Math.PI) / 180, O = [40, 34], L = 28;
  const A = [O[0] + L * Math.cos(r(base)), O[1] - L * Math.sin(r(base))], B = [O[0] + L * Math.cos(r(base + deg)), O[1] - L * Math.sin(r(base + deg))];
  let s = line(...O, ...A, 0.8) + line(...O, ...B, 0.8) + circle(...O, 1.2, '', ' fill="currentColor"');
  if (kind === 'right') s += rightMark(A, O, B, 4);
  else s += `<path d="M ${n2(O[0] + 7 * Math.cos(r(base)))} ${n2(O[1] - 7 * Math.sin(r(base)))} A 7 7 0 0 0 ${n2(O[0] + 7 * Math.cos(r(base + deg)))} ${n2(O[1] - 7 * Math.sin(r(base + deg)))}" fill="none" stroke="currentColor" stroke-width="0.4"/>`;
  return { markup: svg(80, 68, s, 'shape'), deg };
}

/** A shape cut into `parts` equal parts with `shaded` of them shaded: circle (sectors) or bar. */
export function fraction(parts, shaded = 1, kind = 'circle') {
  let s = '';
  if (kind === 'circle') {
    const C = 25, R = 21;
    for (let i = 0; i < parts; i++) {
      const a0 = (i / parts) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / parts) * 2 * Math.PI - Math.PI / 2;
      const p0 = [C + R * Math.cos(a0), C + R * Math.sin(a0)], p1 = [C + R * Math.cos(a1), C + R * Math.sin(a1)];
      s += `<path d="M ${C} ${C} L ${n2(p0[0])} ${n2(p0[1])} A ${R} ${R} 0 ${parts === 1 ? 1 : 0} 1 ${n2(p1[0])} ${n2(p1[1])} Z" class="${i < shaded ? 'shade' : 'muted-fill'}" stroke="currentColor" stroke-width="0.6"/>`;
    }
    return svg(50, 50, s);
  }
  const W = 100, H = 18;
  for (let i = 0; i < parts; i++) s += `<rect x="${n2(2 + (i * W) / parts)}" y="2" width="${n2(W / parts)}" height="${H}" class="${i < shaded ? 'shade' : 'muted-fill'}" stroke="currentColor" stroke-width="0.6"/>`;
  return svg(W + 4, H + 4, s);
}

/** Bar model: bars [{len (units), label, brace?: {from, to, text}}], one per row, with a name on the left. */
export function bars(rows, unit = 4) {
  const max = Math.max(...rows.map((r) => r.len + (r.extra || 0)));
  const k = Math.min(unit, 80 / max), ox = rows.some((r) => r.name) ? 30 : 4;
  let s = '', y = 4;
  for (const r of rows) {
    s += text(ox - 3, y + 5, r.name, 5, '', 'end');
    const parts = r.parts || [r.len];
    let x = ox;
    parts.forEach((p, i) => { s += `<rect x="${n2(x)}" y="${y}" width="${n2(p * k)}" height="10" class="${i % 2 ? 'shade' : 'accent'}" fill-opacity="0.6" stroke="currentColor" stroke-width="0.5"/>`; x += p * k; });
    if (r.extra) s += `<rect x="${n2(x)}" y="${y}" width="${n2(r.extra * k)}" height="10" fill="none" stroke="currentColor" stroke-width="0.5" stroke-dasharray="1.5 1.2"/>`;
    if (r.brace) {
      const x1 = ox + r.brace.from * k, x2 = ox + r.brace.to * k;
      s += `<path d="M ${n2(x1)} ${y + 12} q 0 2 2 2 h ${n2(Math.max(0, (x2 - x1) / 2 - 4))} l 2 2 l 2 -2 h ${n2(Math.max(0, (x2 - x1) / 2 - 4))} q 2 0 2 -2" fill="none" stroke="currentColor" stroke-width="0.4"/>`;
      s += text((x1 + x2) / 2, y + 20.5, r.brace.text, 5, ' font-weight="700"');
      y += 10;
    }
    y += 15;
  }
  return svg(ox + max * k + 6, y, s);
}

/** A small table (HTML). head: column titles; rows: arrays of cells. Cells are numbers or short words from code. */
export function table(head, rows) {
  const esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  return `<table><thead><tr>${head.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x, i) => (i ? `<td>${esc(x)}</td>` : `<th>${esc(x)}</th>`)).join('')}</tr>`).join('')}</tbody></table>`;
}

/** A picture chart: one row per name, `icon` symbols (a few letters or an emoji) repeated `n` times. */
export function pictureChart(rows, symbol) {
  return `<table class="chart">${rows.map(([name, n]) => `<tr><th>${name}</th><td style="text-align:left;letter-spacing:2px">${symbol.repeat(n)}</td></tr>`).join('')}</table>`;
}

/** A written column calculation (+, −, ·) with the result row empty. */
export function column(a, op, b) {
  const w = Math.max(String(a).length, String(b).length, String(op === '*' ? a * b : op === '+' ? a + b : a - b).length) + 1;
  const pad = (x) => String(x).padStart(w, ' ').split('');
  const row = (cells, cls = '') => `<tr class="${cls}">${cells.map((c) => `<td>${c === ' ' ? '' : c}</td>`).join('')}</tr>`;
  const sym = { '+': '+', '-': '−', '*': '·' }[op];
  const second = pad(b);
  second[0] = sym;
  return `<table class="column-calc">${row(pad(a))}${row(second, 'line')}${row(Array(w).fill(' '), 'res')}</table>`;
}

/** A polygon on squared paper: pts in squares, with optional vertex letters. */
export function gridPoly(pts, { cols = 12, rows = 8, letters = null, closed = true } = {}) {
  const S = 8, M = 4, W = cols * S + 2 * M, H = rows * S + 2 * M;
  let s = '';
  for (let x = 0; x <= cols; x++) s += line(M + x * S, M, M + x * S, H - M, 0.2, ' opacity="0.5"');
  for (let y = 0; y <= rows; y++) s += line(M, M + y * S, W - M, M + y * S, 0.2, ' opacity="0.5"');
  const q = pts.map(([x, y]) => [M + x * S, M + y * S]);
  s += `<${closed ? 'polygon' : 'polyline'} points="${q.map((p) => p.map(n2).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="1.1" class="accent-stroke" stroke-linejoin="round"/>`;
  if (letters) {
    const cx = q.reduce((a, p) => a + p[0], 0) / q.length, cy = q.reduce((a, p) => a + p[1], 0) / q.length;
    q.forEach((p, i) => {
      const dx = p[0] - cx, dy = p[1] - cy, L = Math.hypot(dx, dy) || 1;
      s += circle(p[0], p[1], 1.1, '', ' fill="currentColor"') + text(p[0] + (dx / L) * 4.5, p[1] + (dy / L) * 4.5, letters[i], 5, ' font-weight="700"');
    });
  }
  return svg(W, H, s);
}

// --- grade IV: circle, protractor, solids ------------------------------------------------------------------------
/**
 * A circle on squared paper: centre O and one radius drawn, r squares long (1 square = 1 cm).
 * disc: a filled circle (кръг) instead of the line (окръжност). marks: extra segments, e.g. a chord (not a radius).
 */
export function circleFig(r, { disc = false, radius = true, chord = false, gridOn = true, angleDeg = 0 } = {}) {
  const S = 8, n = 2 * r + 2, W = n * S + 4, C = 2 + (r + 1) * S, R = r * S;
  let s = '';
  if (gridOn) {
    for (let x = 0; x <= n; x++) s += line(2 + x * S, 2, 2 + x * S, W - 2, 0.2, ' opacity="0.5"');
    for (let y = 0; y <= n; y++) s += line(2, 2 + y * S, W - 2, 2 + y * S, 0.2, ' opacity="0.5"');
  }
  s += circle(C, C, R, disc ? 'shade' : '', disc ? ' stroke="currentColor" stroke-width="0.6"' : ' fill="none" stroke="currentColor" stroke-width="1.1"');
  s += circle(C, C, 1.3, '', ' fill="currentColor"') + text(C - 3.5, C + 4.5, 'O', 5, ' font-weight="700"');
  const a = (angleDeg * Math.PI) / 180, P = [C + R * Math.cos(a), C - R * Math.sin(a)];
  if (radius) s += line(C, C, P[0], P[1], 1.1, ' class="accent-stroke"') + circle(P[0], P[1], 1.2, '', ' fill="currentColor"') + text(P[0] + 4 * Math.cos(a), P[1] - 4 * Math.sin(a) - 2, 'A', 5, ' font-weight="700"');
  if (chord) {
    const b = a + 2.2, Q = [C + R * Math.cos(b), C - R * Math.sin(b)];
    s += line(P[0], P[1], Q[0], Q[1], 1.1, ' class="accent-stroke"') + circle(Q[0], Q[1], 1.2, '', ' fill="currentColor"');
  }
  return svg(W, W, s, 'shape');
}

/** A protractor (one scale, 0 on the right) with an angle of `deg` degrees: one arm on 0, the other on deg. */
export function protractor(deg, { scale = true } = {}) {
  const C = [62, 60], R = 50, rad = (d) => (d * Math.PI) / 180, at = (d, r) => [C[0] + r * Math.cos(rad(d)), C[1] - r * Math.sin(rad(d))];
  let s = `<path d="M ${C[0] - R} ${C[1]} A ${R} ${R} 0 0 1 ${C[0] + R} ${C[1]} Z" class="muted-fill" stroke="currentColor" stroke-width="0.5"/>`;
  if (scale) {
    for (let d = 0; d <= 180; d += 5) {
      const big = d % 10 === 0, [x1, y1] = at(d, R), [x2, y2] = at(d, R - (d % 30 === 0 ? 6 : big ? 4 : 2.2));
      s += line(x1, y1, x2, y2, big ? 0.35 : 0.2);
      if (d % 30 === 0) { const [tx, ty] = at(d, R - 10); s += text(tx, ty, d, 3.6); }
    }
  }
  const [ax, ay] = at(0, R + 6), [bx, by] = at(deg, R + 6);
  s += line(...C, ax, ay, 1, ' class="accent-stroke"') + line(...C, bx, by, 1, ' class="accent-stroke"');
  const [p0x, p0y] = at(0, 14), [p1x, p1y] = at(deg, 14);
  s += `<path d="M ${n2(p0x)} ${n2(p0y)} A 14 14 0 0 0 ${n2(p1x)} ${n2(p1y)}" fill="none" stroke="currentColor" stroke-width="0.5"/>`;
  s += circle(...C, 1.3, '', ' fill="currentColor"');
  return svg(124, 68, s, 'shape');
}

/** An angle of `deg` degrees with its size written next to it (no protractor). */
export function angleDeg(deg, base = 0) {
  const O = [40, 40], L = 30, r = (d) => (d * Math.PI) / 180;
  const A = [O[0] + L * Math.cos(r(base)), O[1] - L * Math.sin(r(base))], B = [O[0] + L * Math.cos(r(base + deg)), O[1] - L * Math.sin(r(base + deg))];
  let s = line(...O, ...A, 0.8) + line(...O, ...B, 0.8) + circle(...O, 1.2, '', ' fill="currentColor"');
  if (deg === 90) s += rightMark(A, O, B, 4);
  else s += `<path d="M ${n2(O[0] + 7 * Math.cos(r(base)))} ${n2(O[1] - 7 * Math.sin(r(base)))} A 7 7 0 ${deg > 180 ? 1 : 0} 0 ${n2(O[0] + 7 * Math.cos(r(base + deg)))} ${n2(O[1] - 7 * Math.sin(r(base + deg)))}" fill="none" stroke="currentColor" stroke-width="0.4"/>`;
  const m = base + deg / 2;
  s += text(O[0] + 14 * Math.cos(r(m)), O[1] - 14 * Math.sin(r(m)), `${deg}°`, 4.5);
  return svg(80, 80, s, 'shape');
}

/**
 * A solid in a simple oblique drawing: cube, box, cylinder, cone, sphere, pyramid. Hidden edges are dashed.
 * mark (cube and box only): {face: true} shades the front face, {edge: true} thickens one edge, {vertex: true} marks one vertex.
 */
export function solid(name, { mark = null, w = 1, h = 1 } = {}) {
  const dash = ' stroke-dasharray="1.6 1.2"', E = (x1, y1, x2, y2, hid = false) => line(x1, y1, x2, y2, 0.8, hid ? dash : '');
  let s = '';
  if (name === 'cube' || name === 'box') {
    const a = name === 'cube' ? 30 : 38 * w, b = name === 'cube' ? 30 : 22 * h, d = name === 'cube' ? 13 : 12;
    const x = 8, y = 8 + d, F = [[x, y], [x + a, y], [x + a, y + b], [x, y + b]], k = [d, -d];
    const B = F.map(([px, py]) => [px + k[0], py + k[1]]);
    if (mark?.face) s += `<polygon points="${F.map((p) => p.map(n2).join(',')).join(' ')}" class="shade"/>`;
    s += E(...F[0], ...F[1]) + E(...F[1], ...F[2]) + E(...F[2], ...F[3]) + E(...F[3], ...F[0]);
    s += E(...B[0], ...B[1]) + E(...B[1], ...B[2]) + E(...B[2], ...B[3], true) + E(...B[3], ...B[0], true);
    s += E(...F[0], ...B[0]) + E(...F[1], ...B[1]) + E(...F[2], ...B[2]) + E(...F[3], ...B[3], true);
    if (mark?.edge) s += line(...F[1], ...B[1], 2.2, ' class="accent-stroke"');
    if (mark?.vertex) s += circle(...F[2], 2.4, 'accent', ' stroke="currentColor" stroke-width="0.6"');
    return svg(x + a + d + 8, y + b + 8, s, 'shape');
  }
  if (name === 'cylinder') {
    const cx = 30, rx = 20, ry = 6, top = 10, bot = 50;
    s += `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="none" stroke="currentColor" stroke-width="0.8"/>`;
    s += `<path d="M ${cx - rx} ${bot} A ${rx} ${ry} 0 0 0 ${cx + rx} ${bot}" fill="none" stroke="currentColor" stroke-width="0.8"/>`;
    s += `<path d="M ${cx - rx} ${bot} A ${rx} ${ry} 0 0 1 ${cx + rx} ${bot}" fill="none" stroke="currentColor" stroke-width="0.8"${dash}/>`;
    s += E(cx - rx, top, cx - rx, bot) + E(cx + rx, top, cx + rx, bot);
    return svg(60, 62, s, 'shape');
  }
  if (name === 'cone') {
    const cx = 30, rx = 20, ry = 6, bot = 50, apex = [30, 6];
    s += `<path d="M ${cx - rx} ${bot} A ${rx} ${ry} 0 0 0 ${cx + rx} ${bot}" fill="none" stroke="currentColor" stroke-width="0.8"/>`;
    s += `<path d="M ${cx - rx} ${bot} A ${rx} ${ry} 0 0 1 ${cx + rx} ${bot}" fill="none" stroke="currentColor" stroke-width="0.8"${dash}/>`;
    s += E(cx - rx, bot, ...apex) + E(cx + rx, bot, ...apex);
    return svg(60, 62, s, 'shape');
  }
  if (name === 'sphere') {
    s += circle(30, 30, 22, '', ' fill="none" stroke="currentColor" stroke-width="0.8"');
    s += `<path d="M 8 30 A 22 7 0 0 0 52 30" fill="none" stroke="currentColor" stroke-width="0.6"/>`;
    s += `<path d="M 8 30 A 22 7 0 0 1 52 30" fill="none" stroke="currentColor" stroke-width="0.6"${dash}/>`;
    return svg(60, 60, s, 'shape');
  }
  if (name === 'pyramid') {
    const A = [8, 52], B = [44, 52], C2 = [56, 40], D2 = [20, 40], T = [32, 6];
    s += E(...A, ...B) + E(...B, ...C2) + E(...C2, ...D2, true) + E(...D2, ...A, true);
    s += E(...A, ...T) + E(...B, ...T) + E(...C2, ...T) + E(...D2, ...T, true);
    return svg(64, 60, s, 'shape');
  }
  throw new Error(name);
}

// --- grade VI ------------------------------------------------------------------------------------------------------
const signed = (v) => (v < 0 ? `−${-v}` : String(v));

/**
 * A coordinate plane from −r to r on both axes: grid, axes with arrows, x, y, O and the numbers on the axes.
 * points: [{x, y, name}]; poly: points joined into a shaded polygon (vertices of a figure).
 */
export function coordPlane(points = [], { r = 6, poly = null } = {}) {
  const S = 6, M = 9, W = 2 * r * S + 2 * M, C = M + r * S;
  const X = (x) => C + x * S, Y = (y) => C - y * S;
  let s = '';
  for (let i = -r; i <= r; i++) s += line(X(i), M, X(i), W - M, 0.15, ' opacity="0.6"') + line(M, Y(i), W - M, Y(i), 0.15, ' opacity="0.6"');
  s += line(M - 4, C, W - M + 4, C, 0.6) + `<path d="M ${n2(W - M + 4)} ${n2(C)} l -2.5 -1.4 v 2.8 z" fill="currentColor"/>`;
  s += line(C, W - M + 4, C, M - 4, 0.6) + `<path d="M ${n2(C)} ${n2(M - 4)} l -1.4 2.5 h 2.8 z" fill="currentColor"/>`;
  s += text(W - M + 3, C + 4, 'x', 4.5, ' font-style="italic"') + text(C + 4, M - 3, 'y', 4.5, ' font-style="italic"') + text(C - 2.5, C + 3, 'O', 3.5);
  for (let i = -r; i <= r; i++) {
    if (!i) continue;
    s += line(X(i), C - 0.8, X(i), C + 0.8, 0.4) + line(C - 0.8, Y(i), C + 0.8, Y(i), 0.4);
    s += text(X(i), C + 3.2, signed(i), 2.6) + text(C - 1.6, Y(i), signed(i), 2.6, '', 'end');
  }
  if (poly) s += `<polygon points="${poly.map((p) => `${n2(X(p.x))},${n2(Y(p.y))}`).join(' ')}" class="shade" fill-opacity="0.5" stroke="currentColor" stroke-width="0.6"/>`;
  for (const p of points) {
    s += circle(X(p.x), Y(p.y), 1.4, 'accent', ' stroke="currentColor" stroke-width="0.3"');
    if (p.name) s += text(X(p.x) + (p.x >= 0 ? 3 : -3), Y(p.y) - 3, p.name, 4.5, ' font-weight="700"');
  }
  return svg(W, W, s, 'shape');
}

/** A regular n-gon; center: the centre O; radius: a line from O to a vertex; central: the central angle shaded. */
export function regularPolygon(n, { center = false, radius = false, central = false, side = null } = {}) {
  const R = 24, O = [32, 32], at = (k) => [O[0] + R * Math.cos(-Math.PI / 2 + (2 * Math.PI * k) / n), O[1] + R * Math.sin(-Math.PI / 2 + (2 * Math.PI * k) / n)];
  const pts = Array.from({ length: n }, (_, k) => at(k));
  let s = '';
  if (central) s += `<polygon points="${[O, pts[0], pts[1]].map((p) => p.map(n2).join(',')).join(' ')}" class="shade"/>`;
  s += `<polygon points="${pts.map((p) => p.map(n2).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="0.9" stroke-linejoin="round"/>`;
  if (center || central || radius) s += circle(...O, 1.2, '', ' fill="currentColor"') + text(O[0], O[1] + 4.5, 'O', 4.5, ' font-weight="700"');
  if (central) s += line(...O, ...pts[0], 0.6) + line(...O, ...pts[1], 0.6);
  if (radius) s += line(...O, ...pts[0], 1, ' class="accent-stroke"');
  if (side) {
    const m = [(pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2], d = [m[0] - O[0], m[1] - O[1]], L = Math.hypot(...d);
    s += text(m[0] + (d[0] / L) * 5, m[1] + (d[1] / L) * 5, side, 4.5, ' font-weight="700"');
  }
  return svg(64, 64, s, 'shape');
}

/** A right triangle with legs a (bottom) and b (left), drawn to scale; labels: {a, b, c} as short texts (e.g. "6 см", "?"). */
export function rightTriangle(a, b, labels = {}) {
  const k = Math.min(60 / a, 40 / b), M = 10, A = [M, M + b * k], B = [M + a * k, M + b * k], Cc = [M, M];
  let s = `<polygon points="${[A, B, Cc].map((p) => p.map(n2).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="0.8" stroke-linejoin="round"/>`;
  s += `<polyline points="${n2(A[0])},${n2(A[1] - 4)} ${n2(A[0] + 4)},${n2(A[1] - 4)} ${n2(A[0] + 4)},${n2(A[1])}" fill="none" stroke="currentColor" stroke-width="0.4"/>`;
  if (labels.a) s += text((A[0] + B[0]) / 2, A[1] + 5, labels.a, 4.5, ' font-weight="700"');
  if (labels.b) s += text(A[0] - 2, (A[1] + Cc[1]) / 2, labels.b, 4.5, ' font-weight="700"', 'end');
  if (labels.c) s += text((B[0] + Cc[0]) / 2 + 4, (B[1] + Cc[1]) / 2 - 3, labels.c, 4.5, ' font-weight="700"', 'start');
  return svg(a * k + 2 * M + 14, b * k + 2 * M, s, 'shape');
}

/** A bar chart (правоъгълна диаграма): rows [{name, v}], values ≥ 0, a scale on the left every `step`. */
export function barChart(rows, step = 5) {
  const top = Math.ceil(Math.max(...rows.map((r) => r.v), step) / step) * step, H = 50, L = 14, bw = 12, gap = 6;
  const W = L + rows.length * (bw + gap) + 4, Y = (v) => 6 + H - (v / top) * H;
  let s = line(L, 6, L, 6 + H, 0.5) + line(L, 6 + H, W, 6 + H, 0.5);
  for (let v = 0; v <= top; v += step) s += line(L - 1, Y(v), W, Y(v), 0.15, ' opacity="0.7"') + text(L - 2, Y(v), String(v), 3.5, '', 'end');
  rows.forEach((r, i) => {
    const x = L + gap / 2 + i * (bw + gap);
    s += `<rect x="${n2(x)}" y="${n2(Y(r.v))}" width="${bw}" height="${n2(6 + H - Y(r.v))}" class="accent" fill-opacity="0.65" stroke="currentColor" stroke-width="0.4"/>`;
    s += text(x + bw / 2, 6 + H + 4.5, r.name, 3.6);
  });
  return svg(W, H + 14, s);
}

/** A right triangular prism (палатка), standing on a rectangle; hidden edges dashed. */
export function prism3() {
  const dash = ' stroke-dasharray="1.6 1.2"', E = (p, q, hid = false) => line(...p, ...q, 0.8, hid ? dash : '');
  const A = [8, 50], B = [34, 50], T = [21, 22], d = [18, -10], A2 = [A[0] + d[0], A[1] + d[1]], B2 = [B[0] + d[0], B[1] + d[1]], T2 = [T[0] + d[0], T[1] + d[1]];
  const s = E(A, B) + E(B, T) + E(T, A) + E(B, B2) + E(T, T2) + E(B2, T2) + E(A, A2, true) + E(A2, B2, true) + E(A2, T2, true);
  return svg(60, 58, s, 'shape');
}
