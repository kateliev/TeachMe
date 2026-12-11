/*! TeachMe — shared · boards of number cells (pyramids, magic squares, sudoku …) · PolyForm Noncommercial 1.0.0 */
// A board is {w, h, cells, lines?, marks?, digits?}, in board units:
//   cells  [{x, y, w, h, answer, given, round?}]: the given cells show their number, the others are filled in
//   lines  SVG markup drawn under the cells (viewBox 0 0 w h), made by the subject's code from numbers only
//   marks  [{x, y, text}]: short signs centred at (x, y), such as < and >
//   digits the keys of the pad (default 0–9); a board of one-digit cells replaces the digit instead of adding to it
// The child taps a cell (or moves with the arrow keys) and types on the pad or the keyboard.
import { h, icon } from './dom.js';

/**
 * Draw a board into `root`. opts: {t, fixable, values, onChange(values), onCheck(allRight, wrong, retrying)}.
 * Without `fixable` the first check ends the board and shows the right numbers; with `fixable: true` (unlimited) or a
 * number of retries (e.g. `fixable: 1`), the right cells lock and the wrong ones can be changed and checked again.
 * Optional cells (`c.optional`, e.g. carry boxes) may stay empty; if filled, they are checked against `c.answer`.
 * Returns {check, hint, values}.
 */
export function cellsBoard(root, board, { t, fixable = false, values = null, onChange, onCheck, checkLabel } = {}) {
  const W = board.w, H = board.h;
  const maxLen = Math.max(...board.cells.map((c) => String(c.answer).length), 1);
  const single = maxLen === 1;
  let triesLeft = fixable === true ? Infinity : Number(fixable) || 0;
  // pixels per board unit: big enough for the longest number in the narrowest cell
  const unitPx = Math.max(single ? 60 : 54, (26 * maxLen) / Math.min(...board.cells.map((c) => c.w)));
  const val = board.cells.map((c, i) => (c.given ? String(c.answer) : values?.[i] ?? ''));
  const locked = board.cells.map((c) => !!c.given);
  const els = [];
  const startIdx = board.start ?? board.cells.findIndex((c) => !c.given && !c.optional);
  let sel = startIdx >= 0 ? startIdx : board.cells.findIndex((c) => !c.given), over = false;

  const wrap = h('div', { class: 'cells', lang: 'bg', style: { aspectRatio: `${W} / ${H}`, maxWidth: `min(100%, ${Math.round(W * unitPx)}px)` } });
  if (board.lines) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'cells-lines');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = board.lines;
    wrap.append(svg);
  }
  const pct = (a, b) => `${(a / b) * 100}%`;
  const fontOf = (c) => Math.min(0.5 * c.h, (0.92 * c.w) / (0.6 * Math.max(maxLen, 1)));
  board.cells.forEach((c, i) => {
    const style = { left: pct(c.x, W), top: pct(c.y, H), width: pct(c.w, W), height: pct(c.h, H), fontSize: `calc(${fontOf(c).toFixed(3)} * 100cqw / ${W})` };
    const cls = `cell${c.round ? ' round' : ''}${c.flat ? ' flat' : ''}${c.small ? ' small' : ''}`;
    const el = c.given ? h('div', { class: `${cls} given`, style }, String(c.answer))
      : h('button', { class: `${cls} md-state`, style, type: 'button', 'aria-label': c.label || (t ? t('cells.cell', { n: i + 1 }) : null), onclick: () => select(i) });
    els.push(el);
    wrap.append(el);
  });
  for (const m of board.marks || []) wrap.append(h('span', { class: 'cells-mark', style: { left: pct(m.x, W), top: pct(m.y, H), fontSize: `calc(0.45 * 100cqw / ${W})` } }, m.text));

  const digits = (board.digits || [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]).map(String);
  const key = (k, label, inner) => h('button', { class: 'numkey md-state', type: 'button', 'aria-label': label || k, onclick: () => press(k) }, inner || k);
  const del = key('del', t ? t('num.del') : '⌫', icon('backspace'));
  const pad = board.digits ? h('div', { class: 'digit-row', role: 'group' }, digits.map((d) => key(d)), del)
    : h('div', { class: 'numpad', role: 'group' }, ...digits.slice(0, 9).map((d) => key(d)), del, key('0'), h('span'));
  const check = h('button', { class: 'md-btn filled large', type: 'button', onclick: () => doCheck() }, checkLabel || (t ? t('check') : 'OK'));
  root.append(h('div', { class: 'cells-wrap' }, wrap), pad, h('div', { class: 'check-row' }, check));

  function nextOpen(from) {
    let cur = board.nextOf?.[from];
    const seen = new Set();
    while (cur != null && !seen.has(cur)) {
      if (!locked[cur]) return cur;
      seen.add(cur);
      cur = board.nextOf?.[cur];
    }
    return null;
  }
  function select(i) { if (over || locked[i]) return; sel = i; draw(); }
  function press(k) {
    if (over || sel < 0 || locked[sel]) return;
    if (k === 'del') {
      if (val[sel] === '' && board.prevOf?.[sel] != null && !locked[board.prevOf[sel]]) {
        sel = board.prevOf[sel];
        val[sel] = '';
      } else val[sel] = val[sel].slice(0, -1);
    } else if (single) {
      val[sel] = k;
      els[sel].classList.remove('wrong');
      const nx = nextOpen(sel);
      if (nx != null) sel = nx;
    } else if (val[sel].length < maxLen) val[sel] = val[sel] === '0' ? k : val[sel] + k;
    els[sel].classList.remove('wrong');
    onChange?.(val.slice());
    draw();
  }
  function move(dx, dy) {
    const c0 = board.cells[sel] || board.cells[0];
    const cx = c0.x + c0.w / 2, cy = c0.y + c0.h / 2;
    let best = -1, bd = Infinity;
    board.cells.forEach((c, i) => {
      if (locked[i] || i === sel) return;
      const ex = c.x + c.w / 2 - cx, ey = c.y + c.h / 2 - cy;
      const along = ex * dx + ey * dy, across = Math.abs(ex * dy - ey * dx);
      if (along <= 0.01) return;
      const d = along + 2 * across;
      if (d < bd) { bd = d; best = i; }
    });
    if (best >= 0) select(best);
  }
  function draw() {
    els.forEach((el, i) => {
      if (!locked[i] || !board.cells[i].given) el.textContent = val[i];
      el.classList.toggle('selected', i === sel && !over && !locked[i]);
    });
    check.disabled = over || val.some((v, i) => !locked[i] && !board.cells[i].optional && v === '');
  }
  function doCheck() {
    if (check.disabled) return;
    const wrong = [];
    const retry = triesLeft > 0;
    board.cells.forEach((c, i) => {
      if (c.given) return;
      if (c.optional && (val[i] === '' || (String(c.answer) === '' && val[i] === '0'))) return;
      const ok = val[i] === String(c.answer);
      if (!ok) wrong.push(i);
    });
    const willRetry = wrong.length > 0 && retry;
    if (willRetry) triesLeft--;
    board.cells.forEach((c, i) => {
      if (c.given) return;
      if (c.optional && (val[i] === '' || (String(c.answer) === '' && val[i] === '0'))) {
        if (!willRetry) locked[i] = true;
        return;
      }
      const ok = val[i] === String(c.answer);
      if (!willRetry || ok) { els[i].classList.add(ok ? 'right' : 'wrong'); locked[i] = locked[i] || ok || !willRetry; }
      else els[i].classList.add('wrong');
    });
    if (!willRetry || !wrong.length) {
      over = true;
      document.removeEventListener('keydown', onKey);
      if (!willRetry) wrong.forEach((i) => {
        const c = board.cells[i];
        if (String(c.answer) !== '' && !(c.optional && Number(c.answer) === 0)) els[i].append(h('span', { class: 'cell-fix' }, String(c.answer)));
      });
    } else sel = wrong[0];
    draw();
    onCheck?.(!wrong.length, wrong, willRetry);
  }
  /** Fill one empty or wrong cell with its number (a hint). */
  function hint() {
    if (over) return;
    const open = board.cells.map((c, i) => i).filter((i) => !locked[i] && val[i] !== String(board.cells[i].answer));
    const i = open.includes(sel) ? sel : open[0];
    if (i == null) return;
    val[i] = String(board.cells[i].answer);
    locked[i] = true;
    els[i].classList.remove('wrong');
    els[i].classList.add('hinted');
    sel = board.cells.findIndex((c, k) => !locked[k]);
    onChange?.(val.slice());
    draw();
    if (sel < 0) doCheck();
  }
  const onKey = (e) => {
    if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }
    if (e.target.closest?.('input, textarea, select')) return;
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (digits.includes(e.key)) press(e.key);
    else if (e.key === 'Backspace' || e.key === 'Delete') press('del');
    else if (e.key === 'Enter') { e.preventDefault(); doCheck(); }
    else if (arrows[e.key]) { e.preventDefault(); move(...arrows[e.key]); }
  };
  document.addEventListener('keydown', onKey);
  draw();
  return { check: doCheck, hint, values: () => val.slice(), stop: () => { over = true; document.removeEventListener('keydown', onKey); draw(); } };
}

/** The lesson item: {kind: 'cells', question, board, note?, answer (text for the feedback)}. */
export function cellsItem(item, root, done, t) {
  root.append(h('p', { class: 'prompt' }, item.question));
  if (item.note) root.append(h('p', { class: 'md-body-large center' }, item.note));
  const host = h('div', { class: 'stack' });
  const hintBox = h('p', { class: 'try-hint', role: 'status', 'aria-live': 'polite', hidden: true });
  root.append(host, hintBox);
  cellsBoard(host, item.board, {
    t, fixable: 1,
    onCheck: (ok, wrong, retrying) => {
      if (retrying) {
        hintBox.replaceChildren(icon('lightbulb'), ' ', t ? t('puzzle.tryAgain', { n: wrong.length }) : '');
        hintBox.hidden = false;
      } else {
        hintBox.hidden = true;
        done({ correct: ok, answer: item.answer });
      }
    },
  });
}
