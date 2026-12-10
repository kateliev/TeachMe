/*! TeachMe — shared engine · skill graph, unlocking, term matcher · PolyForm Noncommercial 1.0.0 */
// Works for any subject whose curriculum JSON has skills {id, grade, order, requires, terms, topic?, blocked?}
// and optionally topics {id, grade, title_bg}.

/**
 * The skill graph of one subject. baseTerms: terms a child knows before any skill names them
 * (they are always allowed in the text of an item).
 */
export function makeSkills(curriculum, { baseTerms = [] } = {}) {
  const list = curriculum.skills;
  const byId = new Map(list.map((s) => [s.id, s]));
  const closure = (id) => {
    const seen = new Set(), stack = [id];
    while (stack.length) {
      const s = stack.pop();
      if (seen.has(s)) continue;
      seen.add(s);
      stack.push(...byId.get(s).requires);
    }
    return seen;
  };
  /** The terms a child surely knows once this skill is open: its own, its prerequisites', and the base words. */
  const allowedTerms = (id) => new Set([...baseTerms, ...[...closure(id)].flatMap((s) => byId.get(s).terms)]);
  // the programme's topics, each with its skills in order
  const topics = (curriculum.topics || []).map((t) => ({ ...t, skills: list.filter((s) => s.topic === t.id).sort((a, b) => a.order - b.order).map((s) => s.id) }));
  const topicById = new Map(topics.map((t) => [t.id, t]));
  return { list, byId, closure, allowedTerms, terms: curriculum.terms, topics, topicById };
}

/**
 * Which skills are open for a profile.
 * - Skills of earlier grades, and skills up to profile.reachedOrder in the child's grade, are "assumed known".
 * - Another skill of the child's grade opens when all its prerequisites are practised well (level ≥ OPEN_AT) or
 *   assumed and every skill before it in that grade is too, so the year goes in programme order. It does not wait
 *   for mastery (3 days): the spaced reviews take care of that, and a child can go through several topics a day.
 * - Skills a parent opened (progress.opened) are open whatever comes before them.
 * - Blocked skills (e.g. a missing font) never open.
 */
export const OPEN_AT = 2;
export function unlockedSkills(skills, profile, progress) {
  const lvl = (id) => progress.skills[id]?.level || 0;
  const assumed = (s) => s.grade < profile.grade || (s.grade === profile.grade && s.order <= (profile.reachedOrder || 0));
  const open = new Set();
  const byGrade = skills.list.filter((s) => s.grade <= profile.grade).sort((a, b) => a.grade - b.grade || a.order - b.order);
  for (const s of byGrade) {
    if (s.blocked) continue;
    if (assumed(s)) { open.add(s.id); continue; }
    const reqOk = s.requires.every((r) => assumed(skills.byId.get(r)) || lvl(r) >= OPEN_AT);
    const before = byGrade.filter((t) => t.grade === s.grade && t.order < s.order && !t.blocked && !assumed(t));
    const paceOk = before.every((t) => lvl(t.id) >= OPEN_AT);
    if (reqOk && paceOk) open.add(s.id);
  }
  for (const id of progress.opened || []) if (skills.byId.has(id) && !skills.byId.get(id).blocked) open.add(id);
  // the first not-yet-open skill of the grade is always open, so the child is never stuck
  if (![...open].some((id) => skills.byId.get(id).grade === profile.grade && !assumed(skills.byId.get(id)))) {
    const first = byGrade.find((s) => s.grade === profile.grade && !s.blocked && !assumed(s));
    if (first) open.add(first.id);
  }
  return open;
}

/**
 * A matcher for grammar (or other) terms in visible text: patterns = {term: [regex source, …]}.
 * `letters` is the character class of the language, used as word borders.
 * Longer (multi-word) patterns are matched first and their words are not matched again.
 */
export function makeTermMatcher(patterns, letters = 'a-zа-яѝ') {
  const L = `(?<![${letters}])`, R = `(?![${letters}])`;
  const compiled = Object.entries(patterns)
    .flatMap(([t, ps]) => ps.map((p) => [t, new RegExp(L + p + R, 'giu'), p.includes(' ') ? 1 : 0]))
    .sort((a, b) => b[2] - a[2]);
  return function termsIn(text) {
    const found = new Set();
    let rest = text;
    for (const [t, re] of compiled) {
      re.lastIndex = 0;
      if (re.test(rest)) {
        found.add(t);
        re.lastIndex = 0;
        rest = rest.replace(re, (m) => ' '.repeat(m.length));
      }
    }
    return found;
  };
}
