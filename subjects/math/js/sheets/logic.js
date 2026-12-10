/*! TeachMe — Математика · sheet: number puzzles for grades 1–3 · PolyForm Noncommercial 1.0.0 */
// Pyramids, number triangles, magic squares, sudoku and inequalities on paper: the same puzzles as in the app
// (js/puzzles.js), drawn as HTML in mm. The empty cells hold their answer in <span class="ans"> (on screen only).
import { makePyramid, makeTriangle, makeMagic, makeSudoku, makeInequalities } from '../puzzles.js';

/** The sheet random source (int(a, b)) as the app's one (int(n)). */
const adapt = (r) => ({ int: (n) => r.int(0, n - 1), pick: r.pick, chance: r.chance, shuffle: (a) => r.shuffle(a), next: r.f });
const n2 = (x) => Math.round(x * 100) / 100;

/** A board at `u` mm per board unit, with an optional note on its right ("= 45"). */
function boardHtml(b, u, note = '') {
  const maxLen = Math.max(...b.cells.map((c) => String(c.answer).length));
  let s = `<div class="pz" style="width:${n2(b.w * u)}mm;height:${n2(b.h * u)}mm">`;
  if (b.lines) s += `<svg class="pz-lines" viewBox="0 0 ${b.w} ${b.h}" preserveAspectRatio="none" aria-hidden="true">${b.lines}</svg>`;
  for (const c of b.cells) {
    const fs = Math.min(0.55 * c.h, (0.9 * c.w) / (0.62 * maxLen)) * u;
    const cls = `pz-c${c.round ? ' round' : ''}${c.flat ? ' flat' : ''}${c.given ? ' given' : ''}`;
    s += `<div class="${cls}" style="left:${n2(c.x * u)}mm;top:${n2(c.y * u)}mm;width:${n2(c.w * u)}mm;height:${n2(c.h * u)}mm;font-size:${n2(fs)}mm">` +
      `${c.given ? c.answer : `<span class="ans">${c.answer}</span>`}</div>`;
  }
  for (const m of b.marks || []) s += `<span class="pz-m" style="left:${n2(m.x * u)}mm;top:${n2(m.y * u)}mm;font-size:${n2(0.5 * u)}mm">${m.text}</span>`;
  s += '</div>';
  return `<div class="pz-task">${s}${note ? `<span class="pz-note">${note}</span>` : ''}</div>`;
}

const keyOf = (b) => b.cells.map((c) => (c.given ? c.answer : `_${c.answer}`)).join(',');
const task = (b, u, note) => b && { key: keyOf(b), html: boardHtml(b, u, note) };

export const sheet = {
  id: 'logic',
  defaults: ['pyr100', 'tri', 'mag', 'sud4', 'ineq'],
  extra: [3, 5],
  sections: [
    { id: 'pyr20', cols: 4, rowH: 25, weight: 1, make: (r) => task(makePyramid(adapt(r), { max: 20 }, { rows: 3, blanks: 3 })?.board, 7) },
    { id: 'pyr100', cols: 3, rowH: 32, weight: 1, make: (r) => task(makePyramid(adapt(r), { max: 100 }, { rows: 4, blanks: 5 })?.board, 7) },
    { id: 'tri', cols: 3, rowH: 47, weight: 0.8,
      make: (r, i) => task(makeTriangle(adapt(r), { max: 100 }, i % 3 === 2 ? { corners: true } : { blanks: 3 })?.board, 8) },
    { id: 'mag', cols: 4, rowH: 37, weight: 0.8,
      make: (r) => { const m = makeMagic(adapt(r), { max: 100 }, { blanks: 4 }); return m && task(m.board, 8.5, `= ${m.sum}`); } },
    { id: 'sud4', cols: 4, rowH: 36, weight: 0.8, make: (r) => task(makeSudoku(adapt(r), 4).board, 8) },
    { id: 'sud6', cols: 3, rowH: 49, weight: 0.6, make: (r) => task(makeSudoku(adapt(r), 6).board, 7.5) },
    { id: 'ineq', cols: 4, rowH: 44, weight: 0.6, make: (r) => task(makeInequalities(adapt(r), 4, { signs: 6, minGivens: 3 }).board, 7) },
  ],
};
