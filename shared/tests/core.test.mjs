// Tests for the shared engine with a tiny made-up subject.   Run: node --test shared/tests/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng } from '../js/core/rng.js';
import { makeSkills, unlockedSkills, makeTermMatcher } from '../js/core/skills.js';
import { makeRegistry } from '../js/core/registry.js';
import { composeSession, noRepeatsInRow } from '../js/core/session.js';
import { newProgress, recordSession, decay, openSkills, MASTERED, isDue, streakWeeks, exportJson, importJson } from '../js/core/progress.js';

const DAY = 86400000;
const curriculum = {
  skills: [
    { id: 'g1.n.count', grade: 1, order: 1, requires: [], terms: ['число'] },
    { id: 'g1.n.add', grade: 1, order: 2, requires: ['g1.n.count'], terms: ['събиране'] },
    { id: 'g1.n.sub', grade: 1, order: 3, requires: ['g1.n.add'], terms: ['изваждане'] },
    { id: 'g2.n.mul', grade: 2, order: 1, requires: ['g1.n.add'], terms: ['умножение'] },
    { id: 'g2.n.div', grade: 2, order: 2, requires: ['g2.n.mul'], terms: ['деление'] },
    { id: 'g2.n.font', grade: 2, order: 3, requires: [], terms: ['число'], blocked: 'test' },
  ],
  terms: [],
  topics: [{ id: 'g1.t1', grade: 1, title_bg: 'Числа' }, { id: 'g2.t1', grade: 2, title_bg: 'Умножение' }],
};
curriculum.skills.forEach((s) => { s.topic = `g${s.grade}.t1`; });
const skills = makeSkills(curriculum, { baseTerms: ['число'] });
const mode = (op) => (ctx) => {
  const a = 1 + ctx.rng.int(9), b = 1 + ctx.rng.int(9);
  const r = op === '+' ? a + b : op === '-' ? a - b : a * b;
  return { kind: 'choice', key: `${op}:${a}:${b}:${ctx.skill.id}`, question: `${a} ${op} ${b} = ?`, options: [String(r), String(r + 1)], answer: 0, terms: [] };
};
const all = Object.fromEntries(curriculum.skills.map((s) => [s.id, mode('+')]));
const registry = makeRegistry([
  { id: 'a', title: 'A', icon: 'x', modes: all },
  { id: 'b', title: 'B', icon: 'x', modes: Object.fromEntries(curriculum.skills.map((s) => [s.id, mode('-')])) },
  { id: 'c', title: 'C', icon: 'x', modes: Object.fromEntries(curriculum.skills.map((s) => [s.id, mode('*')])) },
], { boss: (ctx) => ({ kind: 'choice', key: 'boss', boss: true, question: '?', options: ['1', '2'], answer: 0, terms: [], words: [] }) });

test('allowed terms: own, prerequisites and base terms', () => {
  assert.deepEqual([...skills.allowedTerms('g1.n.sub')].sort(), ['изваждане', 'число', 'събиране'].sort());
});

test('unlocking: earlier grades assumed, programme order, blocked never open', () => {
  const p = newProgress();
  const open = unlockedSkills(skills, { grade: 2 }, p);
  assert.ok(open.has('g1.n.sub') && open.has('g2.n.mul') && !open.has('g2.n.div') && !open.has('g2.n.font'));
});

test('lessons from any subject: length, three game types, no game twice in a row, boss last', () => {
  const rng = makeRng(1);
  const progress = newProgress();
  let now = Date.parse('2026-09-15');
  for (let w = 0; w < 30; w++) {
    decay(progress, now);
    const s = composeSession({ skills, registry, progress, profile: { grade: 2 }, rng, now });
    const main = s.items.filter((i) => !i.boss);
    assert.ok(main.length >= 10 && main.length <= 12);
    assert.ok(new Set(main.map((i) => i.game)).size >= 3);
    for (let i = 1; i < main.length; i++) assert.notEqual(main[i].game, main[i - 1].game);
    assert.ok(s.items[s.items.length - 1].boss);
    recordSession(progress, main.map((i) => ({ skill: i.skill, game: i.game, key: i.key, correct: true })), now);
    now += 7 * DAY;
  }
  assert.ok(unlockedSkills(skills, { grade: 2 }, progress).has('g2.n.div'), 'practice opens the next skill');
});

test('topics list their skills in order', () => {
  assert.deepEqual(skills.topicById.get('g1.t1').skills, ['g1.n.count', 'g1.n.add', 'g1.n.sub']);
  assert.deepEqual(skills.topics.map((t) => t.id), ['g1.t1', 'g2.t1']);
});

test('unlocking: the next skill opens at level 2, not only at mastery; a parent can open any skill', () => {
  const p = newProgress();
  p.skills['g2.n.mul'] = { level: 2, games: [], days: [], byGame: {} };
  assert.ok(unlockedSkills(skills, { grade: 2 }, p).has('g2.n.div'));
  p.skills['g2.n.mul'].level = 1;
  assert.ok(!unlockedSkills(skills, { grade: 2 }, p).has('g2.n.div'));
  openSkills(p, ['g2.n.div', 'g2.n.font']);
  const open = unlockedSkills(skills, { grade: 2 }, p);
  assert.ok(open.has('g2.n.div') && !open.has('g2.n.font'), 'opened by a parent; blocked stays closed');
});

test('a topic lesson: only the topic, the length asked for, no final item; nothing if none of it is open', () => {
  const p = newProgress(), rng = makeRng(3), now = Date.parse('2026-09-15');
  assert.equal(composeSession({ skills, registry, progress: p, profile: { grade: 2 }, rng, now, kind: 'topic', n: 10, focus: ['g2.n.div'] }).items.length, 0);
  const s = composeSession({ skills, registry, progress: p, profile: { grade: 2 }, rng, now, kind: 'topic', n: 10, focus: skills.topicById.get('g1.t1').skills });
  assert.equal(s.items.length, 10);
  assert.ok(s.items.every((i) => ['g1.n.count', 'g1.n.add', 'g1.n.sub'].includes(i.skill) && !i.boss));
  assert.deepEqual(new Set(s.items.map((i) => i.skill)).size, 3, 'every skill of the topic comes');
});

test('noRepeatsInRow keeps all items', () => {
  const items = ['a', 'a', 'b', 'c', 'a', 'b'].map((game, i) => ({ game, i }));
  const out = noRepeatsInRow(items, makeRng(2));
  assert.equal(out.length, items.length);
  for (let i = 1; i < out.length; i++) assert.notEqual(out[i].game, out[i - 1].game);
});

test('mastery needs 3 game types and 3 days', () => {
  const p = newProgress();
  const t0 = Date.parse('2026-10-01');
  for (let d = 0; d < 6; d++) recordSession(p, [{ skill: 'x', game: 'sort', key: `k${d}`, correct: true }], t0 + d * DAY);
  assert.ok(p.skills.x.level < MASTERED, 'one game type is not enough');
  recordSession(p, [{ skill: 'x', game: 'gap', key: 'a', correct: true }, { skill: 'x', game: 'hunt', key: 'b', correct: true }], t0 + 7 * DAY);
  assert.ok(p.skills.x.level >= MASTERED);
});

test('levels fall back only after a long gap', () => {
  const p = newProgress();
  const t0 = Date.parse('2026-10-01');
  recordSession(p, [{ skill: 'x', game: 'sort', key: 'k', correct: true }], t0);
  assert.ok(!isDue(p.skills.x, t0 + 0.5 * DAY));
  assert.ok(isDue(p.skills.x, t0 + 1.5 * DAY));
  decay(p, t0 + 10 * DAY);
  assert.equal(p.skills.x.level, 1, 'a weekly gap is not forgetting');
  decay(p, t0 + 30 * DAY);
  assert.equal(p.skills.x.level, 0);
});

test('streak counts weeks and uses freeze days', () => {
  const p = newProgress();
  const mon = Date.parse('2026-11-02');
  p.streak.days = [0, 7, 21, 28].map((d) => new Date(mon + d * DAY).toISOString().slice(0, 10));
  assert.equal(streakWeeks(p, mon + 29 * DAY), 4);
});

test('export and import round trip', () => {
  const store = { profiles: [{ id: 'a', name: 'Ина', grade: 2, subjects: { bel: { progress: newProgress() } } }], current: 'a' };
  assert.deepEqual(importJson(exportJson(store)), store);
  assert.throws(() => importJson('{"x":1}'));
});

test('term matcher prefers longer terms', () => {
  const termsIn = makeTermMatcher({ 'буква': ['букв(а|и)'], 'главна буква': ['главн(а|и) букв(а|и)'] });
  assert.deepEqual([...termsIn('Главна буква')], ['главна буква']);
  assert.deepEqual([...termsIn('една буква')], ['буква']);
});
