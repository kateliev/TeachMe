/*! TeachMe — Български език (V–XII клас) · helpers shared by the item generators · PolyForm Noncommercial 1.0.0 */

export const uniq = (a) => [...new Set(a)];

/** A choice item: the correct option plus distractors, shuffled. Returns null if options repeat. */
export function choice(rng, correct, wrongs, extra = {}) {
  const opts = uniq([correct, ...wrongs]);
  if (opts.length < 2 || opts.length !== 1 + wrongs.length) return null;
  const options = rng.shuffle(opts);
  return { kind: 'choice', options, answer: options.indexOf(correct), ...extra };
}

/** An entry of the pool not used in this lesson (by id), or null. */
export function pickFree(ctx, pool, idOf = (e) => e.id) {
  const free = pool.filter((e) => !ctx.used?.has(idOf(e)));
  return free.length ? ctx.rng.pick(free) : null;
}

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
