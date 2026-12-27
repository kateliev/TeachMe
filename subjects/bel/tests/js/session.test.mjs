// Session composer, mastery and unlocking over simulated weeks.   Run: node --test subjects/bel/tests/js/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeLex } from '../../js/data.js';
import { makeSkills as makeSkillsShared, unlockedSkills } from '../../../../shared/js/core/skills.js';
import { BASE_TERMS } from '../../js/terms.js';
import { registry } from '../../js/games/index.js';
import { nvoLesson, nvoIds } from '../../js/games/nvo.js';
import { makeRng } from '../../../../shared/js/core/rng.js';
import { composeSession } from '../../../../shared/js/core/session.js';
import { newProgress, recordSession, decay, openSkills } from '../../../../shared/js/core/progress.js';

const root = new URL('../../', import.meta.url);
const curriculum = JSON.parse(readFileSync(new URL('data/curriculum.json', root), 'utf8'));
const lex = makeLex(JSON.parse(readFileSync(new URL('data/lexicon.json', root), 'utf8')));
const skills = makeSkillsShared(curriculum, { baseTerms: BASE_TERMS });
const DAY = 86400000;

function simulate(grade, weeks, pRight, seed) {
  const rng = makeRng(seed);
  const progress = newProgress();
  const profile = { grade, reachedOrder: 0 };
  let now = Date.parse('2026-09-15T16:00:00Z');
  const log = [];
  for (let w = 0; w < weeks; w++) {
    decay(progress, now);
    const s = composeSession({ skills, registry, data: { lex }, progress, profile, rng, now });
    const results = s.items.filter((i) => !i.boss).map((i) => ({ skill: i.skill, game: i.game, key: i.key, correct: rng.chance(pRight) }));
    recordSession(progress, results, now);
    log.push(s);
    now += 7 * DAY;
  }
  return { progress, log, profile };
}

test('100 simulated weeks: length, variety, no game twice in a row, boss last', () => {
  for (const grade of [1, 2, 3, 4]) {
    const { log } = simulate(grade, 100, 0.9, grade);
    for (const [w, s] of log.entries()) {
      const main = s.items.filter((i) => !i.boss);
      assert.ok(main.length >= 10 && main.length <= 12, `grade ${grade} week ${w}: ${main.length} items`);
      assert.ok(new Set(main.map((i) => i.game)).size >= 3, `grade ${grade} week ${w}: game types`);
      for (let i = 1; i < s.items.length; i++) {
        if (!s.items[i].boss) assert.notEqual(s.items[i].game, s.items[i - 1].game, `grade ${grade} week ${w}: same game twice`);
      }
      const words = main.flatMap((i) => i.words);
      assert.equal(new Set(words).size, words.length, `grade ${grade} week ${w}: a word repeats in the session`);
      if (s.items.some((i) => i.boss)) assert.ok(s.items[s.items.length - 1].boss);
    }
  }
});

test('mix of due reviews, current skills and surprises over a year', () => {
  const { log, progress, profile } = simulate(3, 52, 0.9, 11);
  let due = 0, cur = 0, all = 0;
  for (const s of log.slice(10)) {
    for (const it of s.items.filter((i) => !i.boss)) {
      all++;
      if (s.pools.due.includes(it.skill) || s.pools.assumedNew.includes(it.skill)) due++;
      else if (s.pools.current.includes(it.skill)) cur++;
    }
  }
  assert.ok(due / all > 0.3, `reviews ${(due / all).toFixed(2)}`);
  assert.ok(cur / all > 0.15, `current ${(cur / all).toFixed(2)}`);
  const open = unlockedSkills(skills, profile, progress);
  const g3 = [...open].filter((id) => id.startsWith('g3.'));
  assert.ok(g3.length >= 5, `after a year of weekly sessions only ${g3.length} grade-3 skills are open`);
});

test('a grade-3 profile starts with grade 1–2 assumed and the first grade-3 skill open', () => {
  const open = unlockedSkills(skills, { grade: 3 }, newProgress());
  assert.ok(open.has('g2.adj.agreement'));
  assert.ok(open.has('g3.spell.unstressed_vowels'));
  assert.ok(!open.has('g3.punct.excl_imper'));
  assert.ok(!open.has('g1.letter.print_hand'), 'blocked skills never open');
});

test('the subject module and the daily games load and work', async () => {
  const { subject } = await import('../../js/subject.js');
  assert.equal(subject.id, 'bel');
  assert.ok(subject.registry.gamesFor('g2.noun.gender').length >= 3);
  const { wordOfDay, groupsOfDay } = await import('../../js/daily.js');
  const open = new Set(skills.list.map((s) => s.id));
  const w = wordOfDay(lex, 3, '2026-12-10', open);
  assert.ok(w.word.length >= 4 && w.valid.has(w.word));
  assert.ok(groupsOfDay(lex, skills, open, '2026-12-10', 3));
});

test('every topic of the programme: a parent opens it and gets a lesson of 10 items from it alone', () => {
  assert.equal(skills.topics.length, 18);
  for (const tp of skills.topics) {
    const progress = newProgress(), rng = makeRng(tp.grade * 13 + tp.skills.length);
    openSkills(progress, tp.skills);
    const s = composeSession({ skills, registry, data: { lex }, progress, profile: { grade: tp.grade, reachedOrder: 0 }, rng, now: Date.parse('2026-12-10'), kind: 'topic', n: 10, focus: tp.skills });
    assert.equal(s.items.length, 10, tp.id);
    assert.ok(s.items.every((i) => tp.skills.includes(i.skill)), `${tp.id}: an item from another topic`);
  }
});

test('the НВО lesson: 12 items from the open НВО skills only, none before any is open', () => {
  const ids = nvoIds(skills), now = Date.parse('2027-03-10');
  const none = nvoLesson({ skills, data: { lex }, progress: newProgress(), profile: { grade: 4, reachedOrder: 0 }, rng: makeRng(1), now });
  assert.equal(none.items.length, 0, 'no НВО skill is open at the start of grade IV');
  for (const seed of [1, 2, 3, 4, 5]) {
    const s = nvoLesson({ skills, data: { lex }, progress: newProgress(), profile: { grade: 4, reachedOrder: 99 }, rng: makeRng(seed), now });
    assert.equal(s.items.length, 12, `seed ${seed}`);
    assert.ok(s.items.every((i) => ids.includes(i.skill) && i.game === 'nvo' && !i.boss), `seed ${seed}: an item that is not НВО`);
    assert.ok(new Set(s.items.map((i) => i.skill)).size >= 8, `seed ${seed}: too few skills`);
  }
  // half of the year: only the open НВО skills come
  const half = { grade: 4, reachedOrder: 18 }, open = unlockedSkills(skills, half, newProgress());
  const s = nvoLesson({ skills, data: { lex }, progress: newProgress(), profile: half, rng: makeRng(9), now });
  assert.ok(s.items.length > 0 && s.items.every((i) => open.has(i.skill)), 'an item of a locked skill');
});

test('the НВО extra: a home tile for grade IV only', async () => {
  const { subject } = await import('../../js/subject.js');
  const x = subject.extras.find((e) => e.id === 'nvo');
  assert.ok(x);
  assert.equal(x.available({ learner: { grade: 3 } }), false);
  assert.equal(x.available({ learner: { grade: 4 } }), true);
});
