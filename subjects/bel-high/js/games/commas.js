/*! TeachMe — Български език (V–XII клас) · comma games: all commas, one gap, find the error, count · PolyForm Noncommercial 1.0.0 */
// Every sentence lists its comma decisions (`gaps`, each with a rule of content/punctuation.yaml); tools/build.py
// checks that the text agrees with them. The games take the sentence as written for right and flip a gap for wrong.
import { choice, pickFree } from './util.js';
import { gapAt, setGap } from '../data.js';

const SIMPLE = ['addr', 'interj', 'homog', 'homog_i', 'homog_adv', 'homog_rep', 'repeat', 'isolated', 'parenth', 'intro_word'];
const COMPOUND = ['comp_asyndetic', 'comp_adversative', 'comp_repeated', 'comp_ta', 'comp_i'];
const REL = ['rel'];
const OBJ = ['obj_che', 'obj_other', 'obj_before', 'obj_many', 'obj_particle'];
const SUBJ = ['subj_before', 'subj_after', 'subj_che'];
const ADV = ['adv', 'adv_particle', 'conj_whole'];

/** Per skill: the sentences it draws from and the rules whose gaps it asks about. */
export const PUNCT = {
  // grade VI
  'g6.word.spelling': { pool: (c) => c.interjections, rules: ['interj'] },
  'g6.syn.homogeneous': { pool: (c) => c.homogeneous, rules: ['homog', 'homog_i', 'homog_adv', 'homog_rep'] },
  'g6.syn.compound': { pool: (c) => c.compound, rules: COMPOUND },
  // grade VIII
  'g8.punct.simple': { pool: (c) => c.simple, rules: SIMPLE },
  'g8.syn.compound': { pool: (c) => c.compound, rules: COMPOUND },
  'g8.punct.relative': { pool: (c) => c.subordinate.filter((s) => c.hasRule(s, REL)), rules: REL },
  'g8.punct.object': { pool: (c) => c.subordinate.filter((s) => c.hasRule(s, OBJ)), rules: OBJ },
  'g8.punct.adverbial': { pool: (c) => c.subordinate.filter((s) => c.hasRule(s, ADV)), rules: ADV },
  'g8.punct.subject': { pool: (c) => c.subordinate.filter((s) => c.hasRule(s, SUBJ)), rules: SUBJ },
  'g8.punct.mixed': { pool: (c) => c.mixed, rules: null },
};

const gapsOf = (s, rules) => s.gaps.filter((g) => !rules || rules.includes(g.rule));
const ruleText = (c, id) => c.rules.get(id)?.text || '';
const commaCount = (text) => (text.match(/,/g) || []).length;

/** The rules a sentence uses, each once, as one explanation. */
function rulesOf(c, s) {
  const ids = [...new Set(s.gaps.filter((g) => c.rules.get(g.rule)).map((g) => g.rule))];
  return ids.map((id) => ruleText(c, id)).join(' ');
}

/** A wrong version of a sentence: one gap of the skill's rules flipped. */
function spoil(ctx, s, rules) {
  const gs = gapsOf(s, rules);
  if (!gs.length) return null;
  const g = ctx.rng.pick(gs);
  const comma = gapAt(s.text, g.at).comma;
  return { text: setGap(s.text, g.at, !comma), gap: g, had: comma };
}

function modes(make) {
  return Object.fromEntries(Object.entries(PUNCT).map(([id, p]) => [id, (ctx) => make(ctx, p, id)]));
}

/** Запетаите: the sentence without commas; tap every gap that needs one. */
export const commas = {
  id: 'commas',
  title: 'Запетаите',
  icon: 'edit_note',
  modes: modes((ctx, p) => {
    const s = pickFree(ctx, p.pool(ctx.c));
    if (!s) return null;
    const orig = s.text.split(' ');
    return {
      kind: 'commas',
      question: 'Постави запетаите, където са нужни.',
      tokens: orig.map((w) => w.replace(/,$/, '')),
      answer: orig.map((w, i) => (w.endsWith(',') ? i : -1)).filter((i) => i >= 0),
      full: s.text,
      key: `commas:${s.id}`, words: [s.id], terms: ctx.skill.terms,
      explain: rulesOf(ctx.c, s),
    };
  }),
};

/** Запетая или не: one gap is marked; comma or nothing. */
export const comma1 = {
  id: 'comma1',
  title: 'Запетая или не',
  icon: 'help_center',
  modes: modes((ctx, p) => {
    const s = pickFree(ctx, p.pool(ctx.c));
    if (!s) return null;
    const gs = gapsOf(s, p.rules);
    if (!gs.length) return null;
    const g = ctx.rng.pick(gs);
    const { i, comma } = gapAt(s.text, g.at);
    const display = `${s.text.slice(0, i).replace(/,? $/, '')} _ ${s.text.slice(i)}`;
    return {
      kind: 'choice', question: 'Пише ли се запетая на отбелязаното място?', display,
      options: [',', '(нищо)'], answer: comma ? 0 : 1, optionStyle: 'mark',
      key: `comma1:${s.id}:${g.at}`, words: [s.id], terms: ctx.skill.terms,
      explain: `${s.text} ${ruleText(ctx.c, g.rule)}`,
    };
  }),
};

/** Къде е грешката: four sentences, one with a comma mistake (or one without, the other way round). */
export const hunt = {
  id: 'phunt',
  title: 'Къде е грешката',
  icon: 'search',
  modes: modes((ctx, p) => {
    const pool = p.pool(ctx.c).filter((s) => !ctx.used?.has(s.id));
    if (pool.length < 4) return null;
    const picked = ctx.rng.sample(pool, 4);
    const findWrong = ctx.rng.chance(0.6);
    const spoilt = picked.map((s, k) => ((k === 0) === findWrong ? spoil(ctx, s, p.rules) : null));
    if (spoilt.some((x, k) => (k === 0) === findWrong && !x)) return null;
    const texts = picked.map((s, k) => spoilt[k]?.text || s.text);
    const right = texts[0];
    const bad = picked.map((s, k) => [s, spoilt[k]]).filter(([, x]) => x);
    const explain = bad.map(([s, x]) => `${s.text} ${ruleText(ctx.c, x.gap.rule)}`).join(' ');
    return choice(ctx.rng, right, texts.slice(1), {
      question: findWrong ? 'В кое изречение има пунктуационна грешка?' : 'В кое изречение НЯМА пунктуационна грешка?',
      optionStyle: 'sentence',
      key: `phunt:${picked.map((s) => s.id).join(',')}`, words: picked.map((s) => s.id), terms: ctx.skill.terms,
      explain: findWrong ? `Вярно е: ${explain}` : `Грешките: ${explain}`,
    });
  }),
};

/** Колко запетаи: the sentence without commas; how many does it need? */
export const count = {
  id: 'pcount',
  title: 'Колко запетаи',
  icon: 'pin',
  modes: modes((ctx, p) => {
    const s = pickFree(ctx, p.pool(ctx.c));
    if (!s) return null;
    const n = commaCount(s.text);
    const near = [n - 1, n + 1, n + 2, n - 2].filter((x) => x >= 0).slice(0, 3);
    return choice(ctx.rng, String(n), near.map(String), {
      question: 'Колко запетаи трябва да има в това изречение?', display: s.text.replace(/,/g, ''),
      key: `pcount:${s.id}`, words: [s.id], terms: ctx.skill.terms,
      explain: `${s.text} ${rulesOf(ctx.c, s)}`,
    });
  }),
};

/** На кои места: the gaps are numbered (as in the textbook tests); which numbers need a comma? */
export const positions = {
  id: 'ppos',
  title: 'На кои места',
  icon: 'format_list_numbered',
  // only where the bank has enough sentences with two or more gaps (подложно and съчинено have few)
  modes: Object.fromEntries(Object.entries(modes((ctx, p) => {
    const s = pickFree(ctx, p.pool(ctx.c).filter((x) => x.gaps.length >= 2));
    if (!s) return null;
    const gs = s.gaps.map((g) => ({ g, ...gapAt(s.text, g.at) })).sort((a, b) => a.i - b.i);
    let text = '', last = 0;
    gs.forEach((x, k) => {
      text += `${s.text.slice(last, x.i).replace(/,? $/, '')} (${k + 1}) `;
      last = x.i;
    });
    text += s.text.slice(last);
    const label = (set) => (set.length ? set.join(', ') : 'никъде');
    const right = gs.map((x, k) => (x.comma ? k + 1 : 0)).filter(Boolean);
    const wrongs = ctx.rng.shuffle(gs.map((x, k) => {
      const set = new Set(right);
      set.has(k + 1) ? set.delete(k + 1) : set.add(k + 1);
      return label([...set].sort((a, b) => a - b));
    })).slice(0, 3);
    return choice(ctx.rng, label(right), wrongs, {
      question: 'На кои от отбелязаните места трябва да има запетая?', display: text,
      key: `ppos:${s.id}`, words: [s.id], terms: ctx.skill.terms,
      explain: `${s.text} ${rulesOf(ctx.c, s)}`,
    });
  })).filter(([id]) => ['g6.syn.homogeneous', 'g8.punct.simple', 'g8.punct.relative', 'g8.punct.adverbial', 'g8.punct.mixed'].includes(id))),
};
