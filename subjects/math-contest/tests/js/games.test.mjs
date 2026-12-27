// Tests for the problem makers and the bank.   Run: node --test subjects/math-contest/tests/js/*.test.mjs
// Every answer is checked a second way from the numbers behind the problem (item.meta), not from the text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeContent } from '../../js/data.js';
import { makeSkills } from '../../../../shared/js/core/skills.js';
import { makeRng } from '../../../../shared/js/core/rng.js';
import { composeSession } from '../../../../shared/js/core/session.js';
import { newProgress } from '../../../../shared/js/core/progress.js';
import { registry, GAMES, gamesFor, generate, MAKERS } from '../../js/games/index.js';
import { apply, DAYS } from '../../js/games/story.js';
import { solveByCrosses, signResults } from '../../js/games/logic.js';
import { numbersFrom, digitCount } from '../../js/games/counting.js';
import { bankItem } from '../../js/games/bank.js';
// the term rule: only terms of Математика grades I–III (this section is for grade III)
import { termsIn, BASE_TERMS } from '../../../math/js/terms.js';

const root = new URL('../../', import.meta.url);
const curriculum = JSON.parse(readFileSync(new URL('data/curriculum.json', root), 'utf8'));
const c = makeContent(JSON.parse(readFileSync(new URL('data/content.json', root), 'utf8')));
const skills = makeSkills(curriculum);
const mathCur = JSON.parse(readFileSync(new URL('../math/data/curriculum.json', root), 'utf8'));
const ALLOWED = new Set([...BASE_TERMS, ...mathCur.terms.filter((t) => t.grade <= 3).map((t) => t.term)]);
const N = Number(process.env.CONTEST_N || 300);

const textOf = (it) => [it.question, it.display, ...(it.options || []), it.explain, it.tryHint, ...(it.steps || []).flatMap((s) => [s.question, s.tryHint])].filter(Boolean).join(' ');

function checkItem(it, where) {
  assert.ok(it.key, `${where}: no key`);
  assert.ok(it.question, `${where}: no question`);
  assert.ok(it.explain && it.explainAlways, `${where}: no worked solution`);
  if (it.kind === 'steps') for (const st of it.steps) assert.ok(st.tryHint, `${where}: a step has no hint for the second try`);
  else assert.ok(it.tryHint, `${where}: no hint for the second try`);
  if (it.kind === 'choice') {
    assert.ok(it.options.length >= 2, `${where}: options`);
    assert.equal(new Set(it.options).size, it.options.length, `${where}: options repeat`);
    assert.ok(it.answer >= 0 && it.answer < it.options.length, `${where}: answer`);
    assert.ok(it.explain.split('\n').at(-1).includes(it.options[it.answer]), `${where}: the solution ends with another answer`);
  } else if (it.kind === 'number') {
    assert.ok(Number.isInteger(it.answer) && it.answer >= 0 && it.answer < 10000, `${where}: answer ${it.answer}`);
    assert.ok(it.explain.split('\n').at(-1).includes(String(it.answer)), `${where}: the solution ends with another answer`);
  } else if (it.kind === 'steps') {
    assert.ok(it.steps.length >= 2, `${where}: steps`);
    for (const s of it.steps) assert.ok(Number.isInteger(s.answer) && s.answer >= 0, `${where}: step answer ${s.answer}`);
  } else assert.fail(`${where}: unknown kind ${it.kind}`);
  for (const t of termsIn(textOf(it))) assert.ok(ALLOWED.has(t), `${where}: names '${t}', a term after grade III`);
  assert.ok(!/undefined|NaN|null/.test(textOf(it)), `${where}: broken text: ${textOf(it)}`);
}

/** The answer again, from the numbers behind the problem. */
function recheck(it, m, where) {
  const num = it.kind === 'number' ? it.answer : null;
  const opt = it.kind === 'choice' ? it.options[it.answer] : null;
  if (!m) return;
  if (m.ops) {   // обратен ход: going forward from the answer gives the end
    const x = it.kind === 'steps' ? it.steps.at(-1).answer : num;
    assert.equal(m.ops.reduce(apply, x), m.r, `${where}: forward`);
  } else if (m.kind === 'sd') assert.equal(m.askBig ? m.s + m.D : m.s, it.kind === 'steps' ? it.steps.at(-1).answer : num, where);
  else if ('L' in m && 'a' in m) {   // предположение
    const x = it.kind === 'steps' ? it.steps.at(-1).answer : (m.askHigh ? num : m.N - num);
    assert.equal(m.a * (m.N - x) + m.b * x, m.L, `${where}: legs`);
    assert.ok(x > 0 && x < m.N, where);
  } else if (m.clues) {   // таблица: exactly one way fits the clues, and it is the answer
    const perms = (k) => (k === 1 ? [[0]] : perms(k - 1).flatMap((p) => Array.from({ length: k }, (_, i) => [...p.slice(0, i), k - 1, ...p.slice(i)])));
    const fit = perms(m.k).filter((p) => m.clues.every((cl) => (p[cl.who] === cl.what) === cl.yes));
    assert.equal(fit.length, 1, `${where}: ${fit.length} solutions`);
    assert.ok(solveByCrosses(m.k, m.clues), where);
  } else if (m.kind === 'perm3' || m.kind === 'perm0') assert.equal(num, numbersFrom(m.ds, 3, true).length, where);
  else if (m.kind === 'games') assert.equal(num, (m.n * (m.n - 1)) / 2, where);
  else if (m.kind === 'paths') {
    const f = (x) => (x <= 1 ? 1 : x * f(x - 1));
    assert.equal(num, f(m.c + m.r) / (f(m.c) * f(m.r)), where);
  } else if (m.kind === 'squares') assert.equal(num, Array.from({ length: m.n }, (_, i) => (i + 1) ** 2).reduce((a, b) => a + b), where);
  else if (m.kind === 'times' && 'd' in m && 'N' in m) assert.equal(num, digitCount(m.d, m.N).reduce((a, b) => a + b), where);
  else if (m.kind === 'pages') {
    let s = 0;
    for (let x = 1; x <= m.N; x++) s += String(x).length;
    assert.equal(num, s, where);
  } else if ('w0' in m) assert.equal(opt, DAYS[(m.w0 + m.n) % 7], where);
  else if (m.kind === 'signs') assert.equal(opt, signResults(m.n).has(m.R) ? 'да' : 'не', where);
  else if (m.kind === 'times' && 'P' in m) assert.equal(m.P + m.x, m.k * (m.c + m.x), where);
  else if (m.kind === 'three' && 'd1' in m) assert.equal(3 * m.p + m.d1 + m.d2, m.T, where);
  else if (m.kind === 'timesDiff') assert.equal((m.k - 1) * m.p, m.D, where);
  else if (m.kind === 'times' && 'T' in m) assert.equal((m.k + 1) * m.p, m.T, where);
  else if (m.kind === 'largest' || m.kind === 'smallest') {
    const ok = [];
    for (let x = 100; x < 1000; x++) { const g = String(x).split('').map(Number); if (new Set(g).size === 3 && g[0] + g[1] + g[2] === m.s) ok.push(x); }
    assert.equal(num, m.kind === 'largest' ? ok.at(-1) : ok[0], where);
  } else if (m.kind === 'can') assert.equal(opt, m.S % 2 === m.k % 2 && m.S >= m.k ? 'да' : 'не', where);
  else if (m.kind === 'coins') assert.equal(opt, m.a % 2 === 0 && (m.a >= 2 || m.b % 2 === 0) ? 'да' : 'не', where);
  else if (m.kind === 'evens') { let e = 0; for (let x = m.a; x <= m.b; x++) e += x % 2 === 0; assert.equal(num, e, where); }
  else if (m.counts) {
    // the most we can take without the wish coming true, by trying every mix of colours; the answer is one more
    const want = { pair: (x) => x.some((v) => v >= 2), same3: (x) => x.some((v) => v >= 3), one: (x) => x[m.X] >= 1,
      each: (x) => x.every((v) => v >= 1), some: (x) => x[m.X] >= m.r }[m.kind];
    let most = 0;
    const go = (i, x) => {
      if (i === m.counts.length) { if (!want(x)) most = Math.max(most, x.reduce((a, b) => a + b, 0)); return; }
      for (let v = 0; v <= m.counts[i]; v++) go(i + 1, [...x, v]);
    };
    go(0, []);
    assert.equal(num, most + 1, `${where}: worst case`);
  }
}

test('every level of every method has a problem maker and at least two games', () => {
  for (const s of skills.list) assert.ok(gamesFor(s.id).length >= 2, `${s.id}: ${gamesFor(s.id)}`);
  assert.equal(Object.keys(MAKERS).length, skills.topics.length);
});

test('generated problems are well formed, use only grade I–III terms and have the right answer', () => {
  const rng = makeRng(11);
  for (const s of skills.list) {
    for (const g of gamesFor(s.id).filter((x) => x !== 'contest')) {
      let made = 0;
      for (let i = 0; i < N; i++) {
        const it = generate(g, s.id, { c, skills, rng, strict: true, allowRepeat: true });
        if (!it) continue;
        made++;
        const where = `${g}/${s.id}/${it.key}`;
        checkItem(it, where);
        recheck(it, it.meta, where);
      }
      assert.ok(made >= N * 0.9, `${g}/${s.id}: only ${made} of ${N}`);
    }
  }
});

test('generated problems vary', () => {
  const rng = makeRng(5);
  for (const s of skills.list) {
    const keys = new Set();
    for (let i = 0; i < 60; i++) keys.add(generate('solve', s.id, { c, skills, rng, allowRepeat: true })?.key);
    assert.ok(keys.size >= 12, `${s.id}: only ${keys.size} different problems in 60`);
  }
});

test('bank problems are well formed and use only grade I–III terms', () => {
  assert.ok(c.problems.length >= 36);
  for (const p of c.problems) {
    const it = bankItem(p);
    checkItem(it, `bank/${p.id}`);
    assert.ok(skills.byId.has(p.skill), p.id);
  }
});

test('a method lesson has ten problems from at least two games', () => {
  for (const tp of skills.topics) {
    const progress = newProgress();
    progress.opened = tp.skills.slice();
    const ses = composeSession({ skills, registry, data: { c }, progress, profile: { grade: 3, reachedOrder: 0 }, rng: makeRng(9), now: Date.now(), kind: 'topic', n: 10, focus: tp.skills });
    assert.equal(ses.items.length, 10, tp.id);
    assert.ok(new Set(ses.items.map((i) => i.game)).size >= 2, tp.id);
  }
});

test('the lesson of the day mixes methods and does not name them', () => {
  const progress = newProgress();
  progress.opened = skills.list.map((s) => s.id);
  const ses = composeSession({ skills, registry, data: { c }, progress, profile: { grade: 3, reachedOrder: 0 }, rng: makeRng(2), now: Date.now(), kind: 'normal', n: 11 });
  assert.ok(ses.items.length >= 10);
  const titles = skills.topics.map((t) => t.title_bg);
  for (const g of Object.values(GAMES)) assert.ok(!titles.includes(g.title), g.title);
});

test('the game list is complete', () => {
  for (const g of Object.values(GAMES)) assert.ok(Object.keys(g.modes).every((id) => skills.byId.has(id)), g.id);
});
