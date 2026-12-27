/*! TeachMe — Български език · the games of this subject · PolyForm Noncommercial 1.0.0 */
import { makeRegistry } from '../../../../shared/js/core/registry.js';
import { boss } from './hunt.js';
import { game as sort } from './sort.js';
import { game as count } from './count.js';
import { game as syll } from './syllables.js';
import { game as gap } from './gap.js';
import { game as hunt } from './hunt.js';
import { game as mark } from './mark.js';
import { game as agree } from './agree.js';
import { game as shop } from './workshop.js';
import { game as cut } from './cut.js';
import { game as family } from './family.js';
import { game as abc } from './abc.js';
import { game as wordsent } from './wordsent.js';
import { game as pron } from './pronoun.js';
import { game as meaning } from './meaning.js';
import { G4, G4_ALIAS, NEW_GAMES } from './grade4.js';

/** Grade IV: its modes (grade4.js) join the games with the same id; some skills reuse the modes of a grade-III skill. */
function withG4(g) {
  const modes = { ...g.modes, ...(G4[g.id] || {}) };
  for (const [sid, from] of Object.entries(G4_ALIAS)) if (g.modes[from]) modes[sid] = g.modes[from];
  return { ...g, modes };
}

export const registry = makeRegistry([sort, count, syll, gap, hunt, mark, agree, shop, cut, family, abc, wordsent, pron, meaning].map(withG4).concat(NEW_GAMES), { boss });
export const { GAMES, gamesFor, generate } = registry;
