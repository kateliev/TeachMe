/*! TeachMe — Състезателна математика · helpers shared by the problem makers · PolyForm Noncommercial 1.0.0 */

export const uniq = (a) => [...new Set(a)];
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** 1 + 2 + … + n */
export const tri = (n) => (n * (n + 1)) / 2;
/** "a, b, c и d" */
export const listAnd = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} и ${a[a.length - 1]}`);
/** Integer from lo to hi, both included. */
export const between = (rng, lo, hi) => lo + rng.int(hi - lo + 1);

export const GIRLS = ['Ани', 'Мария', 'Ива', 'Нели', 'Дара', 'Елена', 'Вики', 'Рая', 'Мира', 'Петя'];
export const BOYS = ['Иво', 'Боби', 'Петър', 'Митко', 'Сашо', 'Тони', 'Калин', 'Влади', 'Краси', 'Дани'];
/** k different children: {name, girl}. */
export function kids(rng, k) {
  const all = [...GIRLS.map((name) => ({ name, girl: true })), ...BOYS.map((name) => ({ name, girl: false }))];
  return rng.sample(all, k);
}

/** Common fields of every problem: the solution is shown after the answer, right or wrong. */
function base({ key, question, solution, figure = null, hint = null, words = [], meta = null }) {
  return { key, question, figure, tryHint: hint, explain: solution.join('\n'), explainAlways: true, words, meta };
}

/** A problem with a number answer (typed on the pad). display may hold "_" where the answer goes. */
export function numberItem(o) {
  return { kind: 'number', ...base(o), answer: o.answer, unit: o.unit || null, display: o.display || null };
}

/**
 * A problem with options. keepOrder: show the options as given (numbers in order, days of the week), else shuffled.
 * Returns null when options repeat.
 */
export function choiceItem(rng, o) {
  const opts = uniq([o.right, ...o.wrongs].map(String));
  if (opts.length !== 1 + o.wrongs.length) return null;
  const options = o.keepOrder ? o.order.map(String).filter((x) => opts.includes(x)) : rng.shuffle(opts);
  return { kind: 'choice', ...base(o), options, answer: options.indexOf(String(o.right)), display: o.display || null };
}

/** A guided problem: the statement, then small questions one after the other (each a number step). */
export function stepsItem(o) {
  return { kind: 'steps', ...base(o), steps: o.steps.map((s) => ({ kind: 'number', question: s.q, answer: s.a, unit: s.unit || null, tryHint: s.hint || null })) };
}

/** Numbers near the answer, for options in a contest style: five values in order. */
export function nearOptions(rng, right, { step = 1, min = 0 } = {}) {
  const out = new Set([right]);
  const cand = [-2, -1, 1, 2, 3, -3, 4].map((k) => right + k * step).filter((x) => x >= min);
  for (const x of rng.shuffle(cand)) { if (out.size >= 5) break; out.add(x); }
  return [...out].sort((a, b) => a - b);
}
