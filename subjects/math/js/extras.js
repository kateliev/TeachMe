/*! TeachMe — Математика · extra games: Судоку, Неравенства, Пирамида на деня, Кой ще стигне · PolyForm Noncommercial 1.0.0 */
// Logic games on the home screen. They are not in the programme, so they do not count for the skills. Each cell
// puzzle has one "of the day" (the same all day, kept when the child comes back) and "another one" (a new one).
import { makeRng, daySeed } from '../../../shared/js/core/rng.js';
import { cellsBoard } from '../../../shared/js/ui/cells.js';
import { makeSudoku, makeInequalities, makePyramid, makeTriangle, raceRules, raceMove, raceKeys } from './puzzles.js';

const gradeOf = (A) => Math.min(Math.max(A.learner.grade, 1), 3);
const MAX = { 1: 20, 2: 100, 3: 1000 };

/**
 * The screen of a cell puzzle. def: {id, make(rng, A, option) → board, options?: [{value, label}], option(A)}.
 * Texts: `<id>.title`, `<id>.rule1`…`<id>.rule3`, `<id>.solved`.
 */
function cellPuzzle(def) {
  return {
    id: def.id, icon: def.icon, title: `home.${def.id}`, text: `home.${def.id}.text`,
    done: (A) => !!A.daily[def.id]?.solved,
    view(A) {
      const { t, h, clear } = A;
      const day = (A.daily[def.id] ||= {});
      let option = day.option ?? def.option?.(A), fresh = false;
      const host = h('div', { class: 'stack' }), msg = h('p', { class: 'center md-body-large', role: 'status' });
      const rules = h('details', { class: 'wordle-help md-card outlined', open: !day.values },
        h('summary', { class: 'md-title-small' }, A.icon('help'), ' ', t('word.how')),
        [1, 2, 3].map((i) => t(`${def.id}.rule${i}`)).filter((r) => !r.startsWith(def.id)).map((r) => h('p', {}, r)));
      const sizes = def.options ? h('div', { class: 'md-segmented', role: 'radiogroup' }, def.options.map((o) =>
        h('button', { type: 'button', 'aria-pressed': String(o.value === option), onclick: () => { option = o.value; fresh = false; draw(); } }, t(o.label)))) : null;
      const draw = () => {
        sizes?.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(def.options[i].value === option)));
        const seed = fresh ? (A.now ^ Math.floor(Math.random() * 1e9)) >>> 0 : daySeed(A.today, `${def.id}${gradeOf(A)}${option}`);
        const board = def.make(makeRng(seed), A, option);
        const keep = !fresh && day.option === option ? day.values : null;
        clear(host);
        msg.textContent = !fresh && day.solved && day.option === option ? t(`${def.id}.solved`) : '';
        const B = cellsBoard(host, board, {
          t, fixable: true, values: keep,
          onChange: (v) => { if (!fresh) { day.option = option; day.values = v; A.save(); } },
          onCheck: (ok, wrong) => {
            msg.textContent = ok ? t(`${def.id}.solved`) : t('puzzle.wrong', { n: wrong.length });
            if (ok && !fresh) { day.option = option; day.solved = true; A.save(); }
          },
        });
        host.append(h('div', { class: 'row puzzle-actions' },
          h('button', { class: 'md-btn outlined', type: 'button', onclick: () => B.hint() }, A.icon('lightbulb'), t('puzzle.hint')),
          h('span', { class: 'spacer' }),
          h('button', { class: 'md-btn text', type: 'button', onclick: () => { fresh = true; draw(); } }, A.icon('refresh'), t('puzzle.another'))));
      };
      A.shell('home', A.topBar(t(`${def.id}.title`), { back: () => A.go('home') }),
        h('main', { class: 'screen stack' }, rules, sizes ? h('div', { class: 'row', style: { justifyContent: 'center' } }, sizes) : null, host, msg));
      draw();
    },
  };
}

export const sudoku = cellPuzzle({
  id: 'sudoku', icon: 'grid_on',
  options: [{ value: 4, label: '4 × 4' }, { value: 6, label: '6 × 6' }],
  option: (A) => (gradeOf(A) === 1 ? 4 : 6),
  make: (rng, A, n) => makeSudoku(rng, n).board,
});

export const inequalities = cellPuzzle({
  id: 'ineq', icon: 'unfold_less',
  make: (rng, A) => makeInequalities(rng, 4, gradeOf(A) === 1 ? { signs: 6, minGivens: 4 } : { signs: 6, minGivens: 2 }).board,
});

/** The pyramid and the triangle of the day: bigger than in the lessons, more empty places, the corners to reason out. */
export const pyramidOfDay = cellPuzzle({
  id: 'pyr', icon: 'change_history',
  options: [{ value: 'pyramid', label: 'pyr.pyramid' }, { value: 'triangle', label: 'pyr.triangle' }],
  option: () => 'pyramid',
  make: (rng, A, kind) => {
    const g = gradeOf(A), p = { max: MAX[g] };
    if (kind === 'triangle') return makeTriangle(rng, p, g === 1 ? { blanks: 3 } : { corners: true }).board;
    return makePyramid(rng, p, { rows: g === 1 ? 3 : 4, blanks: g === 1 ? 3 : 6 }).board;
  },
});

// --- Кой ще стигне: a race to the target against the computer (the game of Nim) ----------------------------------
export const race = {
  id: 'race', icon: 'flag', title: 'home.race', text: 'home.race.text',
  done: (A) => !!A.daily.race,
  view(A) {
    const { t, h, clear } = A, R = raceRules(gradeOf(A));
    const rec = (A.state.race ||= { wins: 0, games: 0 });
    const rng = makeRng((A.now ^ 0x5bd1e995) >>> 0);
    let total = 0, turn = null, over = true;
    const big = h('div', { class: 'race-total', 'aria-live': 'polite' });
    const track = h('div', { class: 'race-track', 'aria-hidden': 'true' },
      [...Array(R.target + 1).keys()].map((k) => h('span', { class: k === R.target ? 'goal' : '' }, k % 5 === 0 ? String(k) : '')));
    const log = h('ol', { class: 'race-log' });
    const msg = h('p', { class: 'center md-body-large', role: 'status' });
    const moves = h('div', { class: 'row race-moves' });
    const start = h('div', { class: 'row race-start' },
      h('button', { class: 'md-btn filled', onclick: () => begin('child') }, t('race.me')),
      h('button', { class: 'md-btn outlined', onclick: () => begin('computer') }, t('race.computer')));
    const hintBtn = h('button', { class: 'md-btn text', hidden: true, onclick: () => { msg.textContent = t('race.hint', { k: raceKeys(R)[1], target: R.target, step: R.step + 1 }); } },
      A.icon('lightbulb'), t('puzzle.hint'));
    const draw = () => {
      big.textContent = String(total);
      [...track.children].forEach((s, k) => { s.classList.toggle('on', k === total); s.classList.toggle('past', k < total); });
      clear(moves);
      if (!over && turn === 'child') for (let m = 1; m <= Math.min(R.step, R.target - total); m++) moves.append(h('button', { class: 'md-btn tonal large', onclick: () => play('child', m) }, `+${m}`));
      start.hidden = !over;
    };
    function begin(who) { total = 0; over = false; clear(log); msg.textContent = ''; turn = who; draw(); if (who === 'computer') setTimeout(() => play('computer', raceMove(rng, total, R, skill())), 700); }
    const skill = () => Math.min(0.9, 0.35 + 0.15 * rec.wins);
    function play(who, m) {
      if (over || turn !== who) return;
      total += m;
      log.append(h('li', {}, t(who === 'child' ? 'race.youSaid' : 'race.itSaid', { m, total })));
      if (total === R.target) {
        over = true;
        rec.games++;
        if (who === 'child') rec.wins++;
        A.daily.race = true;
        A.save();
        msg.textContent = who === 'child' ? t('race.won') : t('race.lost');
        hintBtn.hidden = who === 'child';
        draw();
        return;
      }
      turn = who === 'child' ? 'computer' : 'child';
      draw();
      if (turn === 'computer') setTimeout(() => play('computer', raceMove(rng, total, R, skill())), 700);
    }
    A.shell('home', A.topBar(t('race.title', { target: R.target }), { back: () => A.go('home') }),
      h('main', { class: 'screen stack' },
        h('details', { class: 'wordle-help md-card outlined', open: !rec.games },
          h('summary', { class: 'md-title-small' }, A.icon('help'), ' ', t('word.how')),
          h('p', {}, t('race.rule1', { target: R.target, step: R.step })), h('p', {}, t('race.rule2', { target: R.target }))),
        h('section', { class: 'hero center' }, big, track), moves, start, msg, h('div', { class: 'row', style: { justifyContent: 'center' } }, hintBtn), log));
    draw();
  },
};
