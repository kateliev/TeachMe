/*! TeachMe — Български език (V–XII клас) · the games of this subject · PolyForm Noncommercial 1.0.0 */
import { makeRegistry } from '../../../../shared/js/core/registry.js';
import { commas, comma1, hunt, count, positions } from './commas.js';
import { skind, ssub, sconj, ssort } from './syntax.js';
import { G6_GAMES } from './grade6.js';
import { G5_GAMES } from './grade5.js';

/** Games with the same id (grade V and grade VI both have „Намери думите“ …) become one game with all their modes. */
function merge(games) {
  const by = new Map();
  for (const g of games) { const x = by.get(g.id); by.set(g.id, x ? { ...x, modes: { ...x.modes, ...g.modes } } : g); }
  return [...by.values()];
}

export const registry = makeRegistry(merge([commas, comma1, hunt, count, positions, skind, ssub, sconj, ssort, ...G6_GAMES, ...G5_GAMES]));
export const { GAMES, gamesFor, generate } = registry;
