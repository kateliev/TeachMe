// Tests for the printable math sheets.   Run: node --test subjects/math/tests/js/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { genTasks, sheetRng } from '../../../../shared/js/sheets/gen.js';
import { makeRng } from '../../../../shared/js/core/rng.js';
import { sheet as calc, evaluate } from '../../js/sheets/g3-calc.js';
import { sheet as geo } from '../../js/sheets/g3-geo.js';
import { sheet as logic } from '../../js/sheets/logic.js';
import { makeWeakSheet } from '../../js/sheets/weak.js';
import { makeSkills } from '../../../../shared/js/core/skills.js';
import { makeContent } from '../../js/data.js';
import { BASE_TERMS } from '../../js/terms.js';
import { registry } from '../../js/games/index.js';

const SEEDS = Array.from({ length: 40 }, (_, k) => 1 + k * 24593);
const ui = JSON.parse(readFileSync(new URL('../../i18n/bg/ui.json', import.meta.url), 'utf8'));
const tasksOf = (def, id, n, count = 24) => {
  const i = def.sections.findIndex((s) => s.id === id);
  return genTasks(def.sections[i], i, count, n);
};
const sub = (tokens, x) => tokens.map((t) => (t === 'x' ? x : t));

test('the sheet random source is the shared mulberry32', () => {
  const a = sheetRng(42), b = makeRng(42);
  for (let k = 0; k < 20; k++) assert.equal(a.f(), b.next());
  const r = sheetRng(7);
  for (let k = 0; k < 500; k++) { const v = r.int(3, 5); assert.ok(v >= 3 && v <= 5 && Number.isInteger(v)); }
});

test('every section of every sheet has its texts and a full, repeatable set of tasks', () => {
  for (const def of [calc, geo, logic]) {
    for (const k of ['title', 'text', 'head']) assert.ok(ui[`${def.id}.${k}`], `${def.id}.${k}`);
    for (const id of [...(def.defaults ?? []), ...(def.core ?? [])]) assert.ok(def.sections.some((s) => s.id === id), id);
    def.sections.forEach((s, i) => {
      assert.ok(ui[`${def.id}.${s.id}`] && ui[`${def.id}.${s.id}.title`], `${def.id}.${s.id}`);
      for (const n of SEEDS.slice(0, 8)) {
        const count = (s.grow === false ? 1 : 3) * s.cols, tasks = genTasks(s, i, count, n);
        assert.equal(tasks.length, count, `${s.id} #${n}`);
        assert.equal(new Set(tasks.map((t) => t.key)).size, count, `${s.id} #${n}: repeated task`);
        for (const t of tasks) assert.match(t.html, /class="ans"|class="ok"/, `${s.id}: no answer in ${t.key}`);
        assert.deepEqual(genTasks(s, i, count, n).map((t) => t.html), tasks.map((t) => t.html));
      }
    });
  }
});

test('calculation: every answer is right and stays within 0..100 and the multiplication table', () => {
  for (const n of SEEDS) {
    for (const t of tasksOf(calc, 'mul', n)) {   // one-digit · two-digit: beyond the table, so not through evaluate
      const [a, , b] = t.tokens;
      assert.equal(a * b, t.ans, t.key);
      assert.ok(Math.min(a, b) <= 9 && Math.max(a, b) >= 10 && t.ans <= 99, t.key);
    }
    for (const id of ['as2', 'col', 'as1', 'tbl', 'ord', 'brk']) {
      for (const t of tasksOf(calc, id, n)) {
        assert.equal(evaluate(t.tokens), t.ans, `${id}: ${t.key}`);
        assert.ok(t.ans >= 0 && t.ans <= 100, `${id}: ${t.key}`);
      }
    }
    for (const t of tasksOf(calc, 'eq', n)) {
      assert.equal(evaluate(sub(t.eq.left, t.ans)), evaluate(t.eq.right), t.key);
      assert.ok(Number.isInteger(t.ans) && t.ans >= 2 && t.ans <= 99, t.key);
    }
  }
});

test('calculation: the regrouping kinds really regroup (or not)', () => {
  for (const n of SEEDS) {
    for (const t of tasksOf(calc, 'as1', n)) {
      const [a, op, b] = t.tokens;
      assert.ok(op === '+' ? (a % 10) + b >= 10 : (a % 10) < b, t.key);
    }
  }
});

test('geometry: answers are whole numbers to 100, areas and perimeters agree with the figures', () => {
  for (const n of SEEDS) {
    for (const id of ['per', 'psh', 'mis', 'rl', 'rul']) {
      for (const t of tasksOf(geo, id, n)) assert.ok(Number.isInteger(t.ans) && t.ans > 0 && t.ans <= 100, `${id}: ${t.key} → ${t.ans}`);
    }
    for (const t of tasksOf(geo, 'grd', n)) {
      assert.ok(t.ans % 2 === 0 && t.ans >= 2 * Math.ceil(2 * Math.sqrt(t.area)), `grid: ${t.key}`);   // P is even and at least that of a square
      assert.equal(t.area, t.key.split('|').length);
    }
    for (const t of tasksOf(geo, 'rl', n)) {
      const m = /^R(\d+)x(\d+)$/.exec(t.key);
      if (m) { assert.equal(t.ans, 2 * (+m[1] + +m[2])); assert.equal(t.area, m[1] * m[2]); }
      else {
        const [W, H, w, h] = t.key.slice(1).split('.').map(Number);
        assert.equal(t.ans, 2 * (W + H)); assert.equal(t.area, W * H - w * h);
      }
    }
    for (const t of tasksOf(geo, 'cnt', n)) assert.ok([3, 5, 6, 10].includes(t.ans), t.key);
    for (const t of tasksOf(geo, 'uni', n)) assert.ok(Number.isInteger(t.ans) && t.ans > 0, t.key);
  }
});

test('geometry: the table counts as two answers and does not grow', () => {
  const tab = geo.sections.find((s) => s.id === 'tab');
  assert.equal(tab.grow, false);
  assert.equal(tasksOf(geo, 'tab', 5, 2)[0].points, 2);
});

test('weak-skills sheet: every open math skill generates repeatable tasks with answers', () => {
  const curriculum = JSON.parse(readFileSync(new URL('../../data/curriculum.json', import.meta.url), 'utf8'));
  const content = makeContent(JSON.parse(readFileSync(new URL('../../data/content.json', import.meta.url), 'utf8')));
  const skills = makeSkills(curriculum, { baseTerms: BASE_TERMS });
  const openIds = skills.list.filter((s) => !s.blocked).map((s) => s.id);
  for (let i = 0; i < openIds.length; i += 6) {
    const def = makeWeakSheet({ skills, content, registry, skillIds: openIds.slice(i, i + 6) });
    def.sections.forEach((sec, idx) => {
      const tasks = genTasks(sec, idx, sec.cols * 2, 17);
      assert.ok(tasks.length >= sec.cols, `weak section ${sec.id}: only ${tasks.length} tasks`);
      for (const t of tasks) assert.match(t.html, /class="ans"|class="ok"/, `weak ${sec.id}: no answer in ${t.key}`);
    });
  }
});
