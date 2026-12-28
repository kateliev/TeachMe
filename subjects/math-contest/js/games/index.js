/*! TeachMe — Състезателна математика · the games: guided steps, generated problems, bank problems · PolyForm Noncommercial 1.0.0 */
// Three games, named by the form of the work and not by the method, so that the mixed lesson of the day does not
// tell the child which method to use:
//   guided  — „Стъпка по стъпка“: the problem in small questions (first steps of some methods)
//   solve   — „Реши задачата“: a problem made new each time, for every level of every method
//   contest — „Състезателна задача“: a problem from our bank, with options as in a contest
import { makeRegistry } from '../../../../shared/js/core/registry.js';
import { back, backGuided, barsMake, barsGuided, assume, assumeGuided, time } from './story.js';
import { logic, worst, parity } from './logic.js';
import { list, count, countGuided, pattern, scales, scalesGuided, digits } from './counting.js';
import { parts, partsGuided, move, moveGuided, sums, sumsGuided, area, areaGuided, period } from './g4-numbers.js';
import { venn, vennGuided, magic, rebus, cubes, truth, weigh, boxes } from './g4-logic.js';
import { fromBank } from './bank.js';

const byGrade = (g, makers) => Object.fromEntries(Object.entries(makers).map(([m, f]) => [`g${g}.${m}`, f]));

/** The problem makers by method ("g3.back"); each takes (rng, level). */
export const MAKERS = {
  ...byGrade(3, { back, bars: barsMake, assume, logic, list, count, pattern, scales, digits, time, worst, parity }),
  ...byGrade(4, { parts, move, sums, area, period, venn, magic, rebus, cubes, truth, weigh, boxes }),
};
const GUIDED = {
  ...byGrade(3, { back: backGuided, bars: barsGuided, assume: assumeGuided, count: countGuided, scales: scalesGuided }),
  ...byGrade(4, { parts: partsGuided, move: moveGuided, sums: sumsGuided, area: areaGuided, venn: vennGuided }),
};
const LEVELS = ['easy', 'hard'];
const skillIds = Object.keys(MAKERS).flatMap((m) => LEVELS.map((l) => `${m}.${l}`));

const guided = { id: 'guided', title: 'Стъпка по стъпка', icon: 'stairs',
  modes: Object.fromEntries(Object.entries(GUIDED).map(([m, f]) => [`${m}.easy`, (ctx) => f(ctx.rng)])) };
const solve = { id: 'solve', title: 'Реши задачата', icon: 'edit_note',
  modes: Object.fromEntries(Object.entries(MAKERS).flatMap(([m, f]) => LEVELS.map((l) => [`${m}.${l}`, (ctx) => f(ctx.rng, l)]))) };
const contest = { id: 'contest', title: 'Състезателна задача', icon: 'emoji_events',
  modes: Object.fromEntries(skillIds.map((id) => [id, (ctx) => fromBank(ctx)])) };

export const registry = makeRegistry([guided, solve, contest]);
export const { GAMES, gamesFor, generate } = registry;
