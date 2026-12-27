// Tests for the printable math sheets.   Run: node --test subjects/math/tests/js/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { genTasks, sheetRng } from '../../../../shared/js/sheets/gen.js';
import { makeRng } from '../../../../shared/js/core/rng.js';
import { sheet as calc3, evaluate } from '../../js/sheets/g3-calc.js';
import { sheet as geo } from '../../js/sheets/g3-geo.js';
import { sheet as logic } from '../../js/sheets/logic.js';
import { makeSheet as makeG4 } from '../../js/sheets/g4-calc.js';
import { SHEETS } from '../../js/sheets/index.js';
import { numberWords, toRoman } from '../../js/games/grade4.js';
import { calc, crosses, fits } from '../../js/arith.js';
import { makeWeakSheet } from '../../js/sheets/weak.js';
import { makeSkills } from '../../../../shared/js/core/skills.js';
import { makeContent } from '../../js/data.js';
import { BASE_TERMS } from '../../js/terms.js';
import { registry } from '../../js/games/index.js';

const SEEDS = Array.from({ length: 40 }, (_, k) => 1 + k * 24593);
const ui = JSON.parse(readFileSync(new URL('../../i18n/bg/ui.json', import.meta.url), 'utf8'));
const CURRICULUM = JSON.parse(readFileSync(new URL('../../data/curriculum.json', import.meta.url), 'utf8'));
const CONTENT = makeContent(JSON.parse(readFileSync(new URL('../../data/content.json', import.meta.url), 'utf8')));
const SKILL = Object.fromEntries(CURRICULUM.skills.map((s) => [s.id, s]));
const g4 = makeG4({ skills: SKILL, content: CONTENT });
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
  for (const def of [calc3, geo, logic, g4]) {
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
    for (const t of tasksOf(calc3, 'mul', n)) {   // one-digit · two-digit: beyond the table, so not through evaluate
      const [a, , b] = t.tokens;
      assert.equal(a * b, t.ans, t.key);
      assert.ok(Math.min(a, b) <= 9 && Math.max(a, b) >= 10 && t.ans <= 99, t.key);
    }
    for (const id of ['as2', 'col', 'as1', 'tbl', 'ord', 'brk']) {
      for (const t of tasksOf(calc3, id, n)) {
        assert.equal(evaluate(t.tokens), t.ans, `${id}: ${t.key}`);
        assert.ok(t.ans >= 0 && t.ans <= 100, `${id}: ${t.key}`);
      }
    }
    for (const t of tasksOf(calc3, 'eq', n)) {
      assert.equal(evaluate(sub(t.eq.left, t.ans)), evaluate(t.eq.right), t.key);
      assert.ok(Number.isInteger(t.ans) && t.ans >= 2 && t.ans <= 99, t.key);
    }
  }
});

test('calculation: the regrouping kinds really regroup (or not)', () => {
  for (const n of SEEDS) {
    for (const t of tasksOf(calc3, 'as1', n)) {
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

test('every registered sheet has a module with a sheet or a makeSheet, and the grade-4 sheet is under grade 4', async () => {
  for (const e of SHEETS) {
    const mod = await e.load();
    assert.ok(mod.sheet || typeof mod.makeSheet === 'function', e.id);
    const def = mod.sheet ?? mod.makeSheet({ skills: SKILL, content: CONTENT });
    assert.equal(def.id, e.id);
  }
  assert.equal(SHEETS.find((e) => e.id === 'g4-calc').grade, 4);
});

test('grade 4, numbers: words, classes, comparing and Roman numerals are right and stay in the skills\' ranges', () => {
  const max = (id) => SKILL[id].params.max;
  for (const n of SEEDS) {
    for (const t of tasksOf(g4, 'rd', n)) {
      assert.ok(t.n >= 1000 && t.n < max('g4.num.big'), t.key);
      assert.equal(t.ans, t.key.startsWith('w') ? t.n : numberWords(t.n), t.key);
      assert.ok(t.html.includes(numberWords(t.n)), t.key);
    }
    for (const t of tasksOf(g4, 'exp', n)) {
      assert.equal(t.parts.reduce((a, b) => a + b, 0), t.n, t.key);
      assert.ok(t.n < max('g4.num.classes'), t.key);
      assert.ok(t.key.startsWith('s') ? t.ans === t.n : t.parts.includes(t.ans), t.key);
    }
    for (const t of tasksOf(g4, 'cmp', n)) {
      assert.equal(t.ans, t.a > t.b ? '>' : t.a < t.b ? '<' : '=', t.key);
      assert.ok(Math.max(t.a, t.b) < max('g4.num.compare_big') && Math.min(t.a, t.b) >= 1000, t.key);
    }
    for (const t of tasksOf(g4, 'rom', n)) {
      assert.ok((t.n >= 1 && t.n <= 20) || t.n === 50 || t.n === 100, t.key);
      assert.equal(t.ans, t.key.startsWith('r') ? t.n : toRoman(t.n), t.key);
      assert.ok(t.html.includes(toRoman(t.n)), t.key);
    }
  }
});

test('grade 4, calculation: answers are right and every task fits its skill (range, crossing, digits, factors)', () => {
  const fit = (id, [a, op, b]) => fits(SKILL[id].params, a, op, b);
  for (const n of SEEDS) {
    for (const t of tasksOf(g4, 'col', n)) {
      const [a, op, b] = t.tokens;
      assert.equal(calc(t.tokens), t.ans, t.key);
      const cross = crosses(a, op, b);
      assert.ok(fit(cross ? 'g4.num.addsub_big_cross' : 'g4.num.addsub_big', t.tokens), t.key);
      assert.ok(a >= 1000 && b >= 100, t.key);
    }
    const kinds = new Set(tasksOf(g4, 'col', n, 12).map((t) => `${t.tokens[1]}${crosses(...t.tokens)}`));
    assert.equal(kinds.size, 4, 'col: +/− with and without crossing');
    for (const [id, skill] of [['mul1', 'g4.num.mul_1digit_big'], ['div1', 'g4.num.div_1digit_big'], ['mul2', 'g4.num.mul_2digit'], ['div2', 'g4.num.div_2digit']]) {
      for (const t of tasksOf(g4, id, n)) {
        assert.equal(calc(t.tokens), t.ans, `${id}: ${t.key}`);
        assert.ok(Number.isInteger(t.ans) && fit(skill, t.tokens), `${id}: ${t.key}`);
      }
    }
    for (const t of tasksOf(g4, 'mul2', n)) {
      const [a, , b] = t.tokens;
      assert.deepEqual(t.partial, [a * (b % 10), a * Math.floor(b / 10)], t.key);
      assert.equal(t.partial[0] + 10 * t.partial[1], t.ans, t.key);
    }
    for (const t of tasksOf(g4, 'unk', n)) {
      const { a, op, c } = t.eq;
      assert.equal(calc([a, op, t.ans]), c, t.key);
      assert.ok(fit(op === '-' ? 'g4.num.unknown_subtrahend' : 'g4.num.unknown_divisor', [a, op, t.ans]), t.key);
    }
  }
});

test('grade 4, area: S = a · b within the skill\'s range; unit conversions keep the area', () => {
  for (const n of SEEDS) {
    for (const t of tasksOf(g4, 'area', n)) {
      assert.equal(t.ans, t.a * t.b, t.key);
      assert.ok(t.ans <= SKILL['g4.meas.area'].params.max, t.key);
    }
    for (const t of tasksOf(g4, 'aun', n)) {
      assert.equal(t.base[0], t.base[1], t.key);
      assert.ok(Number.isInteger(t.ans) && t.ans > 0, t.key);
    }
  }
});
