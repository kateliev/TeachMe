/*! TeachMe — Състезателна математика · problems from our own bank (content/problems.yaml) · PolyForm Noncommercial 1.0.0 */
// A bank problem has a text, an answer (and options in a contest style, or a number to type), a hint for the second
// try and a worked solution. Its figure is named by type and numbers only and drawn by js/figures.js.
import { fromSpec } from '../figures.js';

/** The item of one bank problem. */
export function bankItem(p) {
  const common = {
    key: `bank:${p.id}`, question: p.text, figure: fromSpec(p.figure), tryHint: p.hint || null,
    explain: String(p.solution).trim(), explainAlways: true, words: [p.id], meta: { id: p.id },
  };
  if (p.options) {
    const options = p.options.map(String);
    return { kind: 'choice', ...common, options, answer: options.indexOf(String(p.answer)) };
  }
  return { kind: 'number', ...common, answer: Number(p.answer), unit: p.unit || null };
}

/** A problem of the skill not used in this lesson yet, or null (no problems, or all used). */
export function fromBank(ctx) {
  const pool = (ctx.c.bySkill.get(ctx.skill.id) || []).filter((p) => !ctx.used?.has(p.id));
  return pool.length ? bankItem(ctx.rng.pick(pool)) : null;
}
