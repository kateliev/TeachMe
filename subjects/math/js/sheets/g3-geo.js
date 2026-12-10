/*! TeachMe — Математика · sheet: geometry, grade 3 · PolyForm Noncommercial 1.0.0 */
// Perimeter and area, the missing side, squared paper, line / ray / segment, counting segments, kinds of angles
// and triangles, units of length, a table of rectangles with one perimeter, and measuring with a ruler.
// A task is {key, html, ans} (ans: the main answer, for checks). The engine is shared/js/sheets/.
import { svgOpen, txt, seg, dot, bbox, fit, center, rotate, centroid, polygon, triFromSides, triAngleOK,
  triFromAngles, rectPts, blobPts, n2 } from './figures.js';

const UNITS = ['см', 'см', 'см', 'см', 'мм', 'дм', 'м'];
const SQ = 'кв.';   // "square": кв. см
const L = (v, u) => `${v} ${u}`;
const blank = (ans, cls) => `<span class="blank${cls ? ` ${cls}` : ''}"><span class="ans">${ans}</span></span>`;
const cell = (fig, ...lines) => `<div class="cell">${fig}${lines.join('')}</div>`;
const aline = (...parts) => `<div class="aline">${parts.map((p) => `<span>${p}</span>`).join('')}</div>`;
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'M', 'N', 'O', 'P', 'K'];
const letter = (x, y, s, size = '') => txt(x, y, s, ` font-style="italic"${size}`);
const sum = (a) => a.reduce((x, y) => x + y, 0);

// 1. Perimeter of a drawn figure
function genPerimeter(r, i) {
  const kind = ['rect', 'sq', 'tri', 'iso', 'rect', 'quad', 'equi', 'tri', 'pent'][i % 9];
  const u = r.pick(UNITS), W = 42, H = 25, o = {};
  let pts, P, key;
  if (kind === 'rect') {
    const a = r.int(4, 35), b = r.int(2, a - 1);
    if (2 * (a + b) > 100) return null;
    pts = fit(rectPts(Math.max(a, b * 1.3), b), W, H, 8, 4.5);
    o.labels = [null, L(b, u), L(a, u), null]; P = 2 * (a + b); key = `r${a}x${b}${u}`;
  } else if (kind === 'sq') {
    const s = r.int(2, 25);
    pts = fit(rectPts(1, 1), W, H, 8, 4.5);
    o.labels = [null, null, L(s, u), null]; o.ticks = [1, 1, 1, 1]; P = 4 * s; key = `s${s}${u}`;
  } else if (kind === 'tri' || kind === 'iso' || kind === 'equi') {
    let A, B, C;
    if (kind === 'equi') { A = B = C = r.int(3, 30); }
    else if (kind === 'iso') { A = B = r.int(4, 35); C = r.int(3, 2 * A - 2); if (C === A) return null; }
    else { A = r.int(4, 40); B = r.int(4, 40); C = r.int(4, 40); if (A === B || B === C || A === C) return null; }
    if (A + B + C > 100 || !triAngleOK(A, B, C, 22)) return null;
    pts = fit(triFromSides(A, B, C), W, H, 8, 4.5);   // base AB = C (bottom), BC = A, CA = B
    if (kind === 'equi') { o.labels = [L(C, u), null, null]; o.ticks = [1, 1, 1]; }
    else if (kind === 'iso') { o.labels = [L(C, u), L(A, u), null]; o.ticks = [0, 1, 1]; }
    else o.labels = [L(C, u), L(A, u), L(B, u)];
    P = A + B + C; key = `t${[A, B, C].join('.')}${u}`;
  } else {
    const n = kind === 'quad' ? 4 : 5, sides = [];
    for (let k = 0; k < n; k++) sides.push(r.int(3, n === 4 ? 30 : 20));
    if (sum(sides) > 100) return null;
    pts = fit(blobPts(r, n), W, H, 8, 4.5);
    o.labels = sides.map((v) => L(v, u)); P = sum(sides); key = `q${sides.join('.')}${u}`;
  }
  return { key, ans: P, html: cell(svgOpen(W, H) + polygon(pts, o) + '</svg>', aline(`P =${blank(L(P, u))}`)) };
}

// 2. Missing side when the perimeter is known
const digitsUpTo = (v, d) => Math.floor(v / 10) <= d && v % 10 <= d;
function genMissing(r, i) {
  const kind = ['rect', 'sq', 'tri', 'isoLeg', 'equi', 'isoBase', 'rect', 'quad'][i % 8];
  const u = r.pick(UNITS), W = 42, H = 23, o = {};
  let pts, P, x, key;
  if (kind === 'sq') {
    x = r.int(2, 10); P = 4 * x;
    pts = fit(rectPts(1, 1), W, H, 8, 4.5); o.labels = [null, null, '?', null]; o.ticks = [1, 1, 1, 1];
    key = `sq${x}${u}`;
  } else if (kind === 'rect') {
    const s = r.int(6, 44); if (!digitsUpTo(s, 4)) return null;   // half-perimeter with digits ≤ 4, so P : 2 has no carry
    const a = r.int(Math.ceil(s / 2) + 1, s - 1), b = s - a;
    if (b < 1) return null;
    P = 2 * s; x = b;
    pts = fit(rectPts(Math.max(a, b * 1.3), b), W, H, 8, 4.5); o.labels = [null, '?', L(a, u), null];
    key = `r${a}.${b}${u}`;
  } else if (kind === 'tri') {
    const A = r.int(5, 40), B = r.int(5, 40), C = r.int(5, 40);
    if (A + B + C > 100 || !triAngleOK(A, B, C, 22)) return null;
    P = A + B + C; x = A;
    pts = fit(triFromSides(A, B, C), W, H, 8, 4.5); o.labels = [L(C, u), '?', L(B, u)];
    key = `t${[A, B, C].join('.')}${u}`;
  } else if (kind === 'equi') {
    x = r.chance(0.6) ? r.int(2, 10) : r.pick([11, 12, 13, 21, 22, 23, 31, 32, 33]);
    P = 3 * x;
    pts = fit(triFromSides(1, 1, 1), W, H, 8, 4.5); o.labels = ['?', null, null]; o.ticks = [1, 1, 1];
    key = `e${x}${u}`;
  } else if (kind === 'isoLeg' || kind === 'isoBase') {
    const l = r.int(4, 44), c = r.int(3, 30);
    if (!digitsUpTo(l, 4) || c >= 2 * l || c === l || 2 * l + c > 100 || !triAngleOK(l, l, c, 22)) return null;
    P = 2 * l + c;
    pts = fit(triFromSides(l, l, c), W, H, 8, 4.5); o.ticks = [0, 1, 1];
    if (kind === 'isoLeg') { x = l; o.labels = [L(c, u), '?', null]; }
    else { x = c; o.labels = ['?', L(l, u), null]; }
    key = `${kind}${l}.${c}${u}`;
  } else {
    const sides = [r.int(5, 30), r.int(5, 30), r.int(5, 30), r.int(5, 30)];
    if (sum(sides) > 100) return null;
    const m = r.int(0, 3); x = sides[m]; P = sum(sides);
    pts = fit(blobPts(r, 4), W, H, 8, 4.5);
    o.labels = sides.map((v, k) => (k === m ? '?' : L(v, u)));
    key = `q${sides.join('.')}${u}`;
  }
  return { key, ans: x,
    html: cell(svgOpen(W, H) + polygon(pts, o) + '</svg>', `<div class="given">P = ${L(P, u)}</div>`, aline(`<b>?</b>&nbsp;=${blank(L(x, u))}`)) };
}

// 3. Perimeter without a drawing (a short line with a small icon)
function icon(kind) {
  let s = svgOpen(8, 6);
  if (kind === 'sq') s += polygon([[1.5, 0.5], [6.5, 0.5], [6.5, 5.5], [1.5, 5.5]]);
  else if (kind === 'rect') s += polygon([[0.3, 1], [7.7, 1], [7.7, 5.2], [0.3, 5.2]]);
  else if (kind === 'equi') s += polygon([[0.8, 5.6], [7.2, 5.6], [4, 0.1]]);
  else s += polygon([[0.3, 5.6], [7.7, 5.6], [2.5, 0.4]]);
  return `<span class="sic">${s}</svg></span>`;
}
function genPerimShort(r, i) {
  let kind = ['rect', 'sq', 'tri', 'rect', 'equi', 'rectMix'][i % 6];
  const u = r.pick(['см', 'см', 'мм', 'дм', 'м']);
  let text, P, unitP = u;
  if (kind === 'sq') { const a = r.int(3, 25); text = `a = ${L(a, u)}`; P = 4 * a; }
  else if (kind === 'equi') { const e = r.int(3, 30); text = `a = ${L(e, u)}`; P = 3 * e; }
  else if (kind === 'rect') {
    const w = r.int(5, 40), h = r.int(2, w - 1); if (2 * (w + h) > 100) return null;
    text = `a = ${L(w, u)}, b = ${L(h, u)}`; P = 2 * (w + h);
  } else if (kind === 'rectMix') {   // decimetres and centimetres mixed
    const d = r.int(1, 3), c = r.int(3, 9);
    text = `a = ${L(d, 'дм')}, b = ${L(c, 'см')}`; P = 2 * (10 * d + c); unitP = 'см'; kind = 'rect';
  } else {
    const A = r.int(5, 35), B = r.int(5, 35), C = r.int(5, 35);
    if (A + B + C > 100 || !triAngleOK(A, B, C, 15)) return null;
    text = `a = ${L(A, u)}, b = ${L(B, u)}, c = ${L(C, u)}`; P = A + B + C;
  }
  return { key: kind + text, ans: P,
    html: `<div class="task compact${kind === 'tri' ? ' tight' : ''}">${icon(kind)}<span>${text}</span><span class="eqs">P =</span>${blank(L(P, unitP), 'g')}</div>` };
}

// 4. Perimeter and area on squared paper (count the squares)
function polyomino(r, n, gx, gy) {
  for (let tries = 0; tries < 50; tries++) {
    const set = {}, list = [];
    const add = (x, y) => { set[`${x},${y}`] = 1; list.push([x, y]); };
    add(r.int(1, gx - 2), r.int(1, gy - 2));
    for (let g = 0; g < 400 && list.length < n; g++) {
      const c = r.pick(list), d = r.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      const x = c[0] + d[0], y = c[1] + d[1];
      if (x < 0 || y < 0 || x >= gx || y >= gy || set[`${x},${y}`]) continue;
      add(x, y);
    }
    if (list.length < n) continue;
    // no holes: the outside, flooded from a corner, and the shape fill the whole frame
    const seen = {}, stack = [[-1, -1]];
    let cnt = 0;
    while (stack.length) {
      const p = stack.pop(), k = `${p[0]},${p[1]}`;
      if (seen[k] || set[k] || p[0] < -1 || p[1] < -1 || p[0] > gx || p[1] > gy) continue;
      seen[k] = 1; cnt++;
      stack.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]);
    }
    if (cnt + n !== (gx + 2) * (gy + 2)) continue;
    return { set, list };
  }
  return null;
}
function genGrid(r, i) {
  const gx = 8, gy = 5, cs = 4.4;
  let shape;
  if (i % 3 === 2) {   // a rectangle, to connect counting with a × b
    const w = r.int(2, 6), h = r.int(2, 4), ox = r.int(0, gx - w), oy = r.int(0, gy - h), set = {}, list = [];
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { set[`${ox + x},${oy + y}`] = 1; list.push([ox + x, oy + y]); }
    shape = { set, list };
  } else {
    shape = polyomino(r, r.int(5, 12), gx, gy);
    if (!shape) return null;
  }
  const W = gx * cs + 0.6, H = gy * cs + 0.6;
  let s = svgOpen(W, H), P = 0;
  for (const c of shape.list) s += `<rect class="shade" x="${n2(0.3 + c[0] * cs)}" y="${n2(0.3 + c[1] * cs)}" width="${cs}" height="${cs}"/>`;
  let gl = '';
  for (let k = 0; k <= gx; k++) gl += `M${n2(0.3 + k * cs)} 0.3V${n2(0.3 + gy * cs)}`;
  for (let k = 0; k <= gy; k++) gl += `M0.3 ${n2(0.3 + k * cs)}H${n2(0.3 + gx * cs)}`;
  s += `<path class="gl" d="${gl}" stroke-width="0.2" fill="none"/>`;
  for (const c of shape.list) {
    const x0 = 0.3 + c[0] * cs, y0 = 0.3 + c[1] * cs, x1 = x0 + cs, y1 = y0 + cs;
    const nb = [[0, -1, [x0, y0], [x1, y0]], [1, 0, [x1, y0], [x1, y1]], [0, 1, [x0, y1], [x1, y1]], [-1, 0, [x0, y0], [x0, y1]]];
    for (const e of nb) if (!shape.set[`${c[0] + e[0]},${c[1] + e[1]}`]) { s += seg(e[2], e[3], 0.6); P++; }
  }
  s += '</svg>';
  const S = shape.list.length;   // the answer shows only the number: "S = 10 кв. см" does not fit the cell
  return { key: shape.list.map((c) => c.join('.')).sort().join('|'), ans: P, area: S,
    html: cell(s, aline(`P =${blank(`${P} см`, 's')}`, `S =${blank(S, 's')}`)) };
}

// 5. Perimeter and area of a rectangle or an L-shape
// Reversing the vertex order maps edge k (from p[k] to p[k+1]) to edge n-2-k.
const mirror = (edges) => edges.map((_, k) => edges[(2 * edges.length - 2 - k) % edges.length]);
function genRectL(r, i) {
  const W = 54, H = 29, u = 'см', o = {};
  let pts, P, S, key;
  if (i % 3 === 0) {
    const a = r.int(3, 10), b = r.int(2, 9); if (a === b) return null;
    pts = fit(rectPts(a, b), W, H, 9, 4.5); o.labels = [null, L(b, u), L(a, u), null];
    P = 2 * (a + b); S = a * b; key = `R${a}x${b}`;
  } else {
    const Wd = r.int(4, 10), Ht = r.int(4, 9), w = r.int(2, Wd - 2), h = r.int(2, Ht - 2);
    if (Wd * Ht > 90) return null;
    // true lengths for the labels, schematic proportions for the drawing (a big notch keeps the inner labels apart)
    const len = [Wd - w, h, w, Ht - h, Wd, Ht];
    const DW = Math.min(1.8, Math.max(1.1, Wd / Ht)), fw = Math.min(0.6, Math.max(0.38, w / Wd)), fh = Math.min(0.6, Math.max(0.4, h / Ht));
    let raw = [[0, 0], [DW * (1 - fw), 0], [DW * (1 - fw), fh], [DW, fh], [DW, 1], [0, 1]];   // notch at top-right
    const corner = r.int(0, 3);
    let lab = len.slice();
    o.inward = [false, false, true, false, false, false];   // horizontal notch side: label inside the figure
    if (corner & 1) { raw = raw.map((p) => [DW - p[0], p[1]]).reverse(); lab = mirror(lab); o.inward = mirror(o.inward); }
    if (corner & 2) { raw = raw.map((p) => [p[0], 1 - p[1]]).reverse(); lab = mirror(lab); o.inward = mirror(o.inward); }
    pts = fit(raw, W, H, 9, 4.5);
    o.labels = lab.map((v) => L(v, u));
    P = 2 * (Wd + Ht); S = Wd * Ht - w * h; key = `L${[Wd, Ht, w, h, corner].join('.')}`;
  }
  return { key, ans: P, area: S,
    html: cell(svgOpen(W, H) + polygon(pts, o) + '</svg>', aline(`P =${blank(`${P} ${u}`)}`, `S =${blank(`${S} ${SQ} ${u}`)}`)) };
}

// 6. Line, ray or segment
function genLines(r, i) {
  const kind = ['seg', 'ray', 'line'][i % 3], W = 54, H = 15;
  const th = r.real(-0.3, 0.3), ux = Math.cos(th), uy = Math.sin(th), cx = W / 2, cy = H / 2 + 1.2;
  const nx = uy, ny = -ux;   // label side (up)
  const pick = r.shuffle(LETTERS.slice()), p1 = pick[0], p2 = pick[1];
  const at = (t) => [cx + ux * t, cy + uy * t];
  let s = svgOpen(W, H), P1, P2, name;
  if (kind === 'seg') {
    P1 = at(-15); P2 = at(15); s += seg(P1, P2, 0.45);
    name = `отсечка ${p1}${p2}`;
  } else if (kind === 'ray') {
    const dir = r.chance(0.5) ? 1 : -1;
    P1 = at(-17 * dir); P2 = at(3 * dir); s += seg(P1, at(25 * dir), 0.45);
    name = `лъч ${p1}${p2}`;
  } else {
    P1 = at(-9); P2 = at(9); s += seg(at(-25), at(25), 0.45);
    name = `права ${p1}${p2}`;
  }
  const big = ' font-size="3.8"';
  s += dot(P1) + dot(P2) + letter(P1[0] + nx * 3, P1[1] + ny * 3, p1, big) + letter(P2[0] + nx * 3, P2[1] + ny * 3, p2, big) + '</svg>';
  return { key: kind + p1 + p2, ans: name, html: cell(s, aline(blank(name, 'w'))) };
}

// 7. How many segments are there?
function genCount(r, i) {
  const kind = ['pts', 'tri', 'pts', 'quadDiag', 'cevian', 'pts'][i % 6], W = 54, H = 19;
  const letters = r.shuffle(LETTERS.slice());
  let s = svgOpen(W, H), ans, key;
  if (kind === 'pts') {
    const n = r.int(3, 5), th = r.real(-0.15, 0.15), xs = [0];
    let total = 0;
    for (let k = 1; k < n; k++) { total += r.real(0.7, 1.3); xs.push(total); }
    const len = 44, pts = xs.map((x) => {
      const t = x / total * len - len / 2;
      return [W / 2 + Math.cos(th) * t, H / 2 + 2 + Math.sin(th) * t];
    });
    s += seg(pts[0], pts[n - 1], 0.45);
    pts.forEach((p, k) => { s += dot(p) + letter(p[0] + Math.sin(th) * 3.2, p[1] - Math.cos(th) * 3.2, letters[k], ' font-size="3.8"'); });
    ans = n * (n - 1) / 2; key = `p${n}${letters.slice(0, n).join('')}`;
  } else {
    let raw;
    if (kind === 'tri') { raw = rotate(triFromSides(r.int(5, 8), r.int(5, 8), r.int(6, 9)), r.real(-0.3, 0.3)); ans = 3; }
    else if (kind === 'quadDiag') { raw = blobPts(r, 4); ans = 5; }
    else { raw = triFromSides(r.int(6, 8), r.int(6, 8), r.int(7, 9)); ans = 6; }
    const pts = fit(raw, W, H, 6, 3.5), vl = letters.slice(0, pts.length);
    s += polygon(pts, { vlabels: vl });
    if (kind === 'quadDiag') s += seg(pts[0], pts[2], 0.4);
    if (kind === 'cevian') {
      const t = r.real(0.35, 0.65), D = [pts[1][0] + (pts[2][0] - pts[1][0]) * t, pts[1][1] + (pts[2][1] - pts[1][1]) * t];
      const c = centroid(pts), dx = D[0] - c[0], dy = D[1] - c[1], dl = Math.hypot(dx, dy) || 1;
      s += seg(pts[0], D, 0.4) + dot(D) + letter(D[0] + dx / dl * 2.8, D[1] + dy / dl * 2.8, letters[3]);
    }
    for (const p of pts) s += dot(p);
    key = kind + vl.join('');
  }
  s += '</svg>';
  return { key, ans, html: cell(s, aline(`Отсечки:${blank(ans, 's')}`)) };
}

// 8. Kinds of angles and triangles
function genKinds(r, i) {
  const kind = ['angle', 'triSides', 'triAngles'][i % 3], W = 30, H = 25;
  let s = svgOpen(W, H), opts, ok, key;
  if (kind === 'angle') {
    const t = r.int(0, 2), deg = t === 0 ? r.int(25, 70) : t === 1 ? 90 : r.int(110, 155);
    const base = r.real(0, Math.PI * 2), a1 = base, a2 = base - deg * Math.PI / 180, len = 13;
    const p = fit([[0, 0], [Math.cos(a1) * len, Math.sin(a1) * len], [Math.cos(a2) * len, Math.sin(a2) * len]], W, H, 2.5, 2.5);
    s += seg(p[0], p[1], 0.45) + seg(p[0], p[2], 0.45) + dot(p[0]);
    opts = ['остър', 'прав', 'тъп']; ok = t; key = `a${deg}.${Math.round(base * 10)}`;
  } else if (kind === 'triSides') {
    const t2 = r.int(0, 2);
    let A, B, C;
    if (t2 === 2) { A = B = C = r.int(3, 20); }
    else if (t2 === 1) { A = B = r.int(4, 20); C = r.int(3, 2 * A - 2); if (C === A) return null; }
    else { A = r.int(4, 25); B = r.int(4, 25); C = r.int(4, 25); if (A === B || B === C || A === C) return null; }
    if (!triAngleOK(A, B, C, 25)) return null;
    const u = r.pick(['см', 'мм', 'дм']);
    const pts = fit(rotate(triFromSides(A, B, C), r.pick([0, 0, Math.PI])), W, H, 7, 4);
    s += polygon(pts, { labels: [L(C, u), L(A, u), L(B, u)] });
    opts = ['разностранен', 'равнобедрен', 'равностранен']; ok = t2; key = `s${[A, B, C].join('.')}`;
  } else {
    const t3 = r.int(0, 2);
    let al, be;
    if (t3 === 0) { al = r.int(45, 75); be = r.int(45, 75); if (al + be < 100) return null; }
    else if (t3 === 1) {
      const which = r.int(0, 2);
      if (which === 2) { al = r.int(30, 60); be = 90 - al; }
      else { al = which ? r.int(30, 60) : 90; be = which ? 90 : r.int(30, 60); }
    } else { al = r.int(105, 135); be = r.int(15, 180 - al - 20); }
    s += polygon(fit(rotate(triFromAngles(al, be), r.real(0, Math.PI * 2)), W, H, 2, 2));
    opts = ['остроъгълен', 'правоъгълен', 'тъпоъгълен']; ok = t3; key = `g${al}.${be}`;
  }
  s += '</svg>';
  return { key, ans: opts[ok],
    html: `<div class="cell side">${s}<div class="opts">${opts.map((o, k) => `<span${k === ok ? ' class="ok"' : ''}>${o}</span>`).join('')}</div></div>` };
}

// 9. Units of length
function genUnits(r, i) {
  let a, b, n, html, ans;
  switch (i % 10) {
    case 0: a = r.int(1, 9); ans = 10 * a; html = `${a} дм =${blank(ans, 's')}см`; break;
    case 1: a = 10 * r.int(1, 9); ans = a / 10; html = `${a} мм =${blank(ans, 's')}см`; break;
    case 2: a = r.int(1, 9); ans = 10 * a; html = `${a} см =${blank(ans, 's')}мм`; break;
    case 3: a = r.int(1, 9); b = r.int(1, 9); ans = 10 * a + b; html = `${a} см ${b} мм =${blank(ans, 's')}мм`; break;
    case 4: n = r.int(11, 99); if (n % 10 === 0) return null; ans = n; html = `${n} мм =${blank(Math.floor(n / 10), 's')}см${blank(n % 10, 's')}мм`; break;
    case 5: a = r.int(1, 9); b = r.int(1, 9); ans = 10 * a + b; html = `${a} дм ${b} см =${blank(ans, 's')}см`; break;
    case 6: a = r.int(1, 9); ans = 10 * a; html = `${a} м =${blank(ans, 's')}дм`; break;
    case 7: n = r.int(11, 99); if (n % 10 === 0) return null; ans = n; html = `${n} см =${blank(Math.floor(n / 10), 's')}дм${blank(n % 10, 's')}см`; break;
    case 8: a = r.int(1, 9); ans = 100 * a; html = `${a} м =${blank(ans, 's')}см`; break;
    default: a = 10 * r.int(1, 9); ans = a / 10; html = `${a} см =${blank(ans, 's')}дм`;
  }
  return { key: html.replace(/<[^>]+>/g, ''), ans, html: `<div class="task compact">${html}</div>` };
}

// 10. Same perimeter, different area (a table; it counts as two answers)
function genTable(r) {
  const half = r.int(6, 10), P = 2 * half, cols = [];
  for (let a = 1; a <= Math.floor(half / 2); a++) cols.push(a);
  const best = cols[cols.length - 1];
  const row = (head, f) => `<tr><th>${head}</th>${cols.map((a) => `<td>${f(a)}</td>`).join('')}</tr>`;
  const ans = (v) => `<span class="ans">${v}</span>`;
  return { key: `T${P}`, points: 2, ans: best * (half - best),
    html: `<div class="cell"><table class="pt">${row('a (см)', (a) => a)}${row('b (см)', (a) => ans(half - a))}` +
      `${row(`S (${SQ} см)`, (a) => ans(a * (half - a)))}</table>` +
      `<div class="tq">P = ${P} см. Най-голямо S: a =${blank(best, 's')}, b =${blank(half - best, 's')}</div></div>` };
}

// 11. Measure with a ruler (drawn at real size)
function genRuler(r, i) {
  const kind = ['tri', 'rect', 'broken'][i % 3], W = 58, H = 36, letters = ['A', 'B', 'C', 'D', 'E'];
  let s = svgOpen(W, H), sides, pts, name;
  if (kind === 'rect') {
    const w = r.int(3, 5), h = r.int(2, 3);
    pts = center(rectPts(w * 10, h * 10), W, H);
    s += polygon(pts, { vlabels: letters.slice(0, 4) });
    sides = [w, h, w, h]; name = 'P';
  } else if (kind === 'tri') {
    const A = r.int(3, 6), B = r.int(3, 6), C = r.int(4, 6);
    if (!triAngleOK(A, B, C, 25)) return null;
    pts = center(rotate(triFromSides(A * 10, B * 10, C * 10), r.pick([0, Math.PI])), W, H);
    const bb = bbox(pts); if (bb.w > W - 8 || bb.h > H - 8) return null;
    s += polygon(pts, { vlabels: letters.slice(0, 3) });
    sides = [A, B, C]; name = 'P';
  } else {   // broken line: three pieces of whole centimetres
    const ls = [r.int(1, 3), r.int(2, 3), r.int(1, 3)], ang = r.real(-0.6, -0.2), pp = [[0, 0]];
    ls.forEach((l, k) => {
      const a = k % 2 ? -ang : ang, last = pp[pp.length - 1];
      pp.push([last[0] + Math.cos(a) * l * 10, last[1] + Math.sin(a) * l * 10]);
    });
    pts = center(pp, W, H);
    const b2 = bbox(pts); if (b2.w > W - 6 || b2.h > H - 8) return null;
    for (let k = 0; k < 3; k++) s += seg(pts[k], pts[k + 1], 0.4);
    pts.forEach((p, k) => { s += dot(p) + letter(p[0], p[1] + (k % 2 ? 3.2 : -3.2), letters[k]); });
    sides = ls; name = 'Дължина';
  }
  s += '</svg>';
  const total = sum(sides);
  return { key: kind + sides.join('.'), ans: total, html: cell(s, aline(`${name} =${blank(`${total} см`)}`)) };
}

/* ---------- sections ---------- */
export const sheet = {
  id: 'g3-geo',
  defaults: ['per', 'mis', 'psh', 'grd', 'lin', 'kin'],
  core: ['per', 'mis'],   // a random mix keeps perimeter and missing side, and adds 2–4 other kinds
  extra: [2, 4],
  sections: [
    { id: 'per', cols: 4, rowH: 33, weight: 1.6, make: genPerimeter },
    { id: 'mis', cols: 4, rowH: 37, weight: 1.6, make: genMissing },
    { id: 'psh', cols: 2, rowH: 9.5, weight: 1, make: genPerimShort },
    { id: 'grd', cols: 4, rowH: 32, weight: 1, make: genGrid },
    { id: 'rl', cols: 3, rowH: 38, weight: 0.8, make: genRectL },
    { id: 'lin', cols: 3, rowH: 23, weight: 0.8, make: genLines },
    { id: 'cnt', cols: 3, rowH: 27, weight: 0.7, make: genCount },
    { id: 'kin', cols: 3, rowH: 27, weight: 0.9, make: genKinds },
    { id: 'uni', cols: 3, rowH: 9.5, weight: 1, make: genUnits },
    { id: 'tab', cols: 2, rowH: 31, weight: 0.5, grow: false, make: genTable },
    { id: 'rul', cols: 3, rowH: 43, weight: 0.5, make: genRuler },
  ],
};
