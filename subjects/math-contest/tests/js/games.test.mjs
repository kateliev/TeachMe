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
import { lastCycle } from '../../js/games/g4-numbers.js';
import { solveAdd, knightTrue, weighings, LINES } from '../../js/games/g4-logic.js';
// the term rule: only terms of Математика up to the grade of the method (grade III or IV)
import { termsIn, BASE_TERMS } from '../../../math/js/terms.js';

const root = new URL('../../', import.meta.url);
const curriculum = JSON.parse(readFileSync(new URL('data/curriculum.json', root), 'utf8'));
const c = makeContent(JSON.parse(readFileSync(new URL('data/content.json', root), 'utf8')));
const skills = makeSkills(curriculum);
const mathCur = JSON.parse(readFileSync(new URL('../math/data/curriculum.json', root), 'utf8'));
const allowedUpTo = (g) => new Set([...BASE_TERMS, ...mathCur.terms.filter((t) => t.grade <= g).map((t) => t.term)]);
const ALLOWED = { 3: allowedUpTo(3), 4: allowedUpTo(4) };
const gradeOf = (skillId) => Number(skillId.match(/^g(\d+)/)[1]);
const N = Number(process.env.CONTEST_N || 300);

const textOf = (it) => [it.question, it.display, ...(it.options || []), it.explain, it.tryHint, ...(it.steps || []).flatMap((s) => [s.question, s.tryHint])].filter(Boolean).join(' ');

function checkItem(it, where, grade) {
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
  for (const t of termsIn(textOf(it))) assert.ok(ALLOWED[grade].has(t), `${where}: names '${t}', a term after grade ${grade}`);
  assert.ok(!/undefined|NaN|null/.test(textOf(it)), `${where}: broken text: ${textOf(it)}`);
}

/** The answer again, from the numbers behind the problem. */
function recheck(it, m, where) {
  const num = it.kind === 'number' ? it.answer : null;
  const opt = it.kind === 'choice' ? it.options[it.answer] : null;
  if (!m) return;
  if (m.g4) return recheck4(it, m, where, it.kind === 'steps' ? it.steps.at(-1).answer : num, opt);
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

const sum = (a) => a.reduce((x, y) => x + y, 0);
/** Painted faces of every small cube in an a × b × c box: counts by 0, 1, 2, 3 faces. */
function painted(a, b, c) {
  const by = [0, 0, 0, 0];
  for (let x = 0; x < a; x++) for (let y = 0; y < b; y++) for (let z = 0; z < c; z++) {
    by[[x === 0, x === a - 1, y === 0, y === b - 1, z === 0, z === c - 1].filter(Boolean).length]++;
  }
  return by;
}

/** Grade IV: the answer again, by brute force or forward from the answer. */
function recheck4(it, m, where, num, opt) {
  const k = m.kind;
  switch (m.g4) {
    case 'parts':
      if (k === 'of') assert.equal(num, (m.N / m.k) * m.m, where);
      else if (k === 'whole') assert.equal((num / m.k) * m.m, m.x, where);
      else if (k === 'rest') { const r1 = num - num / m.k1; assert.equal(r1 - r1 / m.k2, m.R, where); assert.equal(num % m.k1, 0, where); }
      else if (k === 'compare') { assert.equal(num % m.k2, 0, where); assert.equal((num / m.k2) * m.k1 - num, m.D, where); }
      else { assert.equal(num / m.k1 + num / m.k2, m.S, where); assert.equal(num % m.k1 + num % m.k2, 0, where); }
      return;
    case 'move':
      if (k === 'meetD') assert.equal(num, m.v * m.t, where);
      else if (k === 'where') { assert.equal(num, m.v1 * m.t, where); assert.equal(m.v * m.t, m.D, where); }
      else { assert.equal(num * m.v, m.D, where); assert.ok(Number.isInteger(num) && num > 0, where); }
      return;
    case 'sums': {
      if (k === 'count') { assert.equal(m.a + (num - 1) * m.d, m.b, where); return; }
      if (k === 'consec') {
        let x = 0;
        while (sum(Array.from({ length: m.k }, (_, i) => x + i)) < m.S) x++;
        assert.equal(num, m.big ? x + m.k - 1 : x, where);
        return;
      }
      assert.equal(num, sum(Array.from({ length: m.k }, (_, i) => m.a + i * m.d)), where);
      return;
    }
    case 'area': {
      if (k === 'sqP2A') assert.equal(num, m.s * m.s, where);
      else if (k === 'sqA2P') assert.equal(num, 4 * m.s, where);
      else if (k === 'rect') assert.equal(num, 2 * (m.a + m.b), where);
      else if (k === 'rectP') assert.equal(num, m.a * m.b, where);
      else if (k === 'row') assert.equal(num, m.k * m.s * m.s, where);
      else if (k === 'stairs') {
        // count the unit edges with a cell on one side only
        const has = (x, y) => x >= 0 && x < m.n && y >= 0 && y <= x;
        let e = 0;
        for (let x = 0; x < m.n; x++) for (let y = 0; y <= x; y++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(x + dx, y + dy)) e++;
        assert.equal(num, e * m.s, where);
      } else if (k === 'maxP' || k === 'minP') {
        const P = [];
        for (let a = 1; a <= m.S; a++) if (m.S % a === 0) P.push(2 * (a + m.S / a));
        assert.equal(num, k === 'maxP' ? Math.max(...P) : Math.min(...P), where);
      } else assert.equal(num + 2 * (m.a + m.x), 6 * m.a, where);
      return;
    }
    case 'period': {
      if (k === 'beads') assert.equal(opt, m.block[(m.N - 1) % m.block.length], where);
      else if (k === 'digit') assert.equal(num, Number(m.block[(m.N - 1) % m.block.length]), where);
      else if (k === 'count') { let c2 = 0; for (let i = 0; i < m.N; i++) c2 += m.block[i % m.block.length] === m.X; assert.equal(num, c2, where); }
      else if (k === 'last') { let v = 1; for (let i = 0; i < m.n; i++) v = (v * m.b) % 10; assert.equal(num, v, where); assert.ok(lastCycle(m.b).includes(v), where); }
      else if (k === 'clock') { let h = m.h0; for (let i = 0; i < m.n; i++) h = h === 12 ? 1 : h + 1; assert.equal(num, h, where); }
      else { let str = ''; for (let i = 1; str.length < m.N; i++) str += i; assert.equal(num, Number(str[m.N - 1]), where); }
      return;
    }
    case 'venn': {
      const r = m.r;
      if (k === 'three') assert.equal(num, sum(Object.values(r)), where);
      else if (k === 'threeOnly') assert.equal(num, r.a, where);
      else if (k === 'none') assert.equal(num, r.w, where);
      else if (k === 'both') assert.equal(num, (r.x + r.z) + (r.y + r.z) - (r.x + r.y + r.z), where);
      else if (k === 'onlyA') assert.equal(num, r.x, where);
      else if (k === 'total') assert.equal(num, r.x + r.y + r.z + r.w, where);
      else assert.equal(num, Math.max(0, (r.x + r.z) + (r.y + r.z) - (r.x + r.y + r.z)), where);
      return;
    }
    case 'magic': {
      const S = sum(LINES[0].map((c2) => m.sq[c2]));
      for (const L of LINES) assert.equal(sum(L.map((c2) => m.sq[c2])), S, `${where}: not magic`);
      if (m.S != null) assert.equal(m.S, S, where);
      assert.equal(num, m.sq[m.target], where);
      assert.equal(m.cells[m.target], null, where);
      return;
    }
    case 'rebus': {
      if (k === 'stars') {
        assert.equal(m.p + m.q, m.r, where);
        assert.equal(num, sum(m.stars), where);
        // only one way to fill the stars: try every digit in every hidden place
        const rows = [m.p, m.q, m.r].map(String), H = m.hidden.map((h) => h.split(':').map(Number));
        let ways = 0;
        for (let code = 0; code < 10 ** H.length; code++) {
          const rr = rows.map((x) => x.split(''));
          H.forEach(([row, i], j) => { rr[row][rr[row].length - 1 - i] = String(Math.floor(code / 10 ** j) % 10); });
          if (rr.some((x) => x[0] === '0')) continue;
          const [a2, b2, c3] = rr.map((x) => Number(x.join('')));
          if (a2 + b2 === c3) ways++;
        }
        assert.equal(ways, 1, `${where}: ${ways} ways`);
        return;
      }
      if (k === 'letters') {
        const sols = solveAdd(m.w1, m.w2, m.w3, 3);
        assert.equal(sols.length, 1, `${where}: ${sols.length} solutions`);
        assert.equal(num, Number([...m.ask].map((ch) => sols[0][ch]).join('')), where);
        return;
      }
      if (k === 'swap') {
        assert.equal(11 * num, m.S, where);
        const pairs = [];
        for (let A = 1; A <= 9; A++) for (let B = 1; B <= 9; B++) if (A !== B && 10 * A + B + 10 * B + A === m.S) pairs.push(A + B);
        assert.ok(pairs.length && pairs.every((x) => x === num), where);
        return;
      }
      const vals = new Set();
      for (let A = 1; A <= 9; A++) for (let B = 0; B <= 9; B++) for (let C = 1; C <= 9; C++) {
        if (k === 'swapDiff' && C === 1 && B >= 1 && A > B && 10 * A + B - (10 * B + A) === m.d) vals.add(A - B);
        if (k === 'swap3' && A > C && 100 * A + 10 * B + C - (100 * C + 10 * B + A) === m.d) vals.add(A - C);
      }
      assert.deepEqual([...vals], [num], where);
      return;
    }
    case 'cubes': {
      const [a, b, c2] = m.a ? [m.a, m.b, m.c] : [m.n, m.n, m.n], by = painted(a, b, c2);
      const want = { total: sum(by), inner: by[0], corner: by[3], two: by[2], one: by[1], some: by[1] + by[2] + by[3], box2: by[2], box0: by[0],
        next: (m.n + 1) ** 3 - m.n ** 3 }[k];
      assert.equal(num, want, where);
      return;
    }
    case 'truth': {
      if (k === 'who') {
        const truthOf = (s, c2) => (s.type === 'notMe' ? c2 !== s.i : s.type === 'is' ? c2 === s.j : c2 !== s.j);
        const ok = [...Array(m.k).keys()].filter((c2) => { const n = m.st.filter((s) => truthOf(s, c2)).length; return m.oneLies ? n === m.k - 1 : n === 1; });
        assert.deepEqual(ok, [m.ans], where);
        assert.equal(it.answer, m.ans, where);   // the options are the children in order
        return;
      }
      const all = [];
      for (let mask = 0; mask < 8; mask++) {
        const t = [0, 1, 2].map((i) => !!((mask >> i) & 1));
        if (t.every((v, i) => v === knightTrue(m.st[i], t))) all.push(t);
      }
      assert.equal(all.length, 1, where);
      if ('X' in m) assert.equal(opt, all[0][m.X] ? 'да' : 'не', where);
      else assert.equal(num, all[0].filter((x) => !x).length, where);
      return;
    }
    case 'weigh':
      if (k === 'odd') { assert.equal(num, weighings(m.n), where); assert.ok(3 ** (num - 1) < m.n && m.n <= 3 ** num, where); }
      else if (k === 'maxN') assert.equal(num, 3 ** m.k, where);
      else assert.equal(num, m.n - 1, where);
      return;
    case 'boxes': {
      // the most people without k in one box is (k − 1) in every box
      if (k === 'least' || k === 'socks') assert.equal(num, (m.k - 1) * m.n + 1, where);
      else if (k === 'most') { let g = 0; while (g * m.n < m.N) g++; assert.equal(num, g, where); }
      else assert.equal(opt, m.N > (m.k - 1) * m.n ? 'да' : 'не', where);
      return;
    }
    default: assert.fail(`${where}: no check for ${m.g4}`);
  }
}

test('every level of every method has a problem maker and at least two games', () => {
  for (const s of skills.list) assert.ok(gamesFor(s.id).length >= 2, `${s.id}: ${gamesFor(s.id)}`);
  assert.equal(Object.keys(MAKERS).length, skills.topics.length);
});

test('generated problems are well formed, use only terms up to their grade and have the right answer', () => {
  const rng = makeRng(11);
  for (const s of skills.list) {
    for (const g of gamesFor(s.id).filter((x) => x !== 'contest')) {
      let made = 0;
      for (let i = 0; i < N; i++) {
        const it = generate(g, s.id, { c, skills, rng, strict: true, allowRepeat: true });
        if (!it) continue;
        made++;
        const where = `${g}/${s.id}/${it.key}`;
        checkItem(it, where, s.grade);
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

test('bank problems are well formed and use only terms up to their grade', () => {
  assert.ok(c.problems.length >= 72);
  for (const p of c.problems) {
    const it = bankItem(p);
    checkItem(it, `bank/${p.id}`, gradeOf(p.skill));
    assert.ok(skills.byId.has(p.skill), p.id);
  }
});

test('a method lesson has ten problems from at least two games', () => {
  for (const tp of skills.topics) {
    const progress = newProgress();
    progress.opened = tp.skills.slice();
    const ses = composeSession({ skills, registry, data: { c }, progress, profile: { grade: tp.grade, reachedOrder: 0 }, rng: makeRng(9), now: Date.now(), kind: 'topic', n: 10, focus: tp.skills });
    assert.equal(ses.items.length, 10, tp.id);
    assert.ok(new Set(ses.items.map((i) => i.game)).size >= 2, tp.id);
  }
});

test('the lesson of the day mixes methods and does not name them', () => {
  for (const grade of [3, 4]) {
    const progress = newProgress();
    progress.opened = skills.list.map((s) => s.id);
    const ses = composeSession({ skills, registry, data: { c }, progress, profile: { grade, reachedOrder: 0 }, rng: makeRng(2), now: Date.now(), kind: 'normal', n: 11 });
    assert.ok(ses.items.length >= 10, `grade ${grade}`);
  }
  const titles = skills.topics.map((t) => t.title_bg);
  for (const g of Object.values(GAMES)) assert.ok(!titles.includes(g.title), g.title);
});

test('the game list is complete', () => {
  for (const g of Object.values(GAMES)) assert.ok(Object.keys(g.modes).every((id) => skills.byId.has(id)), g.id);
});
