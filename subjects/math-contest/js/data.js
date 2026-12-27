/*! TeachMe — Състезателна математика · content loading and indexes · PolyForm Noncommercial 1.0.0 */
// data/content.json is written by tools/build.py (one key per file in content/). makeContent() is pure, so that the
// Node tests can use it; js/subject.js loads the file.

export function makeContent(raw) {
  const problems = raw.problems?.problems || [];
  const bySkill = new Map();
  for (const p of problems) bySkill.set(p.skill, [...(bySkill.get(p.skill) || []), p]);
  return { raw, draft: !!raw.meta?.draft, problems, bySkill };
}
