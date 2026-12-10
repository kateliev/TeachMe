/*! TeachMe — Математика · daily extras: Сметка-Думичка and Числото на деня · PolyForm Noncommercial 1.0.0 */
import { makeRng, daySeed } from '../../../shared/js/core/rng.js';
import { wordle, helpTexts } from '../../../shared/js/ui/wordle.js';
import { evaluate } from './arith.js';

const OPS_OF = { '+': '+', '-': '-', '·': '*', ':': '/' };
/** The operations a child may use: + − always, · : once the multiplication table is open. */
export const opsFor = (open) => ['+', '-', ...(open.has('g2.num.mul_table') ? ['·', ':'] : [])];
const LENGTH = { 1: 6, 2: 7, 3: 8 };
const MAX = { 1: 20, 2: 100, 3: 1000 };

/** "7+8=15" → true. Whole numbers only, no leading zeros, only the given operations. */
export function isEquation(s, ops) {
  const m = /^(\d+)([-+·:])(\d+)=(\d+)$/.exec(s);
  if (!m || !ops.includes(m[2]) || [m[1], m[3], m[4]].some((x) => x.length > 1 && x[0] === '0')) return false;
  const v = evaluate([Number(m[1]), OPS_OF[m[2]], Number(m[3])]);
  return v != null && v === Number(m[4]);
}

/** The equation of the day for a grade: the same for everyone that day. */
export function equationOfDay(grade, day, open) {
  const g = Math.min(Math.max(grade, 1), 3), L = LENGTH[g], ops = opsFor(open), rng = makeRng(daySeed(day, `nerdle${g}${ops.length}`));
  for (let t = 0; t < 5000; t++) {
    const op = rng.pick(ops), a = rng.int(MAX[g]) + 1, b = rng.int(op === '·' || op === ':' ? 10 : MAX[g]) + 1;
    const v = evaluate([a, OPS_OF[op], b], MAX[g]);
    if (v == null || v === 0) continue;
    const s = `${a}${op}${b}=${v}`;
    if (s.length === L && isEquation(s, ops)) return s;
  }
  return g === 1 ? '7+8=15' : g === 2 ? '6·7=42' : '125+75=200';
}

/** "3 · (4 + 2)" → tokens, or null. Accepts x and * for ·, / for :, − for -. */
export function parseExpression(s) {
  const clean = s.replace(/[x×*]/g, '·').replace(/\//g, ':').replace(/[−–]/g, '-').replace(/\s+/g, '');
  if (!/^[\d+\-·:()]+$/.test(clean)) return null;
  const tok = clean.match(/\d+|[-+·:()]/g).map((x) => (/^\d+$/.test(x) ? Number(x) : OPS_OF[x] || x));
  return { tok, text: clean };
}

/** Is `s` a new way to make `target`? Returns {ok, reason, text}. */
export function checkExpression(s, target, ops, found, max) {
  const p = parseExpression(s);
  if (!p) return { ok: false, reason: 'bad' };
  if (!p.tok.some((x) => ['+', '-', '*', '/'].includes(x))) return { ok: false, reason: 'noop' };
  const used = p.text.match(/[-+·:]/g) || [];
  if (used.some((o) => !ops.includes(o))) return { ok: false, reason: 'ops' };
  let v;
  try { v = evaluate(p.tok, max); } catch { v = null; }
  if (v == null) return { ok: false, reason: 'bad' };
  if (v !== target) return { ok: false, reason: 'value', value: v };
  if (found.includes(p.text)) return { ok: false, reason: 'dup' };
  return { ok: true, text: p.text };
}

export function targetOfDay(grade, day) {
  const g = Math.min(Math.max(grade, 1), 3), rng = makeRng(daySeed(day, `nod${g}`));
  return g === 1 ? 8 + rng.int(13) : g === 2 ? 20 + rng.int(61) : 60 + rng.int(141);
}

/** Сметка-Думичка: guess the hidden equation in 6 tries. */
export const nerdle = {
  id: 'nerdle', icon: 'calculate', title: 'home.nerdle', text: 'home.nerdle.text',
  done: (A) => !!A.daily.nerdle,
  view(A) {
    const { t, h } = A, ops = opsFor(A.open), word = equationOfDay(A.learner.grade, A.today, A.open);
    const box = h('div'), msg = h('p', { class: 'center md-body-large', role: 'status' });
    A.shell('home', A.topBar(t('nerdle.title'), { back: () => A.go('home') }),
      h('main', { class: 'screen' }, h('p', { class: 'center muted' }, t('nerdle.hint', { n: word.length, ops: ops.join(' ') })), box, msg));
    wordle(box, {
      word, valid: { has: (g) => isEquation(g, ops) }, rows: ['1234567890', `${ops.join('')}=`], guesses: (A.daily.nerdleGuesses ||= []), lang: 'bg',
      t: (k, v) => (k === 'word.notword' ? t('nerdle.bad') : t(k, v)),
      onChange: () => A.save(),
      help: helpTexts(t, 'nerdle'),
      onEnd: (won) => { A.daily.nerdle = won ? 'won' : 'lost'; A.save(); msg.textContent = won ? t('nerdle.won') : t('nerdle.lost', { w: word }); },
    });
  },
};

/** Числото на деня: find many ways to make one number. */
export const numberOfDay = {
  id: 'nod', icon: 'tag', title: 'home.nod', text: 'home.nod.text',
  done: (A) => (A.daily.nodFound || []).length >= 5,
  view(A) {
    const { t, h, clear } = A, ops = opsFor(A.open), target = targetOfDay(A.learner.grade, A.today), max = MAX[Math.min(Math.max(A.learner.grade, 1), 3)];
    const found = (A.daily.nodFound ||= []);
    const input = h('input', { type: 'text', autocomplete: 'off', inputmode: 'text', lang: 'bg', 'aria-label': t('nod.input'), placeholder: '7 + 5' });
    const msg = h('p', { class: 'md-body-medium', role: 'status' });
    const list = h('ul', { class: 'md-list' });
    const draw = () => {
      clear(list);
      found.forEach((f) => list.append(h('li', { class: 'md-list-item' }, A.icon('check_circle'), h('span', { class: 'text' }, `${f.replace(/([-+·:])/g, ' $1 ')} = ${target}`))));
    };
    const add = () => {
      const r = checkExpression(input.value, target, ops, found, max);
      if (r.ok) { found.push(r.text); A.save(); input.value = ''; msg.textContent = found.length >= 5 ? t('nod.done') : t('nod.ok', { n: found.length }); draw(); }
      else msg.textContent = t(`nod.${r.reason}`, { v: r.value });
      input.focus();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    const key = (s) => h('button', { class: 'md-btn outlined', type: 'button', onclick: () => { input.value += s; input.focus(); } }, s);
    A.shell('home', A.topBar(t('nod.title'), { back: () => A.go('home') }),
      h('main', { class: 'screen' },
        h('section', { class: 'hero' }, h('h2', {}, String(target)), h('p', {}, t('nod.hint', { ops: ops.join(' ') }))),
        h('div', { class: 'stack', style: { marginTop: '16px' } },
          h('div', { class: 'md-field' }, input),
          h('div', { class: 'row' }, ...ops.map(key), key('('), key(')'), h('span', { class: 'spacer' }), h('button', { class: 'md-btn filled', onclick: add }, A.icon('add'), t('nod.add'))),
          msg, list)));
    draw();
  },
};
