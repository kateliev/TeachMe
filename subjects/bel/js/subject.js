/*! TeachMe — Български език · the subject module for the shared app shell · PolyForm Noncommercial 1.0.0 */
// See shared/js/app/shell.js for what a subject module provides.
import { makeSkills } from '../../../shared/js/core/skills.js';
import { wordle, helpTexts } from '../../../shared/js/ui/wordle.js';
import { makeLex } from './data.js';
import { registry } from './games/index.js';
import { BASE_TERMS } from './terms.js';
import { wordOfDay, groupsOfDay } from './daily.js';
import { nvoRegistry, nvoLesson } from './games/nvo.js';
import { makeRng } from '../../../shared/js/core/rng.js';
import { dayKey } from '../../../shared/js/core/progress.js';

const BASE = new URL('../', import.meta.url);   // subjects/bel/
const json = (path) => fetch(new URL(path, BASE)).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); });
const KEYBOARD_BG = ['абвгдежзий', 'клмнопрсту', 'фхцчшщъьюя'];

/** Думичка: a word of the day, then one question about it. */
const word = {
  id: 'word', icon: 'grid_view', title: 'home.word', text: 'home.word.text',
  done: (A) => !!A.daily.word,
  view(A) {
    const { t, h } = A;
    const W = wordOfDay(A.data.lex, A.learner.grade, A.today, A.open);
    const box = h('div');
    const msg = h('p', { class: 'center md-body-large', role: 'status' });
    const extra = h('div', { class: 'item' });
    A.shell('home', A.topBar(t('word.title'), { back: () => A.go('home') }),
      h('main', { class: 'screen' }, h('p', { class: 'center muted' }, t('word.hint', { n: W.word.length })), box, msg, extra));
    wordle(box, {
      word: W.word, valid: W.valid, rows: KEYBOARD_BG, guesses: (A.daily.guesses ||= []), lang: 'bg', t,
      onChange: () => A.save(),
      help: helpTexts(t, 'word'),
      onEnd: (won) => {
        A.daily.word = won ? 'won' : 'lost';
        A.save();
        msg.textContent = (won ? t('word.won') : t('word.lost', { w: W.word })) + (W.emoji ? ` ${W.emoji}` : '');
        if (W.question) A.renderItem({ ...W.question, kind: 'choice', gameTitle: t('word.title'), icon: 'grid_view' }, extra, () => {}, t);
      },
    });
  },
};

/** Групи: a connections-style puzzle from the open skills. */
const groups = {
  id: 'groups', icon: 'workspaces', title: 'home.groups', text: 'home.groups.text',
  available: (A) => !!groupsOfDay(A.data.lex, A.skills, A.open, A.today, A.learner.grade),
  done: (A) => !!A.daily.groups,
  view(A) {
    const it = groupsOfDay(A.data.lex, A.skills, A.open, A.today, A.learner.grade);
    if (!it) return A.go('home');
    it.gameTitle = A.t('groups.title');
    A.play([it], 'groups');
  },
};

/** Като на НВО: a lesson from the skills the НВО of grade IV tests, in the exam's formats (games/nvo.js). Scored. */
let NVO = null;
const nvo = {
  id: 'nvo', icon: 'assignment', title: 'home.nvo', text: 'home.nvo.text',
  available: (A) => A.learner.grade >= 4,
  done: (A) => A.state.progress.sessions.some((s) => s.kind === 'nvo' && dayKey(s.at) === A.today),
  view(A) {
    const { t, h } = A;
    NVO ||= nvoRegistry(A.skills);
    const s = nvoLesson({ skills: A.skills, data: A.data, progress: A.state.progress, profile: A.learner,
      rng: makeRng(Date.now() & 0xffffffff), now: Date.now(), registry: NVO });
    if (!s.items.length) {
      return A.shell('home', A.topBar(t('nvo.title'), { back: () => A.go('home') }),
        h('main', { class: 'screen' }, h('p', { class: 'md-body-large' }, t('nvo.none')),
          h('button', { class: 'md-btn filled', onclick: () => A.go('topics') }, t('home.topic.choose'))));
    }
    A.play(s.items, 'nvo', { scored: true, registry: NVO, again: () => nvo.view(A) });
  },
};

export const subject = {
  id: 'bel',
  lang: 'bg',
  async load() {
    const [curriculum, lexicon, strings] = await Promise.all([json('data/curriculum.json'), json('data/lexicon.json'), json('i18n/bg/ui.json')]);
    const lex = makeLex(lexicon);
    return { curriculum, data: { lex }, draft: lex.draft, strings };
  },
  makeSkills: (curriculum) => makeSkills(curriculum, { baseTerms: BASE_TERMS }),
  registry,
  extras: [word, groups, nvo],
};
