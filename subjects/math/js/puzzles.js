/*! TeachMe — Математика · number puzzles: pyramid, triangle, magic square, sudoku, inequalities, reach the target · PolyForm Noncommercial 1.0.0 */
// Pure functions (no DOM), so the tests can check that every puzzle has exactly one answer. A board is
// {w, h, cells: [{x, y, w, h, answer, given, round?}], lines?: svg markup in board units, marks?: [{x, y, text}]}
// and is drawn by shared/js/ui/cells.js.
import { crosses, lowOf } from './arith.js';

// --- sums: v[i] + v[j] = v[k] ----------------------------------------------------------------------------------
/** Fill the unknown cells from the sums where two of the three numbers are known. null if it gets stuck. */
export function solveSums(values, known, sums) {
  const v = values.map((x, i) => (known[i] ? x : null));
  for (let changed = true; changed;) {
    changed = false;
    for (const [i, j, k] of sums) {
      const miss = [i, j, k].filter((n) => v[n] == null);
      if (miss.length !== 1) continue;
      const m = miss[0];
      v[m] = m === k ? v[i] + v[j] : m === i ? v[k] - v[j] : v[k] - v[i];
      if (v[m] < 0) return null;
      changed = true;
    }
  }
  return v.every((x) => x != null) ? v : null;
}

/** Pick `n` cells to hide so that the sums still give them back; `can(i)` says which cells may be hidden. */
export function hideSolvable(rng, values, sums, n, can = () => true) {
  const ids = values.map((_, i) => i).filter(can);
  for (let t = 0; t < 200; t++) {
    const hide = new Set(rng.shuffle(ids.slice()).slice(0, n));
    const known = values.map((_, i) => !hide.has(i));
    const got = solveSums(values, known, sums);
    if (got && got.every((x, i) => x === values[i])) return hide;
  }
  return null;
}

/** The additions of a sum puzzle keep to the skill: the range, round tens, carrying or not. */
function sumsFit(p, values, sums) {
  if (values.some((x) => x <= 0 || x > p.max)) return false;
  if (p.tens && values.some((x) => x % 10)) return false;
  const cr = sums.map(([i, j]) => crosses(values[i], '+', values[j]));
  if (p.cross === false && cr.some(Boolean)) return false;
  if (p.cross === true && !cr.some(Boolean)) return false;
  return Math.max(...values) >= lowOf(p.max);
}

// --- number pyramid ----------------------------------------------------------------------------------------------
/** Cells of a pyramid with `rows` rows, the top first; each cell is the sum of the two under it. */
export function pyramidShape(rows) {
  const cells = [], at = {};
  for (let r = 0; r < rows; r++) for (let i = 0; i <= r; i++) {
    at[`${r},${i}`] = cells.length;
    cells.push({ x: rows - r - 1 + 2 * i, y: r, w: 2, h: 1 });
  }
  const sums = [];
  for (let r = 0; r < rows - 1; r++) for (let i = 0; i <= r; i++) sums.push([at[`${r + 1},${i}`], at[`${r + 1},${i + 1}`], at[`${r},${i}`]]);
  return { w: 2 * rows, h: rows, cells, sums, bottom: cells.map((_, k) => k).filter((k) => cells[k].y === rows - 1) };
}

export function pyramidValues(shape, bottom) {
  const v = Array(shape.cells.length).fill(0);
  shape.bottom.forEach((k, i) => { v[k] = bottom[i]; });
  for (let s = shape.sums.length - 1; s >= 0; s--) { const [i, j, k] = shape.sums[s]; v[k] = v[i] + v[j]; }
  return v;
}

/** The size of a pyramid for a skill's range: 3 rows to 20, for round tens and for 1000 without carrying (four rows
 * without any carrying are too rare), else 4. */
export const pyramidRows = (p) => (p.max <= 20 || p.tens || (p.max >= 1000 && p.cross === false) ? 3 : 4);

/** A pyramid for a skill: {board, hide} or null. `blanks` cells are empty; they can be found one by one. */
export function makePyramid(rng, p, { blanks = 3, rows = pyramidRows(p) } = {}) {
  const shape = pyramidShape(rows);
  for (let t = 0; t < 4000; t++) {
    // a new spread every time: small bottoms with a big top, or one big bottom number and small ones
    const hi = 1 + rng.int(Math.max(1, Math.floor(p.max * 0.6)));
    const bottom = shape.bottom.map(() => (p.tens ? 10 * (1 + rng.int(Math.max(1, Math.floor(hi / 10)))) : 1 + rng.int(hi)));
    const values = pyramidValues(shape, bottom);
    if (!sumsFit(p, values, shape.sums)) continue;
    const hide = hideSolvable(rng, values, shape.sums, blanks);
    if (!hide) continue;
    return { board: boardOf(shape, values, hide), values, hide };
  }
  return null;
}

// --- number triangle ---------------------------------------------------------------------------------------------
/** Corners A (top), B, C and the sides AB, BC, CA outside them. */
export function triangleShape(cw = 1.6) {
  const A = [3, 1.1], B = [1.2, 4.2], C = [4.8, 4.2];
  // a side's number sits outside the middle of the side
  const out = (p, q, d) => {
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
    let nx = dy / len, ny = -dx / len;
    if ((mx + nx - 3) ** 2 + (my + ny - 3.2) ** 2 < (mx - 3) ** 2 + (my - 3.2) ** 2) { nx = -nx; ny = -ny; }
    return [mx + d * nx, my + d * ny];
  };
  const pts = [A, B, C, out(A, B, 1.15), out(B, C, 0.85), out(C, A, 1.15)];
  const cells = pts.map(([cx, cy], i) => ({ x: cx - cw / 2, y: cy - 0.5, w: cw, h: 1, round: i < 3 }));
  const lines = `<polygon points="${[A, B, C].map((q) => q.join(',')).join(' ')}" class="tri"/>`;
  return { w: 6, h: 5.6, cells, lines, sums: [[0, 1, 3], [1, 2, 4], [0, 2, 5]] };
}

export function makeTriangle(rng, p, { blanks = 3, corners = false } = {}) {
  const shape = triangleShape(p.max >= 1000 ? 1.9 : 1.6);
  for (let t = 0; t < 800; t++) {
    const hi = 1 + rng.int(Math.max(1, Math.floor(p.max / 2)));
    const c = [0, 1, 2].map(() => (p.tens ? 10 * (1 + rng.int(Math.max(1, Math.floor(hi / 10)))) : 1 + rng.int(hi)));
    const values = [...c, c[0] + c[1], c[1] + c[2], c[0] + c[2]];
    if (!sumsFit(p, values, shape.sums)) continue;
    // corners: all three corners empty, the sides given (the child has to reason, not only add or subtract)
    const hide = corners ? new Set([0, 1, 2]) : hideSolvable(rng, values, shape.sums, blanks);
    if (!hide) continue;
    return { board: boardOf(shape, values, hide), values, hide };
  }
  return null;
}

/** The corners from the three sides: (AB + CA − BC) : 2 and so on; null if they are not whole numbers. */
export function trianglesCorners([ab, bc, ca]) {
  const a = (ab + ca - bc) / 2, b = ab - a, c = ca - a;
  return [a, b, c].every((x) => Number.isInteger(x) && x > 0) ? [a, b, c] : null;
}

// --- magic square --------------------------------------------------------------------------------------------------
const LO_SHU = [2, 7, 6, 9, 5, 1, 4, 3, 8];
export const MAGIC_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const SYMMETRIES = [
  (r, c) => [r, c], (r, c) => [c, 2 - r], (r, c) => [2 - r, 2 - c], (r, c) => [2 - c, r],
  (r, c) => [r, 2 - c], (r, c) => [2 - r, c], (r, c) => [c, r], (r, c) => [2 - c, 2 - r],
];

export const isMagic = (v) => MAGIC_LINES.every((l) => l.reduce((s, i) => s + v[i], 0) === v[0] + v[1] + v[2]);

/** Fill the empty cells from the lines that miss only one number. */
export function solveMagic(values, known, sum) {
  const v = values.map((x, i) => (known[i] ? x : null));
  for (let changed = true; changed;) {
    changed = false;
    for (const l of MAGIC_LINES) {
      const miss = l.filter((i) => v[i] == null);
      if (miss.length !== 1) continue;
      v[miss[0]] = sum - l.filter((i) => i !== miss[0]).reduce((s, i) => s + v[i], 0);
      changed = true;
    }
  }
  return v.every((x) => x != null) ? v : null;
}

export function makeMagic(rng, p, { blanks = 3 } = {}) {
  for (let t = 0; t < 300; t++) {
    const m = p.max >= 1000 ? 10 * (1 + rng.int(5)) : 1 + rng.int(3);
    const c = p.max >= 1000 ? 10 * rng.int(15) : rng.int(16);
    const f = rng.pick(SYMMETRIES), values = Array(9);
    LO_SHU.forEach((x, i) => { const [r, col] = f(Math.floor(i / 3), i % 3); values[3 * r + col] = m * x + c; });
    const sum = values[0] + values[1] + values[2];
    if (sum > p.max) continue;
    const hide = new Set(rng.shuffle([...Array(9).keys()]).slice(0, blanks));
    const got = solveMagic(values, values.map((_, i) => !hide.has(i)), sum);
    if (!got || got.some((x, i) => x !== values[i])) continue;
    const G = 1.1;   // a cell and the gap after it
    const cells = values.map((_, i) => ({ x: (i % 3) * G, y: Math.floor(i / 3) * G, w: 1, h: 1 }));
    return { board: boardOf({ w: 2 * G + 1, h: 2 * G + 1, cells, lines: '' }, values, hide), values, hide, sum };
  }
  return null;
}

// --- sudoku ----------------------------------------------------------------------------------------------------------
/** Box size: 4 → 2 × 2, 6 → 2 rows × 3 columns. */
export const boxOf = (n) => (n === 4 ? [2, 2] : [2, 3]);

function units(n) {
  const [R, C] = boxOf(n), us = [];
  for (let r = 0; r < n; r++) us.push([...Array(n).keys()].map((c) => r * n + c));
  for (let c = 0; c < n; c++) us.push([...Array(n).keys()].map((r) => r * n + c));
  for (let br = 0; br < n / R; br++) for (let bc = 0; bc < n / C; bc++) {
    const u = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) u.push((br * R + r) * n + bc * C + c);
    us.push(u);
  }
  return us;
}

/** A solved grid: the usual pattern, then digits, rows in bands, bands, columns in stacks and stacks shuffled. */
export function sudokuSolution(rng, n) {
  const [R, C] = boxOf(n);
  const digits = rng.shuffle([...Array(n).keys()].map((d) => d + 1));
  const bands = rng.shuffle([...Array(n / R).keys()]), stacks = rng.shuffle([...Array(n / C).keys()]);
  const rows = bands.flatMap((b) => rng.shuffle([...Array(R).keys()]).map((r) => b * R + r));
  const cols = stacks.flatMap((s) => rng.shuffle([...Array(C).keys()]).map((c) => s * C + c));
  const g = [];
  for (const r of rows) for (const c of cols) g.push(digits[(C * (r % R) + Math.floor(r / R) + c) % n]);
  return g;
}

/**
 * Solve with the two first rules children learn: a cell with one possible digit, and a digit with one possible
 * place in a row, column or box. Returns the grid, or null if these rules get stuck.
 */
export function solveSudokuSimply(grid, n) {
  const g = grid.slice(), U = units(n), peers = g.map((_, i) => new Set(U.filter((u) => u.includes(i)).flat()));
  const cand = (i) => { const s = new Set([...Array(n).keys()].map((d) => d + 1)); peers[i].forEach((j) => s.delete(g[j])); return s; };
  for (let changed = true; changed;) {
    changed = false;
    for (let i = 0; i < g.length; i++) {
      if (g[i]) continue;
      const c = cand(i);
      if (!c.size) return null;
      if (c.size === 1) { g[i] = [...c][0]; changed = true; }
    }
    for (const u of U) for (let d = 1; d <= n; d++) {
      if (u.some((i) => g[i] === d)) continue;
      const places = u.filter((i) => !g[i] && cand(i).has(d));
      if (!places.length) return null;
      if (places.length === 1) { g[places[0]] = d; changed = true; }
    }
  }
  return g.every(Boolean) ? g : null;
}

/** A sudoku that the simple rules solve, with about `givens` digits shown. */
export function makeSudoku(rng, n, givens = n === 4 ? 8 : 18) {
  const sol = sudokuSolution(rng, n), g = sol.slice();
  for (const i of rng.shuffle([...g.keys()])) {
    if (g.filter(Boolean).length <= givens) break;
    const keep = g[i];
    g[i] = 0;
    if (!solveSudokuSimply(g, n)) g[i] = keep;
  }
  return { solution: sol, grid: g, board: sudokuBoard(n, sol, g) };
}

export function sudokuBoard(n, sol, grid) {
  const [R, C] = boxOf(n);
  let lines = '';
  for (let k = 1; k < n; k++) {
    lines += `<line x1="${k}" y1="0" x2="${k}" y2="${n}" class="${k % C ? 'thin' : 'thick'}"/>`;
    lines += `<line x1="0" y1="${k}" x2="${n}" y2="${k}" class="${k % R ? 'thin' : 'thick'}"/>`;
  }
  lines += `<rect x="0" y="0" width="${n}" height="${n}" class="frame"/>`;
  const cells = sol.map((v, i) => ({ x: i % n, y: Math.floor(i / n), w: 1, h: 1, answer: v, given: !!grid[i], flat: true }));
  return { w: n, h: n, cells, lines, digits: [...Array(n).keys()].map((d) => d + 1) };
}

// --- inequalities: a Latin square with < and > between neighbours ------------------------------------------------
/** Count the solutions (up to `limit`) of an n × n Latin square with the given digits and signs. */
export function countLatin(n, grid, signs, limit = 2) {
  const g = grid.slice();
  let count = 0;
  const ok = (i, d) => {
    const r = Math.floor(i / n), c = i % n;
    for (let k = 0; k < n; k++) if (g[r * n + k] === d || g[k * n + c] === d) return false;
    for (const s of signs) {
      if (s.a !== i && s.b !== i) continue;
      const other = s.a === i ? s.b : s.a, ov = g[other];
      if (!ov) continue;
      const [va, vb] = s.a === i ? [d, ov] : [ov, d];
      if (s.op === '<' ? !(va < vb) : !(va > vb)) return false;
    }
    return true;
  };
  const go = (i) => {
    if (count >= limit) return;
    if (i === g.length) { count++; return; }
    if (g[i]) { go(i + 1); return; }
    for (let d = 1; d <= n; d++) if (ok(i, d)) { g[i] = d; go(i + 1); g[i] = 0; }
  };
  for (let i = 0; i < g.length; i++) if (g[i]) { const d = g[i]; g[i] = 0; const good = ok(i, d); g[i] = d; if (!good) return 0; }
  go(0);
  return count;
}

export function makeInequalities(rng, n = 4, { signs: nSigns = 6, minGivens = 2 } = {}) {
  const digits = rng.shuffle([...Array(n).keys()].map((d) => d + 1));
  const rows = rng.shuffle([...Array(n).keys()]), cols = rng.shuffle([...Array(n).keys()]);
  const sol = [];
  for (const r of rows) for (const c of cols) sol.push(digits[(r + c) % n]);
  const pairs = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (c < n - 1) pairs.push([r * n + c, r * n + c + 1]);
    if (r < n - 1) pairs.push([r * n + c, (r + 1) * n + c]);
  }
  const signs = rng.shuffle(pairs).slice(0, nSigns).map(([a, b]) => ({ a, b, op: sol[a] < sol[b] ? '<' : '>' }));
  const g = sol.slice();
  for (const i of rng.shuffle([...g.keys()])) {
    if (g.filter(Boolean).length <= minGivens) break;
    const keep = g[i];
    g[i] = 0;
    if (countLatin(n, g, signs) !== 1) g[i] = keep;
  }
  return { solution: sol, grid: g, signs, board: inequalityBoard(n, sol, g, signs) };
}

export function inequalityBoard(n, sol, grid, signs) {
  const P = 1.6;   // a cell and the gap after it
  const cells = sol.map((v, i) => ({ x: (i % n) * P, y: Math.floor(i / n) * P, w: 1, h: 1, answer: v, given: !!grid[i] }));
  const marks = signs.map(({ a, b, op }) => {
    const ra = Math.floor(a / n), ca = a % n, across = Math.floor(b / n) === ra;
    // a sign between rows is turned: "<" pointing up is "∧", down is "∨"
    const text = across ? op : op === '<' ? '∧' : '∨';
    return across ? { x: ca * P + 1 + (P - 1) / 2, y: ra * P + 0.5, text } : { x: ca * P + 0.5, y: ra * P + 1 + (P - 1) / 2, text };
  });
  return { w: n * P - (P - 1), h: n * P - (P - 1), cells, marks, digits: [...Array(n).keys()].map((d) => d + 1) };
}

// --- reach the target (a race game: whoever says the target wins) ------------------------------------------------
/** The rules for a grade: the target and the biggest step. */
export const raceRules = (grade) => (grade <= 1 ? { target: 20, step: 3 } : grade === 2 ? { target: 30, step: 4 } : { target: 50, step: 5 });

/** The computer's move: with `skill` (0…1) it plays the winning move, else a random one. */
export function raceMove(rng, total, { target, step }, skill) {
  const left = target - total;
  if (left <= step) return left;
  const good = left % (step + 1);
  if (good && rng.chance(skill)) return good;
  return 1 + rng.int(Math.min(step, left - 1));
}

/** The numbers to aim for: the target and every (step + 1) below it. */
export const raceKeys = ({ target, step }) => { const out = []; for (let k = target; k > 0; k -= step + 1) out.push(k); return out; };

// --- helpers -----------------------------------------------------------------------------------------------------
function boardOf(shape, values, hide) {
  return {
    w: shape.w, h: shape.h, lines: shape.lines || '', marks: shape.marks,
    cells: shape.cells.map((c, i) => ({ ...c, answer: values[i], given: !hide.has(i) })),
  };
}

/** The hidden numbers in reading order, for the feedback: "12, 7, 19". */
export const hiddenText = (board) => board.cells.filter((c) => !c.given).map((c) => c.answer).join(', ');
