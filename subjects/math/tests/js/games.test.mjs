// Tests for the math app: generators, samplers, word problems, shapes, facts, daily puzzles, lessons.
// Run: node --test subjects/math/tests/js/*.test.mjs        (MATH_N=… changes the number of items per game and skill)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeContent } from '../../js/data.js';
import { makeSkills, unlockedSkills } from '../../../../shared/js/core/skills.js';
import { makeRng } from '../../../../shared/js/core/rng.js';
import { composeSession } from '../../../../shared/js/core/session.js';
import { newProgress, recordSession, recordFact, pickFact, decay, openSkills } from '../../../../shared/js/core/progress.js';
import { checkDrawing } from '../../../../shared/js/ui/items.js';
import { BASE_TERMS, termsIn } from '../../js/terms.js';
import { registry, GAMES, gamesFor, generate } from '../../js/games/index.js';
import { operands, fits, crosses, calc, factsOf, factKey, evaluate, hintsFor, family } from '../../js/arith.js';
import { makeProblem, KINDS, templateFits, solutionLines } from '../../js/problems.js';
import { fill, counted } from '../../js/text.js';
import { trianglePts, triangleKind, anglesOf, sidesOf } from '../../js/draw.js';
import { triKind } from '../../js/games/geometry.js';
import { columnBoard } from '../../js/games/calc.js';
import { equationOfDay, isEquation, checkExpression, opsFor, targetOfDay } from '../../js/daily.js';

const root = new URL('../../', import.meta.url);
const curriculum = JSON.parse(readFileSync(new URL('data/curriculum.json', root), 'utf8'));
const content = makeContent(JSON.parse(readFileSync(new URL('data/content.json', root), 'utf8')));
const skills = makeSkills(curriculum, { baseTerms: BASE_TERMS });
const N = Number(process.env.MATH_N || 300);
const NOW = Date.parse('2026-12-10T16:00:00Z');
const ctxOf = (rng, extra = {}) => ({ content, skills, rng, recent: new Set(), used: new Set(), facts: {}, now: NOW, ...extra });

// Skills with fewer than 40 different items, and why (also in content/REVIEW.md).
export const FEW_ITEMS = {
  'g1.geo.segment': 'a small idea: segment or not',
  'g3.geo.lines': 'four kinds of lines',
  'g3.geo.naming': 'few naming patterns',
  'g3.geo.square_rect': 'one idea: a square is a rectangle',
  'g1.geo.shapes': 'three shapes',
  'g1.geo.rect_elements': 'three shapes, sides and vertices',
  'g2.geo.triangle_sides': 'three kinds',
  'g3.geo.triangle_angles': 'three kinds',
  'g3.geo.angle': 'three kinds',
  'g1.meas.hour': '12 round hours',
  'g3.meas.century': 'few conversions',
  'g3.meas.second': 'few conversions',
  'g2.num.zero': 'small closed set',
  'g1.num.count_5': 'numbers 0–5',
  'g1.num.compare_5': 'numbers 0–5',
  'g1.num.addsub_5': 'the facts within 5',
  'g2.num.mul_properties': 'few patterns',
  'g2.num.add_properties': 'few patterns',
  'g3.num.div_sum': 'few patterns',
  'g3.num.mul_sum': 'few patterns',
  'g1.num.one_two_digit': 'numbers 0–20',
  'g1.geo.draw_grid': 'few rectangle sizes',
  'g4.geo.circle': 'one figure, two elements (centre, radius)',
  'g4.geo.solids': 'six solids',
  'g4.geo.solid_parts': 'two solids, three elements',
};

function checkShape(it, where) {
  assert.ok(it.key, `${where}: no key`);
  assert.ok(Array.isArray(it.terms), `${where}: no terms`);
  const choiceOk = (c, w) => {
    assert.ok(c.options.length >= 2, `${w}: fewer than 2 options`);
    assert.equal(new Set(c.options).size, c.options.length, `${w}: options repeat: ${c.options}`);
    assert.ok(c.answer >= 0 && c.answer < c.options.length, `${w}: bad answer index`);
    if (c.optionFigures) assert.equal(c.optionFigures.length, c.options.length, `${w}: a figure per option`);
  };
  const numberOk = (c, w) => {
    const a = Number(c.answer);
    assert.ok(Number.isFinite(a) && (c.decimal || Number.isInteger(a)) && (c.signed || a >= 0), `${w}: answer ${c.answer} does not fit the pad (signed: ${!!c.signed}, decimal: ${!!c.decimal})`);
    assert.equal(String(a), String(c.answer), `${w}: the answer must be a plain number`);
    for (const k of Object.keys(c.hints || {})) assert.notEqual(k, String(c.answer), `${w}: a hint on the right answer`);
  };
  switch (it.kind) {
    case 'choice': choiceOk(it, where); break;
    case 'number': numberOk(it, where); break;
    case 'steps': it.steps.forEach((s, i) => (s.kind === 'number' ? numberOk(s, `${where} step ${i}`) : choiceOk(s, `${where} step ${i}`))); break;
    case 'sort':
      assert.ok(it.bins.length >= 2, `${where}: bins`);
      assert.equal(new Set(it.cards.map((c) => c.text)).size, it.cards.length, `${where}: cards repeat`);
      it.bins.forEach((b, i) => assert.ok(it.cards.some((c) => c.bin === i), `${where}: empty bin ${b}`));
      break;
    case 'tapword':
      assert.ok(it.tokens.length >= 2 && it.wrong.every((i) => i >= 0 && i < it.tokens.length), `${where}: tokens`);
      assert.equal(new Set(it.tokens).size, it.tokens.length, `${where}: lines repeat`);
      break;
    case 'order':
      assert.equal(new Set(it.items).size, it.items.length, `${where}: order items repeat`);
      assert.deepEqual(it.items.slice().sort(), it.answer.slice().sort());
      break;
    case 'grid': {
      const tg = it.target, sol = solutionOf(tg);
      assert.ok(sol, `${where}: no solution for ${JSON.stringify(tg)}`);
      assert.ok(checkDrawing(tg, sol.pts, sol.closed), `${where}: the right drawing is not accepted`);
      assert.ok(!checkDrawing(tg, sol.pts.slice(0, -1), sol.closed), `${where}: a half drawing is accepted`);
      break;
    }
    case 'cells': {
      const b = it.board, empty = b.cells.filter((c) => !c.given && !c.optional);
      assert.ok(empty.length >= 1, `${where}: nothing to fill in`);
      b.cells.forEach((c, i) => assert.ok(Number.isInteger(c.answer) && c.answer >= 0, `${where}: cell ${i} = ${c.answer}`));
      assert.equal(it.answer, b.answerText ?? empty.map((c) => c.answer).join(', '), `${where}: the feedback answer`);
      break;
    }
    case 'estimate':
      assert.ok(it.target > it.from && it.target < it.to, `${where}: ${it.target} is not inside ${it.from}–${it.to}`);
      assert.ok(it.tol >= 1 && it.tol <= (it.to - it.from) / 10, `${where}: tolerance ${it.tol}`);
      break;
    default: assert.fail(`${where}: unknown kind ${it.kind}`);
  }
}

/** A correct drawing for a target, to prove the item can be solved. */
function solutionOf(t) {
  switch (t.type) {
    case 'segment': return { pts: [[1, 1], [1 + t.length, 1]], closed: false };
    case 'rect': return { pts: [[1, 1], [1 + t.w, 1], [1 + t.w, 1 + t.h], [1, 1 + t.h]], closed: true };
    case 'polygon': return { pts: t.points, closed: true };
    case 'angle': return { pts: t.kind === 'right' ? [[1, 1], [1, 4], [5, 4]] : t.kind === 'acute' ? [[5, 1], [1, 4], [6, 4]] : [[0, 1], [3, 4], [7, 4]], closed: false };
    default: return null;
  }
}

/** The item's own text (questions, explanations, bins, hints), not the numbers and words it shows. */
function frameText(it) {
  const parts = [it.question, it.explain, ...(it.bins || []), ...(it.steps || []).map((s) => s.question), ...Object.values(it.hints || {}),
    ...(it.steps || []).flatMap((s) => Object.values(s.hints || {}))];
  if (it.kind === 'choice' && !['mark'].includes(it.optionStyle)) parts.push(...it.options);
  return parts.filter(Boolean).join(' \n ');
}

const pairs = [];
for (const g of Object.values(GAMES)) for (const sid of Object.keys(g.modes)) pairs.push([g.id, sid]);

test('every game mode belongs to a real skill', () => {
  for (const [g, s] of pairs) assert.ok(skills.byId.has(s), `${g}: unknown skill ${s}`);
});

test(`${N} items per (game, skill): valid shape, allowed terms, enough made`, () => {
  const bad = new Set(), distinct = {};
  for (const [g, sid] of pairs) {
    const rng = makeRng(12345), allowed = skills.allowedTerms(sid), keys = new Set();
    let made = 0;
    for (let i = 0; i < N; i++) {
      const it = generate(g, sid, ctxOf(rng, { strict: true }), 1);
      if (!it) continue;
      made++;
      checkShape(it, `${g}/${sid} #${i}`);
      for (const t of it.terms) if (!allowed.has(t)) bad.add(`${g}/${sid}: declares locked term '${t}'`);
      for (const t of termsIn(frameText(it))) if (!allowed.has(t)) bad.add(`${g}/${sid}: text uses locked term '${t}' — ${frameText(it).slice(0, 90)}`);
      keys.add(it.key);
    }
    if (made < N * 0.5) bad.add(`${g}/${sid}: only ${made} of ${N} tries made an item`);
    (distinct[sid] ||= new Set());
    keys.forEach((k) => distinct[sid].add(k));
  }
  assert.deepEqual([...bad], []);
  const few = Object.entries(distinct).filter(([sid, k]) => k.size < 40 && !FEW_ITEMS[sid]).map(([sid, k]) => `${sid}: ${k.size}`);
  assert.deepEqual(few, [], 'skills with fewer than 40 distinct items');
});

test('every skill has ≥3 game types', () => {
  const few = skills.list.filter((s) => gamesFor(s.id).length < 3).map((s) => `${s.id}: ${gamesFor(s.id).join(', ')}`);
  assert.deepEqual(few, []);
});

test('samplers: 10,000 draws per arithmetic skill respect its params', () => {
  for (const s of skills.list.filter((x) => x.params?.ops)) {
    const rng = makeRng(99), p = s.params;
    for (let i = 0; i < 10000; i++) {
      const e = operands(s, rng, ctxOf(rng));
      const [a, op, b] = e, r = calc(e);
      assert.ok(p.ops.includes(op), `${s.id}: op ${op}`);
      assert.ok(fits(p, a, op, b), `${s.id}: ${a}${op}${b} does not fit`);
      assert.ok(Number.isInteger(r) && r >= 0 && r <= p.max, `${s.id}: ${a}${op}${b} = ${r}`);
      if ((op === '+' || op === '-') && p.cross != null) assert.equal(crosses(a, op, b), p.cross, `${s.id}: ${a}${op}${b} crossing`);
      if (p.tens && (op === '+' || op === '-')) assert.ok(a % 10 === 0 && b % 10 === 0, `${s.id}: not round tens`);
      if (p.table && (op === '*' || op === '/')) {
        const [x, y] = op === '*' ? [a, b] : [r, b];
        assert.ok(x >= p.factors[0] && x <= p.factors[1] && y >= p.factors[0] && y <= p.factors[1], `${s.id}: ${a}${op}${b} is not a table case`);
      }
    }
  }
});

test('facts: the lists are complete and right; families belong together', () => {
  const add20 = skills.byId.get('g1.num.addsub_20_cross');
  assert.ok(factsOf(add20).some((f) => factKey(f) === '8+5') && factsOf(add20).some((f) => factKey(f) === '13-5'));
  assert.ok(!factsOf(add20).some((f) => factKey(f) === '12+5'), '12 + 5 does not cross a ten');
  const mul = skills.byId.get('g2.num.mul_table');
  assert.equal(factsOf(mul).filter((f) => f[1] === '*').length, 100);
  assert.equal(factsOf(mul).filter((f) => f[1] === '/').length, 100);
  for (const f of factsOf(mul)) for (const g of family(f)) assert.ok(Number.isInteger(calc(g)), `${factKey(f)} → ${factKey(g)}`);
});

test('fact scheduler: 100 simulated weeks favour weak facts and starve none', () => {
  const s = skills.byId.get('g2.num.mul_table'), keys = factsOf(s).map(factKey), weak = new Set(['7*8', '6*7', '56/8']);
  const facts = {}, seen = {}, rng = makeRng(5);
  let now = NOW;
  for (let w = 0; w < 100; w++) {
    for (let i = 0; i < 25; i++) {
      const k = pickFact(rng, keys, facts, now);
      seen[k] = (seen[k] || 0) + 1;
      recordFact({ facts }, k, !weak.has(k) && rng.chance(0.9), now);
    }
    now += 7 * 86400000;
  }
  const avg = (100 * 25) / keys.length;
  for (const k of weak) assert.ok(seen[k] > 1.5 * avg, `${k}: ${seen[k]} times, average ${avg.toFixed(1)}`);
  const starved = keys.filter((k) => !seen[k]);
  assert.deepEqual(starved, []);
});

test('hints: known mistakes give their texts, never the right answer', () => {
  const s = { mistakes: ['off_by_ten', 'swapped_digits', 'wrong_op', 'carry_forgot'] };
  const h = hintsFor(s, { a: 47, op: '+', b: 35, ans: 82 }, content.mistakes);
  assert.equal(h[72], content.mistakes.off_by_ten);
  assert.equal(h[28], content.mistakes.swapped_digits);
  assert.equal(h[12], content.mistakes.wrong_op);
  assert.equal(h[72] ?? h[72], content.mistakes.off_by_ten);   // 4+3, 7+5 → 7 and 12 → 72: also the "carry forgotten" value
  assert.equal(h[82], undefined);
  assert.equal(evaluate([2, '+', 3, '*', 4]), 14);
  assert.equal(evaluate([2, '+', 3, '*', 4], Infinity, true), 20);
});

test('word problems: 1,000 renders per template, right forms and numbers in range', () => {
  for (const t of content.templates) {
    const users = skills.list.filter((s) => (s.params?.kinds || []).includes(t.kind) && templateFits(t, s.params));
    assert.ok(users.length || t.unit, `template ${t.id} (${t.kind}) is used by no skill`);
    for (const s of users) {
      const rng = makeRng(31);
      let made = 0;
      for (let i = 0; i < 1000; i++) {
        const pr = makeProblem(s, content, rng, { template: t });
        if (!pr) continue;
        made++;
        const where = `${t.id} in ${s.id}: ${pr.text} ${pr.ask}`;
        assert.ok(!/[{}]|undefined|NaN/.test(pr.text + pr.ask), where);
        assert.ok(Number.isInteger(pr.value) && pr.value >= 1 && pr.value <= s.params.max, `${where} → ${pr.value}`);
        assert.ok(pr.steps.every((x) => x >= 1 && x <= s.params.max), `${where}: steps ${pr.steps}`);
        assert.equal(evaluate(pr.tokens), pr.value, where);
        assert.ok(pr.wrongs.length >= 1, `${where}: no wrong expression`);
        for (const [k, x] of Object.entries(pr.v)) {
          for (const role of ['item', 'cont']) {
            if (t.text.includes(`{${k} ${role}}`)) assert.ok(pr.text.includes(counted(x, pr.nouns[role])), `${where}: no "${counted(x, pr.nouns[role])}"`);
          }
        }
        if (pr.nouns.item) assert.ok(pr.ask.includes(pr.nouns.item.count) || !t.ask.includes('{item:kolko}'), where);
        const lines = solutionLines(pr);
        assert.equal(lines[lines.length - 2].value, pr.value, where);
      }
      assert.ok(made >= 500, `${t.id} in ${s.id}: only ${made} of 1000`);
    }
  }
});

test('noun forms: count form after numbers and "колко"; gender words', () => {
  const pencil = content.nouns.find((n) => n.id === 'pencil'), apple = content.nouns.find((n) => n.id === 'apple'), pupil = content.nouns.find((n) => n.id === 'pupil');
  assert.equal(counted(1, pencil), '1 молив');
  assert.equal(counted(5, pencil), '5 молива');
  assert.equal(counted(5, apple), '5 ябълки');
  assert.equal(counted(5, pupil), '5 ученици');
  const names = [{ name: 'Ани', g: 'f' }, { name: 'Ива', g: 'f' }, { name: 'Иван', g: 'm' }];
  assert.equal(fill('{N1:Той|Тя} купи {item:one}. Колко {item:kolko}? {both}', {}, { item: pencil }, names), 'Тя купи един молив. Колко молива? двете');
  assert.throws(() => fill('{x}', {}, {}, names));
  for (const k of Object.keys(KINDS)) assert.ok(content.templates.some((t) => t.kind === k), `kind ${k} has no template`);
});

test('geometry: generated triangles match their declared kind', () => {
  const rng = makeRng(8);
  for (let i = 0; i < 2000; i++) {
    for (const kind of ['equilateral', 'isosceles', 'scalene', 'right', 'acute', 'obtuse']) {
      const pts = trianglePts(kind, rng), a = anglesOf(pts), s = sidesOf(pts).sort((x, y) => x - y);
      assert.ok(Math.abs(a[0] + a[1] + a[2] - 180) < 1e-6);
      if (kind === 'right') assert.ok(a.some((x) => Math.abs(x - 90) < 0.5));
      if (kind === 'obtuse') assert.ok(a.some((x) => x > 100));
      if (kind === 'acute') assert.ok(a.every((x) => x < 80));
      if (kind === 'equilateral') assert.ok(s[2] - s[0] < 0.01 * s[2]);
      if (kind === 'isosceles') assert.ok((s[1] - s[0] < 0.01 * s[1] || s[2] - s[1] < 0.01 * s[2]) && s[2] - s[0] > 0.1 * s[2]);
      if (kind === 'scalene') assert.ok(s[1] - s[0] > 0.1 * s[1] && s[2] - s[1] > 0.1 * s[2]);
      assert.ok(triangleKind(pts, kind));
    }
  }
  assert.equal(triKind([[0, 0], [4, 0], [0, 3]]), 'right');
  assert.equal(triKind([[0, 0], [6, 0], [-2, 2]]), 'obtuse');
  assert.equal(triKind([[0, 0], [6, 0], [3, 4]]), 'acute');
  assert.equal(triKind([[0, 0], [2, 0], [4, 0]]), null);
});

test('drawing check: rectangles, triangles, angles, segments', () => {
  assert.ok(checkDrawing({ type: 'rect', w: 3, h: 2 }, [[0, 0], [0, 3], [2, 3], [2, 0]], true));
  assert.ok(!checkDrawing({ type: 'rect', w: 3, h: 2 }, [[0, 0], [3, 0], [3, 3], [0, 3]], true));
  assert.ok(!checkDrawing({ type: 'rect', w: 3, h: 2 }, [[0, 0], [3, 0], [3, 2], [0, 2]], false), 'not closed');
  assert.ok(checkDrawing({ type: 'segment', length: 5 }, [[0, 0], [3, 4]], false));
  assert.ok(checkDrawing({ type: 'angle', kind: 'obtuse' }, [[0, 0], [2, 2], [5, 2]], false));
  assert.ok(!checkDrawing({ type: 'angle', kind: 'acute' }, [[0, 0], [2, 0], [4, 0]], false), 'a straight line is no angle');
});

test('daily: the equation of the day is valid and the same all day; expressions are checked', () => {
  for (let d = 1; d <= 60; d++) {
    const day = `2026-11-${String((d % 28) + 1).padStart(2, '0')}`;
    for (const [grade, open] of [[1, new Set()], [2, new Set(['g2.num.mul_table'])], [3, new Set(['g2.num.mul_table'])]]) {
      const e = equationOfDay(grade, day, open);
      assert.ok(isEquation(e, opsFor(open)), `${grade} ${day}: ${e}`);
      assert.equal(e.length, { 1: 6, 2: 7, 3: 8 }[grade]);
      assert.equal(e, equationOfDay(grade, day, open));
    }
  }
  assert.ok(!isEquation('7+8=16', ['+', '-']));
  assert.ok(!isEquation('6·7=42', ['+', '-']));
  assert.ok(!isEquation('07+8=15', ['+', '-']));
  const t = targetOfDay(2, '2026-12-10');
  assert.ok(checkExpression(`${t - 1} + 1`, t, ['+', '-'], [], 100).ok);
  assert.equal(checkExpression(`${t}`, t, ['+', '-'], [], 100).reason, 'noop');
  assert.equal(checkExpression('2 · 3', 6, ['+', '-'], [], 100).reason, 'ops');
  assert.equal(checkExpression('(2 + 4) · 3', 18, ['+', '-', '·', ':'], [], 100).ok, true);
  assert.equal(checkExpression('2+4', 6, ['+', '-'], ['2+4'], 100).reason, 'dup');
});

function simulate(grade, weeks, pRight, seed) {
  const rng = makeRng(seed), progress = newProgress(), profile = { grade, reachedOrder: 0 };
  let now = Date.parse('2026-09-15T16:00:00Z');
  const log = [];
  for (let w = 0; w < weeks; w++) {
    decay(progress, now);
    const s = composeSession({ skills, registry, data: { content }, progress, profile, rng, now });
    recordSession(progress, s.items.filter((i) => !i.boss).map((i) => ({ skill: i.skill, game: i.game, key: i.key, fact: i.fact, correct: rng.chance(pRight) })), now);
    log.push(s);
    now += 7 * 86400000;
  }
  return { progress, log, profile };
}

test('100 simulated weeks: lesson length, variety, no game twice in a row, boss last, progress', () => {
  for (const grade of [1, 2, 3, 4]) {
    const { log, progress, profile } = simulate(grade, 100, 0.9, grade);
    for (const [w, s] of log.entries()) {
      const main = s.items.filter((i) => !i.boss);
      assert.ok(main.length >= 10 && main.length <= 12, `grade ${grade} week ${w}: ${main.length} items`);
      assert.ok(new Set(main.map((i) => i.game)).size >= 3, `grade ${grade} week ${w}: game types`);
      for (const g of Object.values(GAMES).filter((x) => x.max)) assert.ok(main.filter((i) => i.game === g.id).length <= g.max, `grade ${grade} week ${w}: too many ${g.id}`);
      for (let i = 1; i < s.items.length; i++) if (!s.items[i].boss) assert.notEqual(s.items[i].game, s.items[i - 1].game, `grade ${grade} week ${w}`);
      if (s.items.some((i) => i.boss)) assert.ok(s.items[s.items.length - 1].boss);
    }
    const open = unlockedSkills(skills, profile, progress);
    const ofGrade = skills.list.filter((s) => s.grade === grade);
    // one seed: over 10 seeds 100 weeks open 9–26 skills of a grade (mean ~61 %), so the floor is 45 %
    assert.ok(ofGrade.filter((s) => open.has(s.id)).length >= ofGrade.length * 0.45, `grade ${grade}: only ${ofGrade.filter((s) => open.has(s.id)).length} skills opened`);
    // one seed: over 12 seeds grade II tracks 17–34 facts (mean ~25), so the floor is 15
    if (grade >= 2) assert.ok(Object.keys(progress.facts).length > (grade === 2 ? 15 : 0), `grade ${grade}: ${Object.keys(progress.facts).length} facts tracked`);
  }
});

test('every topic of the programme: a parent opens it and gets a lesson of 10 items from it alone', () => {
  assert.equal(skills.topics.length, 33);
  for (const tp of skills.topics) {
    const progress = newProgress(), rng = makeRng(tp.id.length * 7 + tp.grade);
    openSkills(progress, tp.skills);
    const s = composeSession({ skills, registry, data: { content }, progress, profile: { grade: tp.grade, reachedOrder: 0 }, rng, now: NOW, kind: 'topic', n: 10, focus: tp.skills });
    assert.equal(s.items.length, 10, tp.id);
    assert.ok(s.items.every((i) => tp.skills.includes(i.skill)), `${tp.id}: an item from another topic`);
  }
});

test('column board: right-to-left cursor flow and optional carries', () => {
  const b = columnBoard(348, '+', 275);   // 623, carries 1 into tens and 1 into hundreds
  const req = b.cells.filter((c) => !c.given && !c.optional);
  const opt = b.cells.filter((c) => c.optional);
  assert.deepEqual(req.map((c) => c.answer), [6, 2, 3]);
  assert.deepEqual(opt.map((c) => c.answer), [1, 1]);
  assert.equal(b.cells[b.start].answer, 3, 'starts at ones digit');
  const tens = b.nextOf[b.start], hundreds = b.nextOf[tens];
  assert.equal(b.cells[tens].answer, 2, 'advances left to tens');
  assert.equal(b.cells[hundreds].answer, 6, 'advances left to hundreds');
  assert.equal(b.prevOf[hundreds], tens);
});

test('tilted right triangles, noun caps and extra-number problem traps', () => {
  const rng = makeRng(77);
  let tilted = 0;
  for (let i = 0; i < 60; i++) {
    const pts = trianglePts('right', rng);
    const [p0, p1] = pts;
    if (Math.abs(p1[0] - p0[0]) > 1 && Math.abs(p1[1] - p0[1]) > 1) tilted++;
  }
  assert.ok(tilted >= 15, `expected tilted right triangles, got ${tilted}`);

  const eat = content.templates.find((t) => t.id === 'join_eat');
  const g2 = skills.byId.get('g2.model.two_step');
  for (let i = 0; i < 50; i++) {
    const pr = makeProblem(g2, content, rng, { template: eat });
    if (pr) assert.ok(pr.value <= 10, `join_eat value ${pr.value} > 10`);
  }

  const train = content.templates.find((t) => t.id === 'join_extra_train');
  const pr = makeProblem(g2, content, rng, { template: train });
  assert.ok(pr && pr.v.x >= 4 && pr.hint.extraWrong === pr.value + pr.v.x);
  const h = hintsFor(g2, pr.hint, content.mistakes);
  assert.equal(h[pr.value + pr.v.x], content.mistakes.extra_number);
});
