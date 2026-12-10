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

export const registry = makeRegistry([sort, count, syll, gap, hunt, mark, agree, shop, cut, family, abc, wordsent, pron, meaning], { boss });
export const { GAMES, gamesFor, generate } = registry;
