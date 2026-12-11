/*! TeachMe — shared · printable A4 sheets: controls, fit to one page, answers on screen, print · PolyForm Noncommercial 1.0.0 */
// A sheet page calls startSheet(def, {t, back}). def:
//   id          e.g. 'g3-calc'. Texts (t keys): `<id>.title` (page title), `<id>.head` (printed header),
//               `<id>.<section>` (the kind, on its chip) and `<id>.<section>.title` (the instruction on the sheet)
//   sections    [{id, cols, rowH (mm), weight, cls?, grow?, make(r, i) → {key, html, points?} | null}]
//               weight: how fast the section gets more rows; grow: false keeps it at one row;
//               make: see genTasks in gen.js; the answers are <span class="ans"> inside html (on screen only)
//   defaults    the section ids on a new sheet (all if left out)
//   core        the section ids that a random mix always keeps
//   extra       [min, max]: how many other sections a random mix adds
// Every chosen section starts with one row; then rows are added, the "hungriest" section first, until the A4 page is
// full. If even one row of each does not fit, the last sections are left out and a note says so.
// The URL hash holds the sheet: #n=<sheet number>&s=<sections as a bit mask>, so a link opens the same sheet again.
import { h, icon } from '../ui/dom.js';
import { applyTheme, themeControls } from '../app/theme.js';
import { genTasks, newSeed } from './gen.js';

const MM = 96 / 25.4, SAFETY = 3 * MM;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Wait (at most 3 s) for the faces of the sheet font, so that the page is measured with the real glyphs. */
function fontsReady() {
  if (!document.fonts?.load) return Promise.resolve();
  const faces = ['400', '500', '700', 'italic 400'].map((w) => document.fonts.load(`${w} 16px "Sofia Sans"`));
  return Promise.race([Promise.all(faces).catch(() => {}), new Promise((ok) => setTimeout(ok, 3000))]);
}

export async function startSheet(def, { t, back, mount = document.getElementById('app') }) {
  applyTheme();
  const S = def.sections, ALL = (1 << S.length) - 1;
  const maskOf = (ids) => ids.reduce((m, id) => m | (1 << S.findIndex((s) => s.id === id)), 0);
  const DEFAULT = maskOf(def.defaults ?? S.map((s) => s.id)), CORE = maskOf(def.core ?? []);
  const [xMin, xMax] = def.extra ?? [2, 4];
  const label = (s) => s.label ?? t(`${def.id}.${s.id}`);
  const state = { n: newSeed(), mask: DEFAULT, answers: false };
  {
    const m = /n=(\d+)/.exec(location.hash), s = /s=(\d+)/.exec(location.hash);
    if (m) state.n = +m[1];
    if (s && (+s[1] & ALL)) state.mask = +s[1] & ALL;
  }
  document.title = `${t(`${def.id}.title`)} · ${t('site.title')}`;

  // --- the paper -------------------------------------------------------------------------------------------
  const flow = h('div', { class: 'sheet-flow' });
  const content = h('div', { class: 'sheet-content' }, flow);
  const totalEl = h('b'), numberEl = h('span');
  const paper = h('article', { class: 'sheet-paper' },
    h('header', { class: 'sheet-head' },
      h('div', { class: 'name' }, t(`${def.id}.head`)),
      h('div', { class: 'who' },
        h('span', {}, t('sheet.name'), h('span', { class: 'line', style: { width: '58mm' } })),
        h('span', {}, t('sheet.date'), h('span', { class: 'line', style: { width: '26mm' } })))),
    content,
    h('footer', { class: 'sheet-foot' },
      h('span', {}, t('sheet.right'), h('span', { class: 'line', style: { width: '12mm' } }), ` ${t('sheet.of')} `, totalEl),
      numberEl));
  const fit = h('div', { class: 'sheet-fit' }, paper);
  const stage = h('div', { class: 'sheet-stage' }, fit);

  // --- the controls ----------------------------------------------------------------------------------------
  const note = h('p', { class: 'sheet-note', role: 'status' });
  const chips = S.map((s, i) => h('button', { class: 'md-chip md-state', 'aria-pressed': 'false',
    onclick: () => { state.mask ^= 1 << i; update(); } }, icon('check'), label(s)));
  const ansBtn = h('button', { class: 'md-btn outlined md-state', 'aria-pressed': 'false', title: t('sheet.answers.tip'),
    onclick: () => {
      state.answers = !state.answers;
      mount.classList.toggle('show-answers', state.answers);
      ansBtn.setAttribute('aria-pressed', String(state.answers));
      ansBtn.replaceChildren(icon(state.answers ? 'visibility_off' : 'visibility'), t(state.answers ? 'sheet.answers.hide' : 'sheet.answers.show'));
    } }, icon('visibility'), t('sheet.answers.show'));
  const tools = h('section', { class: 'sheet-tools md-card outlined' },
    h('div', { class: 'actions' },
      h('button', { class: 'md-btn filled md-state', title: t('sheet.new.tip'), onclick: () => { state.n = newSeed(); update(); } },
        icon('refresh'), t('sheet.new')),
      h('button', { class: 'md-btn tonal md-state', title: t('sheet.mix.tip'), onclick: mix }, icon('shuffle'), t('sheet.mix')),
      ansBtn,
      h('span', { class: 'spacer' }),
      h('button', { class: 'md-btn tonal md-state', onclick: () => window.print() }, icon('print'), t('sheet.print'))),
    h('div', { class: 'kinds', role: 'group', 'aria-label': t('sheet.kinds') },
      h('span', { class: 'kinds-label' }, t('sheet.kinds')), chips,
      h('button', { class: 'md-btn text md-state', onclick: () => { state.mask = DEFAULT; update(); } }, t('sheet.defaults'))),
    note);

  const bar = h('header', { class: 'md-top-bar' },
    back ? h('a', { class: 'md-icon-btn md-state', href: back.href, 'aria-label': back.label, title: back.label }, icon('arrow_back')) : null,
    h('h1', { class: 'title' }, t(`${def.id}.title`)), themeControls(t));
  window.onscroll = () => bar.classList.toggle('scrolled', window.scrollY > 4);
  mount.className = 'app sheet-app';
  mount.replaceChildren(bar, h('main', { class: 'sheet-screen' }, tools, stage));

  // --- scale the A4 page down to narrow screens (layout stays A4, so the fitting below is not affected) -------------
  const scale = () => {
    const k = Math.min(1, fit.clientWidth / paper.offsetWidth);
    paper.style.setProperty('--k', k);
    fit.style.height = `${paper.offsetHeight * k}px`;
  };
  new ResizeObserver(scale).observe(stage);

  // --- generation and layout ------------------------------------------------------------------------------
  function render(active, rows) {
    let html = '', total = 0;
    active.forEach((s, k) => {
      const tasks = genTasks(s, S.indexOf(s), rows[s.id] * s.cols, state.n);
      total += tasks.reduce((a, x) => a + (x.points ?? 1), 0);
      html += `<section class="sheet-sec${s.cls ? ` ${s.cls}` : ''}"><h2><span class="no">${k + 1}.</span>${esc(s.title ?? t(`${def.id}.${s.id}.title`))}</h2>` +
        `<div class="sheet-grid" style="grid-template-columns:repeat(${s.cols},1fr);grid-auto-rows:${s.rowH}mm">` +
        tasks.map((x) => x.html).join('') + '</div></section>';
    });
    flow.innerHTML = html;
    totalEl.textContent = total;
  }
  const overflows = () => flow.scrollHeight > content.clientHeight - SAFETY;

  function build() {
    const active = S.filter((s, i) => state.mask & (1 << i)), dropped = [];
    note.textContent = '';
    numberEl.textContent = t('sheet.number', { n: state.n });
    if (!active.length) { flow.innerHTML = `<p class="sheet-empty">${esc(t('sheet.empty'))}</p>`; totalEl.textContent = 0; return; }
    const rows = {}, closed = {};
    active.forEach((s) => { rows[s.id] = 1; });
    render(active, rows);
    while (overflows() && active.length > 1) {   // too many kinds for one page: leave out the last ones
      dropped.unshift(label(active.pop()));
      render(active, rows);
    }
    if (dropped.length) note.textContent = t('sheet.dropped', { list: dropped.join(', ') });
    for (let guard = 0; guard < 200; guard++) {
      const cand = active.filter((s) => !closed[s.id] && s.grow !== false);
      if (!cand.length) break;
      cand.sort((a, b) => rows[a.id] / a.weight - rows[b.id] / b.weight);
      const s = cand[0];
      rows[s.id]++;
      render(active, rows);
      if (overflows()) { rows[s.id]--; closed[s.id] = 1; render(active, rows); }
    }
  }

  function update() {
    S.forEach((s, i) => {
      const on = !!(state.mask & (1 << i));
      chips[i].classList.toggle('selected', on);
      chips[i].setAttribute('aria-pressed', String(on));
    });
    build();
    scale();
    history.replaceState(null, '', `${location.pathname}${location.search}#n=${state.n}&s=${state.mask}`);
  }

  /** A new random mix: the core sections and some others. Tries again (up to 10 times) if the mix does not fit. */
  function mix() {
    const others = S.map((_, i) => i).filter((i) => !(CORE & (1 << i)));
    state.n = newSeed();
    for (let tries = 0; tries < 10; tries++) {
      let m;
      do {
        for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
        const k = xMin + Math.floor(Math.random() * (xMax - xMin + 1));
        m = others.slice(0, k).reduce((acc, i) => acc | (1 << i), CORE);
      } while (m === state.mask && others.length > xMax);
      state.mask = m;
      update();
      if (!note.textContent) break;
    }
  }

  await fontsReady();
  update();
  window.__sheet = { def, state, genTasks };
}
