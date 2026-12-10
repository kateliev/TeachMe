/*! TeachMe — shared engine · game registry and item generation · PolyForm Noncommercial 1.0.0 */
// A subject registers its games here. A game is {id, title, icon, modes: {skillId: (ctx) => item | null}}.
// An item is plain data: {kind, key, words, terms, question, explain, …}; see shared/js/ui/items.js for the kinds.

/**
 * makeRegistry(games, {boss}) → {GAMES, gamesFor, generate, boss}
 * boss(ctx, openSkills) optionally makes the last item of a lesson.
 */
export function makeRegistry(games, { boss = null } = {}) {
  const GAMES = Object.fromEntries(games.map((g) => [g.id, g]));

  /** Game ids that can make items for a skill. */
  const gamesFor = (skillId) => games.filter((g) => g.modes[skillId]).map((g) => g.id);

  /**
   * Make one item. ctx: subject data (e.g. {lex}) plus {skills, rng, recent: keys seen in the last
   * 7 days, used: words already used in this lesson, facts: the child's fact boxes, now}.
   * Returns null when no fresh item can be made.
   */
  function generate(gameId, skillId, ctx, tries = 30) {
    const g = GAMES[gameId];
    const mode = g?.modes[skillId];
    if (!mode) return null;
    const c = { ...ctx, skill: ctx.skills.byId.get(skillId) };
    let fallback = null;
    for (let t = 0; t < tries; t++) {
      let it;
      try { it = mode(c); } catch (e) { if (ctx.strict) throw e; it = null; }
      if (!it) continue;
      it.game = gameId; it.skill = skillId; it.gameTitle = g.title; it.icon = g.icon;
      it.words = it.words || [];
      if (it.words.some((w) => ctx.used?.has(w))) continue;
      if (ctx.recent?.has(it.key) && !it.repeatOk) { fallback ||= it; continue; }   // repeatOk: facts come back by their own schedule
      return it;
    }
    return ctx.allowRepeat ? fallback : null;
  }

  return { GAMES, gamesFor, generate, boss: boss || (() => null) };
}
