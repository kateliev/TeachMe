// Tests for the number puzzles: every puzzle has exactly one answer, and a child can find it step by step.
// Run: node --test subjects/math/tests/js/puzzles.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../../../../shared/js/core/rng.js';
import { crosses } from '../../js/arith.js';
import {
  makePyramid, pyramidShape, makeTriangle, triangleShape, trianglesCorners, makeMagic, isMagic, solveSums, solveMagic,
  makeSudoku, solveSudokuSimply, boxOf, makeInequalities, countLatin, raceMove, raceKeys, raceRules,
} from '../../js/puzzles.js';

const SKILLS = [{ max: 10 }, { max: 20, cross: false }, { max: 20, cross: true }, { max: 100, tens: true },
  { max: 100, cross: false }, { max: 100, cross: true }, { max: 1000, cross: false }, { max: 1000, cross: true }];
const known = (board) => board.cells.map((c) => c.given);
const answers = (board) => board.cells.map((c) => c.answer);

test('pyramids: each number is the sum of the two under it, the range and carrying keep to the skill, one answer', () => {
  const rng = makeRng(1);
  for (const p of SKILLS) for (let i = 0; i < 150; i++) {
    const pz = makePyramid(rng, p, { blanks: 3 });
    assert.ok(pz, JSON.stringify(p));
    const { sums } = pyramidShape(pz.board.h), v = answers(pz.board);
    for (const [a, b, c] of sums) assert.equal(v[a] + v[b], v[c]);
    assert.ok(v.every((x) => x > 0 && x <= p.max));
    if (p.tens) assert.ok(v.every((x) => x % 10 === 0));
    const cr = sums.map(([a, b]) => crosses(v[a], '+', v[b]));
    if (p.cross === false) assert.ok(!cr.some(Boolean), `carrying in ${v}`);
    if (p.cross === true) assert.ok(cr.some(Boolean), `no carrying in ${v}`);
    assert.deepEqual(solveSums(v, known(pz.board), sums), v);
  }
});

test('triangles: the sides are the sums of the corners; three empty corners have one answer', () => {
  const rng = makeRng(2);
  for (const p of SKILLS) for (let i = 0; i < 100; i++) {
    const pz = makeTriangle(rng, p, { blanks: 2 });
    const v = answers(pz.board);
    for (const [a, b, c] of triangleShape().sums) assert.equal(v[a] + v[b], v[c]);
    assert.deepEqual(solveSums(v, known(pz.board), triangleShape().sums), v);
    const hard = makeTriangle(rng, p, { corners: true });
    assert.deepEqual(trianglesCorners(answers(hard.board).slice(3)), answers(hard.board).slice(0, 3));
  }
});

test('magic squares: all eight lines give the same sum, within the range, and the empty cells follow from the lines', () => {
  const rng = makeRng(3);
  for (const p of [{ max: 100, cross: true }, { max: 1000, cross: true }]) for (let i = 0; i < 200; i++) {
    const pz = makeMagic(rng, p, { blanks: 3 });
    const v = answers(pz.board);
    assert.ok(isMagic(v) && pz.sum <= p.max && new Set(v).size === 9, `${v}`);
    assert.deepEqual(solveMagic(v, known(pz.board), pz.sum), v);
  }
});

test('sudoku 4 × 4 and 6 × 6: a full valid solution, solved by the simple rules, the agreed number of digits shown', () => {
  const rng = makeRng(4);
  for (const n of [4, 6]) for (let i = 0; i < 100; i++) {
    const s = makeSudoku(rng, n), [R, C] = boxOf(n), g = s.solution;
    const unitsOk = (cells) => new Set(cells).size === n;
    for (let k = 0; k < n; k++) {
      assert.ok(unitsOk(g.slice(k * n, k * n + n)) && unitsOk([...Array(n).keys()].map((r) => g[r * n + k])));
      const br = Math.floor(k / (n / C)) * R, bc = (k % (n / C)) * C, box = [];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) box.push(g[(br + r) * n + bc + c]);
      assert.ok(unitsOk(box), `box ${k}`);
    }
    assert.deepEqual(solveSudokuSimply(s.grid, n), g);
    assert.equal(s.grid.filter(Boolean).length, n === 4 ? 8 : 18);
  }
});

test('inequalities: a Latin square, the signs are true, exactly one answer', () => {
  const rng = makeRng(5);
  for (let i = 0; i < 100; i++) {
    const f = makeInequalities(rng, 4, { signs: 6, minGivens: 2 });
    for (const { a, b, op } of f.signs) assert.ok(op === '<' ? f.solution[a] < f.solution[b] : f.solution[a] > f.solution[b]);
    assert.equal(countLatin(4, f.grid, f.signs), 1);
    assert.equal(countLatin(4, f.solution, f.signs), 1);
  }
});

test('reach the target: the computer always says the target when it can, and plays the key numbers when skilled', () => {
  const rng = makeRng(6);
  for (const grade of [1, 2, 3]) {
    const R = raceRules(grade), keys = raceKeys(R);
    for (let total = 0; total < R.target; total++) {
      const m = raceMove(rng, total, R, 1);
      assert.ok(m >= 1 && m <= R.step && total + m <= R.target);
      if (R.target - total <= R.step) assert.equal(total + m, R.target);
      else if ((R.target - total) % (R.step + 1)) assert.ok(keys.includes(total + m), `${total} + ${m}`);
    }
  }
});
