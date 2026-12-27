// Tests for the item generators.   Run: node --test subjects/bel-high/tests/js/*.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeContent, gapAt, setGap } from '../../js/data.js';
import { makeSkills } from '../../../../shared/js/core/skills.js';
import { makeRng } from '../../../../shared/js/core/rng.js';
import { BASE_TERMS, termsIn } from '../../js/terms.js';
import { GAMES, gamesFor, generate } from '../../js/games/index.js';
import { composeSession } from '../../../../shared/js/core/session.js';
import { newProgress } from '../../../../shared/js/core/progress.js';
import { registry } from '../../js/games/index.js';

const root = new URL('../../', import.meta.url);
const curriculum = JSON.parse(readFileSync(new URL('data/curriculum.json', root), 'utf8'));
const c = makeContent(JSON.parse(readFileSync(new URL('data/content.json', root), 'utf8')));
const skills = makeSkills(curriculum, { baseTerms: BASE_TERMS });
const N = Number(process.env.BELH_N || 300);

// Skills whose content is not written yet (grade VIII topics 1–6, see PLAN.md). Remove a line when its games come.
export const NO_GAMES_YET = new Set(skills.list.filter((s) => s.grade === 8 && !s.id.startsWith('g8.punct') && !s.id.startsWith('g8.syn')).map((s) => s.id));

const textOf = (it) => [it.question, it.display, ...(it.options || []), it.explain, ...(it.bins || []), ...(it.cards || []).map((x) => x.text), ...(it.tokens || []),
  ...Object.values(it.fixes || {})].filter(Boolean).join(' ');

function checkItem(it, where) {
  assert.ok(it.key, `${where}: no key`);
  assert.ok(Array.isArray(it.terms) && it.terms.length, `${where}: no terms`);
  if (it.kind === 'choice') {
    assert.ok(it.options.length >= 2, `${where}: options`);
    assert.equal(new Set(it.options).size, it.options.length, `${where}: options repeat ${it.options}`);
    assert.ok(it.answer >= 0 && it.answer < it.options.length, `${where}: answer`);
  } else if (it.kind === 'commas') {
    const rebuilt = it.tokens.map((w, i) => (it.answer.includes(i) ? `${w},` : w)).join(' ');
    assert.equal(rebuilt, it.full, `${where}: commas do not rebuild the sentence`);
    assert.ok(!it.tokens.some((w) => w.endsWith(',')), `${where}: a comma left in the tokens`);
  } else if (it.kind === 'sort') {
    assert.ok(it.bins.length >= 2, `${where}: bins`);
    it.bins.forEach((b, i) => assert.ok(it.cards.some((x) => x.bin === i), `${where}: empty bin ${b}`));
    assert.equal(new Set(it.cards.map((x) => x.text)).size, it.cards.length, `${where}: cards repeat`);
  } else if (it.kind === 'tapword') {
    assert.ok(it.tokens.length >= 2, `${where}: tokens`);
    assert.ok(it.wrong.every((i) => i >= 0 && i < it.tokens.length), `${where}: bad index`);
    assert.ok(it.wrong.length >= 1 || it.allowNone, `${where}: nothing to tap`);
    if (it.layout === 'list') assert.equal(new Set(it.tokens).size, it.tokens.length, `${where}: lines repeat`);
  } else if (it.kind === 'order') {
    assert.equal(new Set(it.items).size, it.items.length, `${where}: items repeat`);
    assert.deepEqual(it.items.slice().sort(), it.answer.slice().sort(), `${where}: items and answer differ`);
  } else assert.fail(`${where}: unknown kind ${it.kind}`);
}

test('every skill with content has at least three games', () => {
  for (const s of skills.list) {
    if (NO_GAMES_YET.has(s.id)) continue;
    assert.ok(gamesFor(s.id).length >= 3, `${s.id}: ${gamesFor(s.id)}`);
  }
});

test('items are well formed and name only open terms', () => {
  const rng = makeRng(7);
  for (const s of skills.list) {
    const allowed = skills.allowedTerms(s.id);
    for (const g of gamesFor(s.id)) {
      let made = 0;
      for (let i = 0; i < N; i++) {
        const it = generate(g, s.id, { c, skills, rng, strict: true, allowRepeat: true });
        if (!it) continue;
        made++;
        const where = `${g}/${s.id}/${it.key}`;
        checkItem(it, where);
        for (const t of termsIn(textOf(it))) assert.ok(allowed.has(t), `${where}: names '${t}' before it is learnt`);
      }
      assert.ok(made >= N * 0.9, `${g}/${s.id}: only ${made} of ${N} items`);
    }
  }
});

test('the right option of a comma choice is the sentence as written', () => {
  const rng = makeRng(3);
  for (let i = 0; i < N; i++) {
    const it = generate('comma1', 'g8.punct.mixed', { c, skills, rng, strict: true, allowRepeat: true });
    const filled = it.display.replace(' _ ', it.options[it.answer] === ',' ? ', ' : ' ');
    assert.ok(c.complex.some((s) => s.text === filled), `not a sentence of the bank: ${filled}`);
  }
});

test('setGap flips exactly one comma', () => {
  for (const s of [...c.complex, ...c.simple]) {
    for (const g of s.gaps) {
      const was = gapAt(s.text, g.at).comma;
      const t = setGap(s.text, g.at, !was);
      assert.equal(gapAt(t, g.at).comma, !was, `${s.id} ${g.at}`);
      assert.equal(setGap(t, g.at, was), s.text, `${s.id} ${g.at}: not restored`);
    }
  }
});

test('a topic lesson of the syntax topic has ten items from several games', () => {
  const tp = skills.topicById.get('g8.t9');
  const progress = newProgress();
  progress.opened = tp.skills.slice();
  const ses = composeSession({ skills, registry, data: { c }, progress, profile: { grade: 8, reachedOrder: 0 }, rng: makeRng(5), now: Date.now(), kind: 'topic', n: 10, focus: tp.skills });
  assert.equal(ses.items.length, 10);
  assert.ok(new Set(ses.items.map((i) => i.game)).size >= 3);
});

test('a topic lesson of every grade-V and grade-VI topic has ten items from several games', () => {
  for (const tp of skills.topics.filter((t) => t.grade === 5 || t.grade === 6)) {
    const progress = newProgress();
    progress.opened = tp.skills.slice();
    const ses = composeSession({ skills, registry, data: { c }, progress, profile: { grade: tp.grade, reachedOrder: 0 }, rng: makeRng(9), now: Date.now(), kind: 'topic', n: 10, focus: tp.skills });
    assert.equal(ses.items.length, 10, tp.id);
    assert.ok(new Set(ses.items.map((i) => i.game)).size >= 3, `${tp.id}: games ${new Set(ses.items.map((i) => i.game))}`);
    assert.ok(ses.items.every((i) => tp.skills.includes(i.skill)), `${tp.id}: an item from another topic`);
  }
});

test('the game list is complete', () => {
  for (const g of Object.values(GAMES)) assert.ok(Object.keys(g.modes).every((id) => skills.byId.has(id)), g.id);
});
