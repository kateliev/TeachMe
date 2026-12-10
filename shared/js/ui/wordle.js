/*! TeachMe — shared · Wordle-style word puzzle widget · PolyForm Noncommercial 1.0.0 */
import { h, icon, clear, snackbar } from './dom.js';

/** Score one guess: 'hit' (right place), 'near' (elsewhere), 'miss'. Handles repeated letters. */
export function scoreGuess(guess, word) {
  const res = Array(word.length).fill('miss');
  const left = {};
  [...word].forEach((c, i) => { if (guess[i] === c) res[i] = 'hit'; else left[c] = (left[c] || 0) + 1; });
  [...guess].forEach((c, i) => { if (res[i] !== 'hit' && left[c]) { res[i] = 'near'; left[c]--; } });
  return res;
}

/**
 * Draw the puzzle into `root`.
 * opts: {word, valid: Set of allowed guesses, rows: keyboard rows (strings), guesses: saved guesses (mutated),
 *        tries = 6, lang, t, onChange(guesses), onEnd(won)}
 * Returns a cleanup function (removes the keyboard listener).
 */
export function wordle(root, { word, valid, rows, guesses, tries = 6, lang, t, onChange, onEnd }) {
  const n = word.length;
  let typing = '';
  const grid = h('div', { class: 'wordle', lang });
  const kb = h('div', { class: 'keyboard', lang });
  const keyState = {};
  const over = () => guesses.includes(word) || guesses.length >= tries;
  const draw = () => {
    clear(grid);
    for (let r = 0; r < tries; r++) {
      const g = guesses[r] || (r === guesses.length ? typing : '');
      const sc = guesses[r] ? scoreGuess(guesses[r], word) : [];
      grid.append(h('div', { class: 'wrow' }, [...Array(n)].map((_, i) => h('span', { class: `tile-l${g[i] ? ' full' : ''} ${sc[i] || ''}` }, g[i] || ''))));
    }
    const rank = { hit: 3, near: 2, miss: 1 };
    for (const g of guesses) scoreGuess(g, word).forEach((s, i) => { if (!keyState[g[i]] || rank[s] > rank[keyState[g[i]]]) keyState[g[i]] = s; });
    kb.querySelectorAll('button[data-k]').forEach((b) => { b.className = keyState[b.dataset.k] || ''; });
  };
  const press = (k) => {
    if (over()) return;
    if (k === 'enter') {
      if (typing.length !== n) return;
      if (!valid.has(typing)) { snackbar(t('word.notword')); return; }
      guesses.push(typing); typing = ''; onChange?.(guesses); draw();
      if (over()) onEnd?.(guesses.includes(word));
      return;
    }
    if (k === 'del') typing = typing.slice(0, -1);
    else if (typing.length < n) typing += k;
    draw();
  };
  rows.forEach((r, i) => kb.append(h('div', { class: 'krow' },
    i === rows.length - 1 ? h('button', { class: 'wide', onclick: () => press('enter'), 'aria-label': t('word.enter') }, icon('keyboard_return')) : null,
    [...r].map((c) => h('button', { 'data-k': c, onclick: () => press(c) }, c)),
    i === rows.length - 1 ? h('button', { class: 'wide', onclick: () => press('del'), 'aria-label': t('word.del') }, icon('backspace')) : null)));
  const letters = new Set(rows.join(''));
  const onKey = (e) => {
    if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }
    if (e.key === 'Enter') press('enter');
    else if (e.key === 'Backspace') press('del');
    else if (letters.has(e.key.toLowerCase())) press(e.key.toLowerCase());
  };
  document.addEventListener('keydown', onKey);
  root.append(grid, kb);
  draw();
  if (over()) onEnd?.(guesses.includes(word));
  return () => document.removeEventListener('keydown', onKey);
}
