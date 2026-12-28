/*! TeachMe — Състезателна математика · figures as SVG: отсечки, триъгълници, мрежи, пътища, везни, таблица, кръгове, кубчета, път, стълба · PolyForm Noncommercial 1.0.0 */
// Every function returns markup made from numbers and from the fixed words of this file's callers (names, letters),
// never from the content data: a problem in content/problems.yaml names a figure by its type and numbers only.
// Strokes use currentColor; fills use the classes in shared/css/app.css (.shade, .accent, .muted-fill).

const n2 = (x) => Math.round(x * 100) / 100;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svg = (w, h, body) => `<svg viewBox="0 0 ${n2(w)} ${n2(h)}" font-size="5" aria-hidden="true">${body}</svg>`;
const line = (x1, y1, x2, y2, w = 0.6, extra = '') =>
  `<line x1="${n2(x1)}" y1="${n2(y1)}" x2="${n2(x2)}" y2="${n2(y2)}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
const text = (x, y, s, size = 5, anchor = 'middle', extra = '') =>
  `<text x="${n2(x)}" y="${n2(y)}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central"${extra}>${esc(s)}</text>`;
const rect = (x, y, w, h, cls = '', extra = '') =>
  `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(h)}" class="${cls}" stroke="currentColor" stroke-width="0.5"${extra}/>`;
const dot = (x, y, r = 1.2) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${r}" fill="currentColor"/>`;

export const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З'];

/**
 * A bar model: rows of bars made of parts, each part {len, label?, shade?}; `total` (a label) draws a brace on the right
 * over all rows. Lengths are in any unit: the longest row fills the width.
 */
export function bars(rows, { total = null } = {}) {
  const longest = Math.max(...rows.map((r) => r.parts.reduce((a, p) => a + p.len, 0)));
  const X0 = 22, W = 92, H = 10, G = 7, k = W / longest;
  let s = '';
  rows.forEach((r, i) => {
    const y = 4 + i * (H + G);
    s += text(X0 - 3, y + H / 2, r.label, 4.6, 'end');
    let x = X0;
    for (const p of r.parts) {
      s += rect(x, y, p.len * k, H, p.shade ? 'shade' : 'muted-fill');
      if (p.label != null) s += text(x + (p.len * k) / 2, y + H / 2, p.label, 4.4, 'middle', ' font-weight="700"');
      x += p.len * k;
    }
  });
  const h = 4 + rows.length * (H + G) - G + 4;
  if (total != null) {
    const xb = X0 + W + 3;
    s += `<path d="M${xb} 4 q3 0 3 3 V${n2(h / 2 - 2)} q0 2 2 2 q-2 0 -2 2 V${n2(h - 7)} q0 3 -3 3" fill="none" stroke="currentColor" stroke-width="0.5"/>`;
    s += text(xb + 7, h / 2, total, 5, 'start', ' font-weight="700"');
  }
  return svg(X0 + W + (total != null ? 24 : 4), h, s);
}

/** A triangle cut by lines from the top vertex into `parts` pieces; with layers = 2 a line across cuts it once more. */
export function fan(parts, layers = 1) {
  const A = [60, 4], L = [6, 66], R = [114, 66];
  let s = '';
  const at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let i = 0; i <= parts; i++) {
    const B = at(L, R, i / parts);
    s += line(A[0], A[1], B[0], B[1], 0.6);
  }
  s += line(L[0], L[1], R[0], R[1], 0.6);
  if (layers === 2) {
    const P = at(A, L, 0.55), Q = at(A, R, 0.55);
    s += line(P[0], P[1], Q[0], Q[1], 0.6);
  }
  return svg(120, 70, s);
}

/** n points on a line, named А, Б, В, … */
export function pointsOnLine(n) {
  const W = 110, x0 = 8, step = (W - 2 * x0) / (n - 1);
  let s = line(4, 10, W - 4, 10, 0.6);
  for (let i = 0; i < n; i++) s += dot(x0 + i * step, 10, 1.3) + text(x0 + i * step, 17, LETTERS[i], 4.6);
  return svg(W, 21, s);
}

/** A rectangle of cols × rows equal squares. */
export function grid(cols, rows) {
  const c = Math.min(90 / cols, 60 / rows), w = cols * c, h = rows * c;
  let s = rect(3, 3, w, h, 'muted-fill');
  for (let i = 1; i < cols; i++) s += line(3 + i * c, 3, 3 + i * c, 3 + h, 0.5);
  for (let j = 1; j < rows; j++) s += line(3, 3 + j * c, 3 + w, 3 + j * c, 0.5);
  return svg(w + 6, h + 6, s);
}

/** Streets of a cols × rows block town: A at the bottom left, B at the top right. */
export function streets(cols, rows) {
  const c = Math.min(80 / cols, 50 / rows), x0 = 10, y0 = 6, w = cols * c, h = rows * c;
  let s = '';
  for (let i = 0; i <= cols; i++) s += line(x0 + i * c, y0, x0 + i * c, y0 + h, 0.7);
  for (let j = 0; j <= rows; j++) s += line(x0, y0 + j * c, x0 + w, y0 + j * c, 0.7);
  for (let i = 0; i <= cols; i++) for (let j = 0; j <= rows; j++) s += dot(x0 + i * c, y0 + j * c, 1);
  s += text(x0 - 5, y0 + h + 3, 'A', 5.5, 'middle', ' font-weight="700"') + text(x0 + w + 5, y0 - 2, 'B', 5.5, 'middle', ' font-weight="700"');
  return svg(w + 20, h + 12, s);
}

const SHAPE = {
  tri: (x, y) => `<polygon points="${n2(x)},${n2(y - 4.4)} ${n2(x + 4.4)},${n2(y + 3.4)} ${n2(x - 4.4)},${n2(y + 3.4)}" class="shade" stroke="currentColor" stroke-width="0.5"/>`,
  sq: (x, y) => rect(x - 3.7, y - 3.7, 7.4, 7.4, 'accent', ' fill-opacity="0.8"'),
  ci: (x, y) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="3.9" class="muted-fill" stroke="currentColor" stroke-width="0.5"/>`,
};

/**
 * Balanced scales, two in a row: each {left: [shape…], right: [shape…], rightText?}; shapes 'tri' | 'sq' | 'ci'.
 * A pan holds up to 4 shapes in a row; more go in a second row above.
 */
export function scales(list) {
  const W = 88, H = 54;
  const one = (sc, ox, oy) => {
    const pan = (items, cx, label) => {
      let s = line(cx - 19, oy + 32, cx + 19, oy + 32, 0.9) + line(cx - 17, oy + 32, cx, oy + 12, 0.35) + line(cx + 17, oy + 32, cx, oy + 12, 0.35);
      const rows = Math.ceil(items.length / 4);
      items.forEach((it, i) => {
        const row = Math.floor(i / 4), inRow = row === rows - 1 ? items.length - row * 4 : 4;
        SHAPE[it] && (s += SHAPE[it](cx + ((i % 4) - (inRow - 1) / 2) * 9, oy + 27 - row * 9));
      });
      if (label) s += rect(cx - 11, oy + 21, 22, 10, 'muted-fill', ' rx="1.5"') + text(cx, oy + 26, label, 5, 'middle', ' font-weight="700"');
      return s;
    };
    return line(ox + 44, oy + 12, ox + 44, oy + 50, 0.9) + line(ox + 33, oy + 50, ox + 55, oy + 50, 1.1) + line(ox + 22, oy + 12, ox + 66, oy + 12, 1)
      + `<circle cx="${ox + 44}" cy="${oy + 12}" r="1.8" fill="currentColor"/>`
      + pan(sc.left, ox + 22, null) + pan(sc.right, ox + 66, sc.rightText || null);
  };
  const cols = Math.min(2, list.length), rows = Math.ceil(list.length / 2);
  return svg(cols * W, rows * H, list.map((sc, i) => one(sc, (i % 2) * W + (list.length % 2 && i === list.length - 1 && list.length > 1 ? W / 2 : 0), Math.floor(i / 2) * H)).join(''));
}

/** An empty table to fill in: rows = names, cols = things (HTML, the words come from the generator's own lists). */
export function logicTable(rows, cols) {
  return `<table><tr><th></th>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${
    rows.map((r) => `<tr><th>${esc(r)}</th>${cols.map(() => '<td>&nbsp;</td>').join('')}</tr>`).join('')}</table>`;
}

// --- grade IV -----------------------------------------------------------------------------------------

/** Two or three circles that overlap, each with its name above or below (the names come from the generator's lists). */
export function venn(labels) {
  const three = labels.length === 3;
  const C = three ? [[44, 30], [76, 30], [60, 56]] : [[46, 30], [74, 30]];
  const r = three ? 22 : 24;
  let s = C.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" class="muted-fill" fill-opacity="0.45" stroke="currentColor" stroke-width="0.6"/>`).join('');
  const at = three ? [[30, 4, 'middle'], [90, 4, 'middle'], [60, 83, 'middle']] : [[34, 2, 'middle'], [86, 2, 'middle']];
  labels.forEach((l, i) => { s += text(at[i][0], at[i][1], l, 4.6, at[i][2], ' font-weight="700"'); });
  return svg(120, three ? 87 : 58, s);
}

/** A box of a × b × c small cubes (a cube when all three are equal), drawn in three visible faces with their grid. */
export function cubeBox(a, b = a, c = a) {
  const s = 56 / Math.max(a + b, 2 * c, 4) * 1.3, ex = [0.866 * s, 0.5 * s], ey = [-0.866 * s, 0.5 * s];
  const ox = b * 0.866 * s + 3, oy = c * s + 3;
  const P = (x, y, z) => [ox + x * ex[0] + y * ey[0], oy + x * ex[1] + y * ey[1] - z * s];
  const poly = (pts, cls) => `<polygon points="${pts.map((p) => p.map(n2).join(',')).join(' ')}" class="${cls}" stroke="currentColor" stroke-width="0.6"/>`;
  const seg = (p, q) => line(p[0], p[1], q[0], q[1], 0.35);
  let out = poly([P(0, 0, c), P(a, 0, c), P(a, b, c), P(0, b, c)], 'muted-fill')
    + poly([P(a, 0, 0), P(a, b, 0), P(a, b, c), P(a, 0, c)], 'shade')
    + poly([P(0, b, 0), P(a, b, 0), P(a, b, c), P(0, b, c)], 'muted-fill');
  for (let i = 1; i < a; i++) out += seg(P(i, 0, c), P(i, b, c)) + seg(P(i, b, 0), P(i, b, c));
  for (let j = 1; j < b; j++) out += seg(P(0, j, c), P(a, j, c)) + seg(P(a, j, 0), P(a, j, c));
  for (let k = 1; k < c; k++) out += seg(P(a, 0, k), P(a, b, k)) + seg(P(0, b, k), P(a, b, k));
  const w = (a + b) * 0.866 * s + 6, h = (a + b) * 0.5 * s + c * s + 6;
  return svg(w, h, out);
}

/** A 3 × 3 square of numbers; null shows an empty cell, '?' the cell asked for (HTML). */
export function numberSquare(cells) {
  const td = (v) => `<td>${v == null ? '&nbsp;' : esc(v)}</td>`;
  return `<table>${[0, 1, 2].map((r) => `<tr>${cells.slice(3 * r, 3 * r + 3).map(td).join('')}</tr>`).join('')}</table>`;
}

/** A column sum with hidden digits: rows are strings of digits, '*' or letters; the last row is the result (HTML). */
export function columnRebus(rows, op = '+') {
  const w = Math.max(...rows.map((r) => r.length)) + 1;
  const pad = (s) => s.padStart(w, ' ').split('');
  const row = (cells, cls = '') => `<tr class="${cls}">${cells.map((c) => `<td>${c === ' ' ? '' : esc(c)}</td>`).join('')}</tr>`;
  const body = rows.slice(0, -1).map((r, i) => {
    const cells = pad(r);
    if (i === rows.length - 2) { cells[0] = op === '-' ? '−' : '+'; return row(cells, 'line'); }
    return row(cells);
  }).join('');
  return `<table class="column-calc">${body}${row(pad(rows[rows.length - 1]))}</table>`;
}

/** A road from А to Б with its length; kind 'meet' (towards each other), 'chase' (one behind the other), 'apart'. */
export function road(label, kind = 'meet') {
  const y = 16, x0 = 10, x1 = 110;
  const arrow = (x, dir) => `<path d="M${x} ${y - 7} h${dir * 10} l${-dir * 3} -2 m${dir * 3} 2 l${-dir * 3} 2" fill="none" stroke="currentColor" stroke-width="0.7" stroke-linecap="round"/>`;
  let s = line(x0, y, x1, y, 0.8) + dot(x0, y, 1.5) + dot(x1, y, 1.5) + text(x0, y + 7, 'А', 5, 'middle', ' font-weight="700"') + text(x1, y + 7, 'Б', 5, 'middle', ' font-weight="700"');
  if (label) s += text(60, y + 7, label, 4.6);
  if (kind === 'meet') s += arrow(x0 + 2, 1) + arrow(x1 - 2, -1);
  else if (kind === 'chase') s += arrow(x0 + 2, 1) + arrow(x0 + 36, 1);
  else s += arrow(58, -1) + arrow(62, 1);
  return svg(120, 27, s);
}

/** A staircase of n columns of squares: column i has i squares (from the left). */
export function stairs(n) {
  const c = Math.min(60 / n, 14), h = n * c;
  let s = '';
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) s += rect(3 + i * c, 3 + h - (j + 1) * c, c, c, 'muted-fill');
  return svg(n * c + 6, h + 6, s);
}

/** A figure from its spec in the content data: only a type and numbers. */
export function fromSpec(f) {
  if (!f) return null;
  const n = (x) => Math.max(1, Math.min(8, Math.floor(Number(x) || 1)));
  switch (f.type) {
    case 'fan': return fan(n(f.parts), f.layers === 2 ? 2 : 1);
    case 'points': return pointsOnLine(n(f.n));
    case 'grid': return grid(n(f.cols), n(f.rows));
    case 'streets': return streets(n(f.cols), n(f.rows));
    case 'cube': return cubeBox(n(f.a), n(f.b ?? f.a), n(f.c ?? f.a));
    case 'stairs': return stairs(n(f.n));
    default: return null;
  }
}
export const FIGURE_TYPES = ['fan', 'points', 'grid', 'streets', 'cube', 'stairs'];
