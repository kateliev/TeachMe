/*! TeachMe — Математика · helpers shared by the games · PolyForm Noncommercial 1.0.0 */
import { hintsFor, num } from '../arith.js';

export const uniq = (a) => [...new Set(a)];
export const P = (ctx) => ctx.skill.params || {};

/** Modes for many skills at once: forSkills(['g1.x', 'g2.y'], (ctx) => item). */
export const forSkills = (ids, fn) => Object.fromEntries(ids.map((id) => [id, fn]));

/** A choice item: the right option plus distractors, shuffled. Returns null if options repeat. */
export function choice(rng, correct, wrongs, extra = {}) {
  const opts = uniq([correct, ...wrongs].map(String));
  if (opts.length < 2 || opts.length !== 1 + wrongs.length) return null;
  const options = rng.shuffle(opts);
  const it = { kind: 'choice', options, answer: options.indexOf(String(correct)), ...extra };
  if (extra.optionFigures) {   // keep each figure with its option
    const byOpt = new Map([correct, ...wrongs].map((o, i) => [String(o), extra.optionFigures[i]]));
    it.optionFigures = options.map((o) => byOpt.get(o));
  }
  return it;
}

/** A number item with hints for the skill's known mistakes. hint: {a, op, b, ans, …} (see hintsFor in arith.js). */
export function numberItem(ctx, { answer, hint = null, extraHints = null, ...rest }) {
  const h = hint ? hintsFor(ctx.skill, { ans: answer, ...hint }, ctx.content.mistakes) : {};
  if (extraHints) {
    for (const [k, v] of Object.entries(extraHints)) {
      const n = Number(k);
      if (v && Number.isInteger(n) && n >= 0 && n !== answer && h[n] == null) h[n] = v;
    }
  }
  return { kind: 'number', answer, hints: Object.keys(h).length ? h : undefined, ...rest };
}

/** The same item as a true/false question. */
export function trueFalse(rng, statement, isTrue, extra = {}) {
  return choice(rng, isTrue ? 'Вярно' : 'Невярно', [isTrue ? 'Невярно' : 'Вярно'], { question: 'Вярно ли е?', display: statement, ...extra });
}

/** n distinct numbers in [lo, hi] (inclusive). */
export function distinctNums(rng, n, lo, hi) {
  const out = new Set();
  for (let t = 0; out.size < n && t < 500; t++) out.add(lo + rng.int(hi - lo + 1));
  return out.size === n ? [...out] : null;
}

/** Wrong numbers near `ans`, distinct, in [0, max]. */
export function wrongNums(rng, ans, n, max = Infinity, extra = []) {
  const cand = uniq([...extra, ans + 1, ans - 1, ans + 10, ans - 10, ans + 2, ans - 2, ans + 5, ans - 5, ans + 3])
    .filter((v) => Number.isInteger(v) && v >= 0 && v <= max && v !== ans);
  if (cand.length < n) return null;
  return [...cand.slice(0, extra.length), ...rng.shuffle(cand.slice(extra.length))].slice(0, n);
}

export { num };
