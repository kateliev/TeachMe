/*! TeachMe — Български език (гимназия) · the games of this subject · PolyForm Noncommercial 1.0.0 */
import { makeRegistry } from '../../../../shared/js/core/registry.js';
import { commas, comma1, hunt, count, positions } from './commas.js';
import { skind, ssub, sconj, ssort } from './syntax.js';

export const registry = makeRegistry([commas, comma1, hunt, count, positions, skind, ssub, sconj, ssort]);
export const { GAMES, gamesFor, generate } = registry;
