/*! TeachMe — shared · printable sheets: seeded tasks for one section, no DOM · PolyForm Noncommercial 1.0.0 */
// Pure functions, so node tests can replay any sheet. The page itself is in sheet.js.
import { makeRng } from '../core/rng.js';

/** A seeded random source for sheet generators: int(a, b) and real(a, b) include both ends; shuffle works in place. */
export function sheetRng(seed) {
  const f = makeRng(seed >>> 0).next;
  return {
    f,
    int: (a, b) => a + Math.floor(f() * (b - a + 1)),
    real: (a, b) => a + f() * (b - a),
    pick: (arr) => arr[Math.floor(f() * arr.length)],
    chance: (p) => f() < p,
    shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(f() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
  };
}

export const newSeed = () => 1 + Math.floor(Math.random() * 999999);

/**
 * `count` tasks of section `sec` for sheet number `n`. `idx` is the section's place in its sheet, so every section
 * gets its own stream of numbers. A task with the same key is not used twice; the kinds are mixed inside each row.
 */
export function genTasks(sec, idx, count, n, tries = 800) {
  const base = (n ^ Math.imul(idx + 1, 0x9E3779B1)) >>> 0;
  const r = sheetRng(base), off = r.int(0, 99), out = [], seen = {};
  for (let i = 0; i < count; i++) {
    let t = null, fallback = null;
    for (let k = 0; k < tries && !t; k++) {
      const c = sec.make(r, i + off);
      if (!c) continue;
      fallback ||= c;
      if (!seen[c.key]) t = c;
    }
    t ||= fallback;
    if (!t) break;
    seen[t.key] = 1;
    out.push(t);
  }
  const rs = sheetRng(base ^ 0x5bd1e995);
  for (let j = 0; j < out.length; j += sec.cols) {
    const row = rs.shuffle(out.slice(j, j + sec.cols));
    for (let m = 0; m < row.length; m++) out[j + m] = row[m];
  }
  return out;
}
