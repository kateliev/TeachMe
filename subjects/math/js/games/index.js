/*! TeachMe — Математика · the games of this subject · PolyForm Noncommercial 1.0.0 */
import { makeRegistry } from '../../../../shared/js/core/registry.js';
import { numline, compare, build, order, sorter } from './numbers.js';
import { facts, hidden, orderops, bughunt, columnGame, truefalse } from './calc.js';
import { shapes, grid, rulerGame, perimeter } from './geometry.js';
import { units, clockGame, moneyGame, fractions, tableGame } from './measure.js';
import { problem, moretimes, barmodel, solution, solutionHunt, MODEL } from './words.js';
import { pyramid, triangle, magic, estimate, asn } from './puzzles.js';
import { forSkills } from './util.js';
import { G4 } from './grade4.js';
import { G5 } from './grade5.js';
import { G6 } from './grade6.js';

// The mistake hunt also takes written solutions of word problems.
const hunt = { ...bughunt, modes: { ...forSkills(MODEL, solutionHunt), ...bughunt.modes } };

// Grade IV, V and VI modes live in grade4.js, grade5.js and grade6.js and are added to the games with the same id.
const withG4 = (g) => ({ ...g, modes: { ...g.modes, ...(G4[g.id] || {}), ...(G5[g.id] || {}), ...(G6[g.id] || {}) } });
const ALL = [facts, numline, compare, build, hidden, orderops, hunt, problem, moretimes, barmodel, solution, shapes, grid, rulerGame, perimeter,
  clockGame, moneyGame, units, fractions, tableGame, sorter, order, truefalse, columnGame, pyramid, triangle, magic, estimate, asn].map(withG4);

/** Every item gets the skill's terms when its generator did not name them. */
const withTerms = (g) => ({
  ...g,
  modes: Object.fromEntries(Object.entries(g.modes).map(([sid, fn]) => [sid, (ctx) => {
    const it = fn(ctx);
    if (it && !Array.isArray(it.terms)) it.terms = ctx.skill.terms;
    return it;
  }])),
});

/** The last item of a lesson: a word problem from an open modelling skill, else a quick calculation. */
function boss(ctx, open) {
  const ids = [...open].filter((id) => MODEL.includes(id));
  for (const sid of ctx.rng.shuffle(ids)) {
    const it = generate('problem', sid, { ...ctx, recent: new Set(), used: new Set() });
    if (it) return { ...it, boss: true, gameTitle: 'Задача за финал' };
  }
  return null;
}

export const registry = makeRegistry(ALL.map(withTerms), { boss });
export const { GAMES, gamesFor, generate } = registry;
