/*! TeachMe — shared · item renderers (one per item kind) · PolyForm Noncommercial 1.0.0 */
import { h, icon, rich, clear } from './dom.js';
import { cellsItem } from './cells.js';

/**
 * Draw an item into `root`. When the child commits an answer, call done({correct, answer, hint?})
 * exactly once; `answer` is a short text with the right answer for the feedback sheet, `hint` a note on a known
 * mistake (see the `number` kind).
 * Any item (and any step of a `steps` item) may carry `figure`: SVG or HTML markup made by the subject's own code
 * (never text from the data), drawn under the question. Choice options may carry `optionFigures` the same way.
 * A `choice` or `number` item (or step) may carry `tryHint`: after the first wrong answer the hint shows and the child
 * tries once more (a right second answer counts as right, as with the `hints` of a number).
 */
export function renderItem(item, root, done, t) {
  clear(root);
  let finished = false;
  const finish = (r) => { if (!finished) { finished = true; done(r); } };
  root.append(h('div', { class: 'item-head' }, icon(item.icon || 'school'), item.gameTitle || ''));
  const R = RENDER[item.kind];
  if (!R) throw new Error(`no renderer for ${item.kind}`);
  R(item, root, finish, t);
}

function displayBox(text, opts = {}) {
  if (!text) return null;
  const cls = ['display'];
  if (opts.style === 'emoji') cls.push('emoji');
  else if (String(text).length > 34) cls.push('long');
  return h('div', { class: cls.join(' '), lang: 'bg' }, rich(text, opts));
}

/** A figure made by the subject's code (SVG or HTML markup), or null. */
function figureBox(markup, cls = 'figure') {
  if (!markup) return null;
  const d = h('div', { class: cls, lang: 'bg' });
  d.innerHTML = markup;
  return d;
}

function choiceBlock(c, root, onPick, { highlight, t } = {}) {
  root.append(h('p', { class: 'prompt' }, c.question));
  const f = figureBox(c.figure);
  if (f) root.append(f);
  const d = displayBox(c.display, { highlight: highlight || c.highlight, style: c.displayStyle });
  if (d) root.append(d);
  const figs = c.optionFigures;
  const wide = !figs && (c.optionStyle === 'sentence' || c.options.some((o) => o.length > 22));
  const box = h('div', { class: `options${wide ? ' wide' : ''}${figs ? ' figures' : ''}`, role: 'group' });
  const hintBox = c.tryHint ? h('p', { class: 'try-hint', role: 'status', 'aria-live': 'polite', hidden: true }) : null;
  let retried = false;
  const btns = c.options.map((o, i) => h('button', {
    class: `option md-state${c.optionStyle === 'emoji' ? ' emoji' : ''}${c.optionStyle === 'mark' ? ' mark' : ''}`, lang: 'bg',
    'aria-label': figs ? o : null,
    onclick: () => {
      if (i !== c.answer && hintBox && !retried) {
        // the first wrong pick: this option is out, the hint shows, one more try
        retried = true;
        btns[i].disabled = true;
        btns[i].classList.add('wrong');
        hintBox.replaceChildren(icon('lightbulb'), ' ', c.tryHint, t ? ` ${t('fb.tryAgain')}` : '');
        hintBox.hidden = false;
        return;
      }
      if (hintBox) hintBox.hidden = true;
      btns.forEach((b) => { b.disabled = true; });
      btns[c.answer].classList.add('right');
      if (i !== c.answer) btns[i].classList.add('wrong');
      const gap = d?.querySelector('.gap');
      if (gap) { gap.textContent = c.options[c.answer] === '(нищо)' ? '·' : c.options[c.answer]; gap.classList.add('filled'); }
      onPick(i === c.answer, c.options[c.answer]);
    },
  }, figs ? figureBox(figs[i], 'option-figure') : o));
  box.append(...btns);
  root.append(box);
  if (hintBox) root.append(hintBox);
}

/**
 * A number answer: an on-screen pad and the keyboard digits. c: {question, figure?, display? (with "_" for the
 * answer), answer, unit?, hints?: {wrong value: text}, signed?, decimal?}. onAnswer(correct, answerText, hint).
 * `signed` adds a key that changes the sign (and the "-" key); `decimal` adds the decimal comma ("," or "."). The
 * value is kept as JavaScript writes numbers ("-3.5"), so it is compared with String(answer) and is the key of `hints`;
 * the child sees "−3,5".
 */
function numberBlock(c, root, onAnswer, t) {
  if (c.question) root.append(h('p', { class: 'prompt' }, c.question));
  const f = figureBox(c.figure);
  if (f) root.append(f);
  const d = displayBox(c.display, {});
  if (d) root.append(d);
  const gap = d?.querySelector('.gap');
  const want = String(c.answer);
  const max = Math.max(want.length + 1, 3);
  const pretty = (v) => v.replace('-', '−').replace('.', ',');
  let val = '', over = false, retried = false, clearNext = false;
  const shown = h('span', { class: 'num-value' });
  const field = h('div', { class: 'num-field', role: 'status', 'aria-live': 'polite' }, shown, c.unit ? h('span', { class: 'num-unit' }, c.unit) : null);
  const hintBox = h('p', { class: 'try-hint', role: 'status', 'aria-live': 'polite', hidden: true });
  const draw = () => {
    shown.textContent = pretty(val) || ' ';
    field.classList.toggle('empty', !val);
    if (gap) gap.textContent = pretty(val) || ' ';
    ok.disabled = !val || val === '-' || val.endsWith('.') || over;
  };
  const press = (k) => {
    if (over) return;
    if (k === 'ok') { if (!ok.disabled) finish(); return; }
    field.classList.remove('wrong');
    if (clearNext && k !== 'del') { val = ''; clearNext = false; }
    if (k === 'del') { val = val.slice(0, -1); clearNext = false; }
    else if (k === 'sign') val = val.startsWith('-') ? val.slice(1) : `-${val}`;
    else if (k === '.') { if (!val.includes('.') && val.length < max) val = `${val === '' || val === '-' ? `${val}0` : val}.`; }
    else if (val.length < max) val = val === '0' ? k : val === '-0' ? `-${k}` : val + k;
    draw();
  };
  const finish = () => {
    const right = val === want;
    const hint = right ? null : c.hints?.[val] || c.tryHint || null;
    if (!right && hint && !retried) {
      retried = true;
      clearNext = true;
      field.classList.add('wrong');
      hintBox.replaceChildren(icon('lightbulb'), ' ', hint, t ? ` ${t('fb.tryAgain')}` : '');
      hintBox.hidden = false;
      return;
    }
    over = true;
    hintBox.hidden = true;
    field.classList.remove('wrong');
    field.classList.add(right ? 'right' : 'wrong');
    pad.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    document.removeEventListener('keydown', onKey);
    onAnswer(right, pretty(want) + (c.unit ? ` ${c.unit}` : ''), hint);
  };
  const key = (k, label = k, cls = '') => h('button', { class: `numkey md-state ${cls}`, 'data-k': k, 'aria-label': label, onclick: () => press(k) },
    k === 'del' ? icon('backspace') : k === 'ok' ? icon('check') : k === 'sign' ? '±' : k === '.' ? ',' : k);
  const ok = key('ok', t ? t('check') : 'OK', 'ok');
  const extra = [c.signed ? key('sign', t ? t('num.sign') : '±', 'sign') : null, c.decimal ? key('.', t ? t('num.comma') : ',', 'comma') : null].filter(Boolean);
  const pad = h('div', { class: 'numpad', role: 'group' },
    ...extra, ...(extra.length === 1 ? [h('span')] : []), ...(extra.length ? [h('span')] : []),
    ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => key(k)), key('del', t ? t('num.del') : '⌫', 'del'), key('0'), ok);
  const onKey = (e) => {
    if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }
    if (/^[0-9]$/.test(e.key)) press(e.key);
    else if (c.signed && (e.key === '-' || e.key === '+')) press('sign');
    else if (c.decimal && (e.key === ',' || e.key === '.')) press('.');
    else if (e.key === 'Backspace') press('del');
    else if (e.key === 'Enter') { e.preventDefault(); press('ok'); }
  };
  document.addEventListener('keydown', onKey);
  root.append(field, hintBox, pad);
  draw();
}

const RENDER = {
  choice(item, root, done, t) {
    choiceBlock(item, root, (ok, ans) => done({ correct: ok, answer: ans }), { t });
  },

  number(item, root, done, t) {
    numberBlock(item, root, (ok, ans, hint) => done({ correct: ok, answer: ans, hint }), t);
  },

  /** Several steps one after the other; a step is a choice or {kind: 'number', …}. The first wrong step ends the item. */
  steps(item, root, done, t) {
    if (item.question) root.append(h('p', { class: 'prompt' }, item.question));
    const top = figureBox(item.figure);
    if (top) root.append(top);
    const host = h('div', { class: 'stack' });
    root.append(host);
    const answers = [];
    const rightOf = (s) => (s.kind === 'number' ? String(s.answer) + (s.unit ? ` ${s.unit}` : '') : s.options[s.answer]);
    const run = (i) => {
      const s = item.steps[i];
      const box = h('div', { class: 'item step' });
      host.append(box);
      const next = (ok, ans, hint) => {
        answers.push(ans);
        if (!ok) return done({ correct: false, hint, answer: [...answers, ...item.steps.slice(i + 1).map(rightOf)].join(' · ') });
        if (i + 1 < item.steps.length) setTimeout(() => run(i + 1), 450);
        else done({ correct: true, answer: answers.join(' · ') });
      };
      if (s.kind === 'number') numberBlock(s, box, next, t);
      else choiceBlock(s, box, (ok, ans) => next(ok, ans), { t });
    };
    run(0);
  },

  sort(item, root, done, t) {
    root.append(h('p', { class: 'prompt' }, item.question));
    const top = figureBox(item.figure);
    if (top) root.append(top);
    const place = new Map();
    let selected = null;
    const long = item.cards.some((c) => c.text.length > 18);
    const cardEls = item.cards.map((c, i) => {
      const el = h('button', { class: `card md-state${long ? ' sentence' : ''}${c.figure ? ' with-figure' : ''}`, lang: 'bg', 'data-i': i, 'aria-label': c.figure ? c.text : null },
        c.figure ? figureBox(c.figure, 'card-figure') : c.hl ? rich(c.text, { highlight: c.hl }) : c.text);
      el.addEventListener('click', () => { if (el.dataset.dragged) { delete el.dataset.dragged; return; } select(i); });
      dragable(el, (binIdx) => { place.set(i, binIdx); selected = null; draw(); });
      return el;
    });
    const pool = h('div', { class: 'pool', 'aria-label': t('sort.pool') });
    const binEls = item.bins.map((b, bi) => h('div', { class: 'bin', 'data-bin': bi, role: 'button', tabindex: 0,
      onclick: () => { if (selected != null) { place.set(selected, bi); selected = null; draw(); } },
      onkeydown: (e) => { if ((e.key === 'Enter' || e.key === ' ') && selected != null) { e.preventDefault(); place.set(selected, bi); selected = null; draw(); } },
    }, h('h4', { lang: 'bg' }, b), h('div', { class: 'cards' })));
    const check = h('button', { class: 'md-btn filled large', disabled: true, onclick: evaluate }, t('check'));
    root.append(pool, h('div', { class: 'bins' }, binEls), h('div', { class: 'check-row' }, check));
    function select(i) {
      if (place.has(i) && selected !== i) { place.delete(i); }
      selected = selected === i ? null : i;
      draw();
    }
    function draw() {
      clear(pool);
      binEls.forEach((b) => clear(b.querySelector('.cards')));
      cardEls.forEach((el, i) => {
        el.classList.toggle('selected', selected === i);
        (place.has(i) ? binEls[place.get(i)].querySelector('.cards') : pool).append(el);
      });
      binEls.forEach((b) => b.classList.toggle('target', selected != null));
      check.disabled = place.size !== item.cards.length;
    }
    function evaluate() {
      let ok = true;
      cardEls.forEach((el, i) => {
        const good = place.get(i) === item.cards[i].bin;
        el.classList.add(good ? 'right' : 'wrong');
        if (!good) { ok = false; el.title = item.bins[item.cards[i].bin]; }
        el.disabled = true;
      });
      check.disabled = true;
      const wrong = item.cards.filter((c, i) => place.get(i) !== c.bin).map((c) => `${c.text} → ${item.bins[c.bin]}`);
      done({ correct: ok, answer: wrong.join('; ') });
    }
    draw();
  },

  tapword(item, root, done, t) {
    if (item.question) root.append(h('p', { class: 'prompt' }, item.question));
    const top = figureBox(item.figure);
    if (top) root.append(top);
    const picked = new Set();
    const box = h('div', { class: `tokens ${item.layout || 'sentence'}`, lang: 'bg' });
    const els = item.tokens.map((tok, i) => h('button', { class: 'token md-state', onclick: () => {
      if (item.single) picked.clear();
      picked.has(i) ? picked.delete(i) : picked.add(i);
      els.forEach((e, j) => e.classList.toggle('picked', picked.has(j)));
      check.disabled = picked.size === 0;
    } }, tok));
    box.append(...els);
    const check = h('button', { class: 'md-btn filled large', disabled: true, onclick: () => evaluate() }, t('check'));
    const none = item.allowNone ? h('button', { class: 'md-btn outlined large', onclick: () => { picked.clear(); evaluate(); } }, t('hunt.none')) : null;
    root.append(box, h('div', { class: 'check-row' }, none, check));
    function evaluate() {
      const want = new Set(item.wrong);
      let ok = picked.size === want.size && [...picked].every((i) => want.has(i));
      els.forEach((e, i) => {
        e.disabled = true;
        e.classList.remove('picked');
        if (picked.has(i) && want.has(i)) e.classList.add('right');
        else if (picked.has(i)) e.classList.add('wrong');
        else if (want.has(i)) e.classList.add('missed');
        if (want.has(i) && item.fixes?.[i]) e.append(h('span', { class: 'fix' }, item.fixes[i]));
      });
      check.disabled = true; if (none) none.disabled = true;
      const fixes = item.wrong.map((i) => (item.fixes?.[i] ? `${item.tokens[i]} → ${item.fixes[i]}` : item.tokens[i]));
      done({ correct: ok, answer: want.size ? fixes.join('; ') : t('hunt.noneAnswer') });
    }
  },

  borders(item, root, done, t) {
    splitWord(item, root, done, t, (sel) => {
      const flat = item.ranges.flat();
      return [...sel].every((k) => flat.includes(k)) && item.ranges.every((r) => r.filter((k) => sel.has(k)).length === 1);
    }, item.shown.join('-'), (k) => item.ranges.flat().includes(k), item.ranges.map((r) => r[r.length - 1]));
  },

  cut(item, root, done, t) {
    const ans = new Set(item.answer);
    splitWord(item, root, done, t, (sel) => sel.size === ans.size && [...sel].every((k) => ans.has(k)),
      cutText(item.word, item.answer), (k) => ans.has(k), item.answer);
  },

  pickpart(item, root, done) {
    root.append(h('p', { class: 'prompt' }, item.question));
    const box = h('div', { class: 'parts', lang: 'bg' });
    const els = item.parts.map((p, i) => h('button', { class: 'option md-state', onclick: () => {
      els.forEach((e) => { e.disabled = true; });
      els[item.answer].classList.add('right');
      if (i !== item.answer) els[i].classList.add('wrong');
      done({ correct: i === item.answer, answer: item.parts.map((x, j) => (j === item.answer ? x.toUpperCase() : x)).join('-') });
    } }, p));
    box.append(...els);
    root.append(box);
  },

  order(item, root, done, t) {
    root.append(h('p', { class: 'prompt' }, item.question));
    const top = figureBox(item.figure);
    if (top) root.append(top);
    const seq = [];
    const slots = h('div', { class: 'slots', lang: 'bg' });
    const pool = h('div', { class: 'pool', lang: 'bg' });
    const check = h('button', { class: 'md-btn filled large', disabled: true, onclick: evaluate }, t('check'));
    root.append(slots, pool, h('div', { class: 'check-row' }, check));
    const els = item.items.map((x, i) => h('button', { class: 'card md-state', onclick: () => {
      const at = seq.indexOf(i);
      at >= 0 ? seq.splice(at, 1) : seq.push(i);
      draw();
    } }, x));
    function draw() {
      clear(slots); clear(pool);
      seq.forEach((i) => slots.append(els[i]));
      els.forEach((e, i) => { if (!seq.includes(i)) pool.append(e); });
      check.disabled = seq.length !== item.items.length;
    }
    function evaluate() {
      const got = seq.map((i) => item.items[i]);
      const ok = got.every((x, i) => x === item.answer[i]);
      seq.forEach((i, j) => els[i].classList.add(item.items[i] === item.answer[j] ? 'right' : 'wrong'));
      els.forEach((e) => { e.disabled = true; });
      check.disabled = true;
      done({ correct: ok, answer: item.answer.join(', ') });
    }
    draw();
  },

  /**
   * Put the commas in: item {question, tokens (the words, other punctuation attached), answer (indices i: a comma
   * goes after tokens[i]), full (the sentence with its commas)}. A gap between two words is a button that toggles
   * a comma; a sentence may need none.
   */
  commas(item, root, done, t) {
    if (item.question) root.append(h('p', { class: 'prompt' }, item.question));
    const want = new Set(item.answer), on = new Set();
    const box = h('div', { class: 'commas', lang: 'bg' });
    const gaps = [];
    item.tokens.forEach((tok, i) => {
      box.append(h('span', { class: 'cw' }, tok));
      if (i === item.tokens.length - 1) return;
      const g = h('button', { class: 'cgap md-state', 'aria-pressed': 'false', 'aria-label': t('commas.gap', { a: tok, b: item.tokens[i + 1] }), onclick: () => {
        on.has(i) ? on.delete(i) : on.add(i);
        g.setAttribute('aria-pressed', String(on.has(i)));
        g.textContent = on.has(i) ? ',' : '';
      } });
      gaps[i] = g;
      box.append(g);
    });
    const check = h('button', { class: 'md-btn filled large', onclick: () => {
      const ok = on.size === want.size && [...on].every((i) => want.has(i));
      gaps.forEach((g, i) => {
        if (!g) return;
        g.disabled = true;
        if (on.has(i) && want.has(i)) g.classList.add('right');
        else if (on.has(i)) g.classList.add('wrong');
        else if (want.has(i)) { g.classList.add('missed'); g.textContent = ','; }
      });
      check.disabled = true;
      done({ correct: ok, answer: item.full });
    } }, t('check'));
    root.append(box, h('p', { class: 'md-body-small muted center' }, t('commas.hint')), h('div', { class: 'check-row' }, check));
  },

  groups(item, root, done, t) {
    root.append(h('p', { class: 'prompt' }, item.question));
    const size = item.groups[0].words.length;
    const solved = h('div', { class: 'solved', lang: 'bg' });
    const grid = h('div', { class: 'group-grid', lang: 'bg' });
    const lives = h('div', { class: 'lives', 'aria-label': t('groups.lives') });
    const MAX = 3;
    let mistakes = 0;
    const left = new Set(item.cards);
    const sel = new Set();
    root.append(h('p', { class: 'md-body-medium muted' }, t('groups.hint', { n: size })), solved, grid, lives);
    const drawLives = () => { clear(lives); for (let i = 0; i < MAX; i++) lives.append(icon('favorite', i >= mistakes)); };
    const draw = () => {
      clear(grid);
      for (const w of item.cards) {
        if (!left.has(w)) continue;
        grid.append(h('button', { class: `card md-state${sel.has(w) ? ' selected' : ''}${w.length > 18 ? ' sentence' : ''}`, onclick: () => {
          sel.has(w) ? sel.delete(w) : sel.add(w);
          if (sel.size === size) tryGroup(); else draw();
        } }, w));
      }
    };
    const showGroup = (g) => solved.append(h('div', { class: 'group' }, h('b', {}, g.label), g.words.join(', ')));
    function tryGroup() {
      const g = item.groups.find((x) => !x.done && x.words.every((w) => sel.has(w)));
      if (g) { g.done = true; g.words.forEach((w) => left.delete(w)); showGroup(g); }
      else { mistakes++; drawLives(); }
      sel.clear();
      if (!left.size || mistakes >= MAX) {
        item.groups.filter((x) => !x.done).forEach((x) => { x.done = true; showGroup(x); });
        clear(grid);
        done({ correct: mistakes <= 1, answer: item.groups.map((x) => `${x.label}: ${x.words.join(', ')}`).join('; ') });
        return;
      }
      draw();
    }
    item.groups.forEach((g) => { delete g.done; });
    drawLives();
    draw();
  },
};

RENDER.grid = gridItem;
RENDER.cells = cellsItem;
RENDER.estimate = estimateItem;

// --- a number on a line that shows only its two ends ---------------------------------------------------------
/**
 * item: {question, from, to, target, tol, step = 1, answer?}. The child taps or drags a point on the line; the answer
 * is right when it is at most `tol` away from `target`. Then the real place is shown.
 */
function estimateItem(item, root, done, t) {
  root.append(h('p', { class: 'prompt' }, item.question));
  const NS = 'http://www.w3.org/2000/svg', W = 200, L = 12, R = 188, Y = 24;
  const el = (tag, attrs = {}, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
  const X = (v) => L + ((v - item.from) / (item.to - item.from)) * (R - L);
  const step = item.step || 1;
  const svg = el('svg', { viewBox: `0 0 ${W} 40`, class: 'estimate-line', tabindex: 0, role: 'slider', 'aria-label': item.question,
    'aria-valuemin': item.from, 'aria-valuemax': item.to });
  svg.append(el('rect', { x: 0, y: 0, width: W, height: 40, class: 'hit' }),
    el('line', { x1: L, y1: Y, x2: R, y2: Y, class: 'axis' }),
    el('line', { x1: L, y1: Y - 4, x2: L, y2: Y + 4, class: 'axis' }), el('line', { x1: R, y1: Y - 4, x2: R, y2: Y + 4, class: 'axis' }),
    el('text', { x: L, y: Y + 12, class: 'end' }, String(item.from)), el('text', { x: R, y: Y + 12, class: 'end' }, String(item.to)));
  const mark = el('g', { class: 'pin', visibility: 'hidden' });
  mark.append(el('line', { x1: 0, y1: Y - 9, x2: 0, y2: Y + 3 }), el('circle', { cx: 0, cy: Y - 11, r: 2.6 }));
  svg.append(mark);
  let v = null, over = false;
  const set = (x) => {
    if (over) return;
    v = Math.round(Math.min(item.to, Math.max(item.from, x)) / step) * step;
    mark.setAttribute('transform', `translate(${X(v)} 0)`);
    mark.setAttribute('visibility', 'visible');
    svg.setAttribute('aria-valuenow', v);
    check.disabled = false;
  };
  const fromEvent = (e) => {
    const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
    set(item.from + ((x - L) / (R - L)) * (item.to - item.from));
  };
  let dragging = false;
  svg.addEventListener('pointerdown', (e) => { if (over) return; dragging = true; svg.setPointerCapture(e.pointerId); fromEvent(e); });
  svg.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
  svg.addEventListener('pointerup', () => { dragging = false; });
  svg.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -step, ArrowRight: step }[e.key];
    if (d) { e.preventDefault(); set((v ?? Math.round((item.from + item.to) / 2 / step) * step) + d); }
    else if (e.key === 'Enter' && v != null) { e.preventDefault(); evaluate(); }
  });
  const check = h('button', { class: 'md-btn filled large', disabled: true, onclick: () => evaluate() }, t('check'));
  root.append(h('div', { class: 'figure estimate-wrap' }, svg), h('p', { class: 'md-body-medium muted center' }, t('estimate.hint')), h('div', { class: 'check-row' }, check));
  function evaluate() {
    if (over || v == null) return;
    over = true;
    check.disabled = true;
    const ok = Math.abs(v - item.target) <= item.tol;
    svg.classList.add(ok ? 'right' : 'wrong');
    const tx = X(item.target);
    svg.append(el('line', { x1: tx, y1: Y - 5, x2: tx, y2: Y + 5, class: 'target' }), el('text', { x: tx, y: Y + 12, class: 'target-label' }, String(item.target)));
    done({ correct: ok, answer: item.answer || String(item.target) });
  }
}

// --- drawing on squared paper ----------------------------------------------------------------------------
/**
 * item: {question, cols, rows (squares), given?: [[x, y, label]], target, answer (text for the feedback), unitLabel?}
 * The child taps the nodes of the grid one after the other; tapping the first node again closes the figure.
 * target: {type: 'segment', length} | {type: 'rect', w, h} (a square has w = h; either way round) |
 *         {type: 'polygon', points: [[x, y] …]} (these vertices, any order of drawing) |
 *         {type: 'angle', kind: 'right' | 'acute' | 'obtuse'} (three nodes: arm end, vertex, arm end).
 */
export function checkDrawing(target, pts, closed) {
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  if (new Set(pts.map((p) => p.join(','))).size !== pts.length) return false;
  switch (target.type) {
    case 'segment':
      return !closed && pts.length === 2 && d2(pts[0], pts[1]) === target.length ** 2;
    case 'rect': {
      if (!closed || pts.length !== 4) return false;
      for (let i = 0; i < 4; i++) {
        const a = pts[i], b = pts[(i + 1) % 4];
        if (a[0] !== b[0] && a[1] !== b[1]) return false;   // sides go along the grid lines
      }
      const xs = [...new Set(pts.map((p) => p[0]))], ys = [...new Set(pts.map((p) => p[1]))];
      if (xs.length !== 2 || ys.length !== 2) return false;
      const w = Math.abs(xs[0] - xs[1]), hh = Math.abs(ys[0] - ys[1]);
      return (w === target.w && hh === target.h) || (w === target.h && hh === target.w);
    }
    case 'polygon':
      return closed && pts.length === target.points.length && target.points.every((q) => pts.some((p) => same(p, q)));
    case 'angle': {
      if (closed || pts.length !== 3) return false;
      const [a, o, b] = pts;
      const ux = a[0] - o[0], uy = a[1] - o[1], vx = b[0] - o[0], vy = b[1] - o[1];
      const dot = ux * vx + uy * vy, cross = ux * vy - uy * vx;
      if (cross === 0) return false;   // a straight line or a line back on itself is not an angle
      return target.kind === 'right' ? dot === 0 : target.kind === 'acute' ? dot > 0 : dot < 0;
    }
    default: return false;
  }
}

function gridItem(item, root, done, t) {
  root.append(h('p', { class: 'prompt' }, item.question));
  const S = 10, M = 6, W = item.cols * S + 2 * M, H = item.rows * S + 2 * M;
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'grid-board', role: 'img', 'aria-label': item.question });
  const X = (x) => M + x * S, Y = (y) => M + y * S;
  for (let x = 0; x <= item.cols; x++) svg.append(el('line', { x1: X(x), y1: Y(0), x2: X(x), y2: Y(item.rows), class: 'gl' }));
  for (let y = 0; y <= item.rows; y++) svg.append(el('line', { x1: X(0), y1: Y(y), x2: X(item.cols), y2: Y(y), class: 'gl' }));
  const path = el('polyline', { class: 'drawn', fill: 'none' });
  svg.append(path);
  for (const [x, y, label] of item.given || []) {
    svg.append(el('circle', { cx: X(x), cy: Y(y), r: 1.4, class: 'given' }));
    if (label) { const tx = el('text', { x: X(x) + 2.2, y: Y(y) - 2, class: 'given-label' }); tx.textContent = label; svg.append(tx); }
  }
  const pts = [];
  let closed = false, over = false;
  const nodes = new Map();
  for (let x = 0; x <= item.cols; x++) for (let y = 0; y <= item.rows; y++) {
    const dot = el('circle', { cx: X(x), cy: Y(y), r: 0.9, class: 'node' });
    const hit = el('circle', { cx: X(x), cy: Y(y), r: S / 2.2, class: 'hit' });
    hit.addEventListener('click', () => tap([x, y]));
    nodes.set(`${x},${y}`, dot);
    svg.append(dot, hit);
  }
  function tap(p) {
    if (over || closed) return;
    if (pts.length >= 3 && pts[0][0] === p[0] && pts[0][1] === p[1]) closed = true;
    else if (pts.some((q) => q[0] === p[0] && q[1] === p[1])) return;
    else pts.push(p);
    draw();
  }
  function draw() {
    const ps = [...pts, ...(closed ? [pts[0]] : [])];
    path.setAttribute('points', ps.map((p) => `${X(p[0])},${Y(p[1])}`).join(' '));
    nodes.forEach((n) => n.classList.remove('on'));
    pts.forEach((p) => nodes.get(p.join(','))?.classList.add('on'));
    undo.disabled = over || !pts.length;
    check.disabled = over || pts.length < 2;
  }
  const undo = h('button', { class: 'md-btn outlined large', onclick: () => { if (closed) closed = false; else pts.pop(); draw(); } }, icon('undo'), t('grid.undo'));
  const check = h('button', { class: 'md-btn filled large', onclick: () => {
    over = true;
    const ok = checkDrawing(item.target, pts, closed);
    svg.classList.add(ok ? 'right' : 'wrong');
    draw();
    done({ correct: ok, answer: item.answer });
  } }, t('check'));
  root.append(h('div', { class: 'figure grid-wrap' }, svg), h('p', { class: 'md-body-medium muted' }, item.hint || t('grid.hint')), h('div', { class: 'check-row' }, undo, check));
  draw();
}

function cutText(word, ks) {
  let out = '', prev = 0;
  for (const k of [...ks].sort((a, b) => a - b)) { out += word.slice(prev, k) + ' | '; prev = k; }
  return out + word.slice(prev);
}

function splitWord(item, root, done, t, isRight, answerText, inAnswer, shownAnswer) {
  root.append(h('p', { class: 'prompt' }, item.question));
  const sel = new Set();
  const box = h('div', { class: 'word-split', lang: 'bg' });
  const btns = new Map();
  [...item.word].forEach((ch, i) => {
    if (i > 0) {
      const b = h('button', { class: 'cutbtn', 'aria-pressed': 'false', 'aria-label': t('split.between', { a: item.word[i - 1], b: ch }),
        onclick: () => { sel.has(i) ? sel.delete(i) : sel.add(i); b.setAttribute('aria-pressed', String(sel.has(i))); check.disabled = !sel.size; } });
      btns.set(i, b);
      box.append(b);
    }
    box.append(h('span', { class: 'ch' }, ch));
  });
  const check = h('button', { class: 'md-btn filled large', disabled: true, onclick: () => {
    const ok = isRight(sel);
    btns.forEach((b, k) => {
      b.disabled = true;
      if (sel.has(k)) b.classList.add(ok || inAnswer(k) ? 'right' : 'wrong');
    });
    if (!ok) shownAnswer.forEach((k) => { if (!sel.has(k)) btns.get(k)?.classList.add('missed'); });
    check.disabled = true;
    done({ correct: ok, answer: answerText });
  } }, t('check'));
  root.append(box, h('div', { class: 'check-row' }, check));
}

/** Pointer drag for sort cards; calls onDrop(binIndex) when released over a bin. */
function dragable(el, onDrop) {
  let start = null;
  el.addEventListener('pointerdown', (e) => {
    if (el.disabled) return;
    start = { x: e.clientX, y: e.clientY, moved: false };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!start.moved && Math.hypot(dx, dy) < 8) return;
    start.moved = true;
    el.classList.add('dragging');
    el.style.transform = `translate(${dx}px, ${dy}px)`;
  });
  const end = (e) => {
    if (!start) return;
    const moved = start.moved;
    start = null;
    el.classList.remove('dragging');
    el.style.transform = '';
    if (!moved) return;
    el.dataset.dragged = '1';
    el.style.visibility = 'hidden';
    const under = document.elementFromPoint(e.clientX, e.clientY);
    el.style.visibility = '';
    const bin = under?.closest('[data-bin]');
    if (bin) onDrop(Number(bin.dataset.bin));
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}
