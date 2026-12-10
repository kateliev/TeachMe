/*! TeachMe — Математика · SVG figures for sheets: polygons with labels, triangles, grids · PolyForm Noncommercial 1.0.0 */
// All coordinates are in mm. The figures draw in currentColor; the colours come from shared/css/sheet.css
// (.shade for filled cells, .gl for grid lines), so they follow the palette and print in the light colours.

export const FS = 3.4;   // label size, mm
export const n2 = (x) => Math.round(x * 100) / 100;

export const svgOpen = (w, h) => `<svg class="fig" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}" aria-hidden="true">`;
export const txt = (x, y, s, extra = '') =>
  `<text x="${n2(x)}" y="${n2(y)}" font-size="${FS}" text-anchor="middle" dy="0.35em"${extra}>${s}</text>`;
export const seg = (a, b, w = 0.35, extra = '') =>
  `<line x1="${n2(a[0])}" y1="${n2(a[1])}" x2="${n2(b[0])}" y2="${n2(b[1])}" stroke="currentColor" stroke-width="${w}" stroke-linecap="round"${extra}/>`;
export const dot = (p) => `<circle cx="${n2(p[0])}" cy="${n2(p[1])}" r="0.65"/>`;

export function bbox(pts) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
/** Scales and centres the points into a W×H box with margins mx, my. */
export function fit(pts, W, H, mx, my) {
  const b = bbox(pts);
  const s = Math.min((W - 2 * mx) / (b.w || 1), (H - 2 * my) / (b.h || 1));
  const ox = (W - b.w * s) / 2, oy = (H - b.h * s) / 2;
  return pts.map((p) => [ox + (p[0] - b.x0) * s, oy + (p[1] - b.y0) * s]);
}
/** Places the points at real size (1 unit = 1 mm), centred in the box. */
export function center(pts, W, H) {
  const b = bbox(pts), ox = (W - b.w) / 2 - b.x0, oy = (H - b.h) / 2 - b.y0;
  return pts.map((p) => [p[0] + ox, p[1] + oy]);
}
export function rotate(pts, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return pts.map((p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]);
}
export function inside(pts, x, y) {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const a = pts[i], b = pts[j];
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
}
export function centroid(pts) {
  let x = 0, y = 0;
  for (const p of pts) { x += p[0]; y += p[1]; }
  return [x / pts.length, y / pts.length];
}

/**
 * A polygon with optional side labels, equal-side ticks and vertex letters.
 * o: {fill, labels[i], ticks[i], inward[i] (label inside the figure), vlabels[i]}; side i runs from pts[i] to pts[i+1].
 */
export function polygon(pts, o = {}) {
  const n = pts.length;
  let s = `<polygon points="${pts.map((p) => `${n2(p[0])},${n2(p[1])}`).join(' ')}" fill="${o.fill || 'none'}" stroke="currentColor" stroke-width="0.4" stroke-linejoin="round"/>`;
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
    const ux = dx / L, uy = dy / L;
    let nx = uy, ny = -ux;
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (inside(pts, mx + nx * 0.6, my + ny * 0.6) !== !!(o.inward && o.inward[i])) { nx = -nx; ny = -ny; }
    const k = o.ticks ? o.ticks[i] : 0;
    for (let j = 0; j < k; j++) {
      const t = (j - (k - 1) / 2) * 0.9, cx = mx + ux * t, cy = my + uy * t;
      s += seg([cx - nx * 1.1, cy - ny * 1.1], [cx + nx * 1.1, cy + ny * 1.1], 0.35);
    }
    const lab = o.labels ? o.labels[i] : null;
    if (lab) {
      const plain = String(lab).replace(/<[^>]+>/g, '');
      const tw = plain.length * FS * 0.5;
      const off = 1.3 + Math.abs(nx) * tw / 2 + Math.abs(ny) * FS * 0.45;
      s += txt(mx + nx * off, my + ny * off, lab, lab === '?' ? ' font-weight="700" font-size="4.2"' : '');
    }
  }
  if (o.vlabels) {
    const c = centroid(pts);
    pts.forEach((p, i) => {
      if (!o.vlabels[i]) return;
      const dx = p[0] - c[0], dy = p[1] - c[1], L = Math.hypot(dx, dy) || 1;
      s += txt(p[0] + dx / L * 2.6, p[1] + dy / L * 2.6, o.vlabels[i], ' font-style="italic"');
    });
  }
  return s;
}

/* ---------- shapes ---------- */
/** A triangle from its sides: BC = a, AC = b, AB = c. Returns A, B, C with AB on the x axis. */
export function triFromSides(a, b, c) {
  const x = (b * b + c * c - a * a) / (2 * c);
  const y = Math.sqrt(Math.max(0, b * b - x * x));
  return [[0, 0], [c, 0], [x, -y]];
}
/** True if the sides make a triangle whose every angle is more than minDeg. */
export function triAngleOK(a, b, c, minDeg) {
  if (a + b <= c || a + c <= b || b + c <= a) return false;
  const m = minDeg * Math.PI / 180;
  const ang = (x, y, z) => Math.acos((y * y + z * z - x * x) / (2 * y * z));
  return ang(a, b, c) > m && ang(b, a, c) > m && ang(c, a, b) > m;
}
/** A triangle from the angles at A and B (degrees), AB = 1. */
export function triFromAngles(al, be) {
  const a = al * Math.PI / 180, b = be * Math.PI / 180;
  const ac = Math.sin(b) / Math.sin(a + b);
  return [[0, 0], [1, 0], [Math.cos(a) * ac, -Math.sin(a) * ac]];
}
export const rectPts = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
/** An irregular convex polygon with n corners. */
export function blobPts(r, n) {
  const pts = [], base = r.real(0, Math.PI * 2);
  for (let i = 0; i < n; i++) {
    const a = base + i * 2 * Math.PI / n + r.real(-0.35, 0.35);
    const rad = r.real(0.75, 1);
    pts.push([Math.cos(a) * rad * 1.5, Math.sin(a) * rad]);
  }
  return pts;
}
