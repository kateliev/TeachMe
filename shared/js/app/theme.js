/*! TeachMe — shared · light/dark mode and colour palette: stored choice, system default, top-bar controls · PolyForm Noncommercial 1.0.0 */
// The mode is 'auto' (follow the system), 'light' or 'dark'; it goes to <html data-theme>, none for 'auto'.
// The palette is one of PALETTES; it goes to <html data-palette>, none for the default. The colours are in m3.css.
import { h, icon } from '../ui/dom.js';

export const PALETTES = ['autumn', 'teal', 'berry', 'sky'];   // the first is the default
const MODE_KEY = 'teachme.theme';
const PALETTE_KEY = 'teachme.palette';
const dark = typeof matchMedia === 'function' ? matchMedia('(prefers-color-scheme: dark)') : null;

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } };

export const getMode = () => (['light', 'dark'].includes(read(MODE_KEY)) ? read(MODE_KEY) : 'auto');
export const getPalette = () => (PALETTES.includes(read(PALETTE_KEY)) ? read(PALETTE_KEY) : PALETTES[0]);
const systemMode = () => (dark?.matches ? 'dark' : 'light');
/** The mode on screen now: the stored one, or the system's. */
export const effectiveMode = () => (getMode() === 'auto' ? systemMode() : getMode());

let watching = false;
export function applyTheme() {
  const el = document.documentElement, mode = getMode(), pal = getPalette();
  if (mode === 'auto') delete el.dataset.theme; else el.dataset.theme = mode;
  if (pal === PALETTES[0]) delete el.dataset.palette; else el.dataset.palette = pal;
  if (!watching) {
    dark?.addEventListener('change', sync);
    // paper is white: print always in the light colours, then go back to the mode on screen
    window.addEventListener('beforeprint', () => { el.dataset.theme = 'light'; });
    window.addEventListener('afterprint', () => applyTheme());
    watching = true;
  }
  sync();
}

export function setMode(mode) { write(MODE_KEY, mode === 'auto' ? null : mode); applyTheme(); }
export function setPalette(pal) { write(PALETTE_KEY, pal === PALETTES[0] ? null : pal); applyTheme(); }

/** Swap light and dark. Landing on the system's own mode goes back to 'auto', so the page follows the system again. */
export function toggleMode() {
  const next = effectiveMode() === 'dark' ? 'light' : 'dark';
  setMode(next === systemMode() ? 'auto' : next);
}

/** Bring every control on the page in line with the stored choice. */
function sync() {
  const mode = effectiveMode(), pal = getPalette();
  for (const b of document.querySelectorAll('[data-mode-toggle]')) {
    b.querySelector('.md-icon').textContent = mode === 'dark' ? 'light_mode' : 'dark_mode';
    b.setAttribute('aria-label', b.dataset[mode === 'dark' ? 'toLight' : 'toDark']);
    b.title = b.getAttribute('aria-label');
  }
  for (const b of document.querySelectorAll('[data-mode-choice]')) b.setAttribute('aria-pressed', String(b.dataset.modeChoice === getMode()));
  for (const b of document.querySelectorAll('.swatch[data-palette]')) b.setAttribute('aria-pressed', String(b.dataset.palette === pal));
  for (const b of document.querySelectorAll('.palette-btn')) b.dataset.palette = pal;
}

/**
 * The top-bar controls: a light/dark button and the palette swatches. On narrow screens the swatches fold into
 * one button that opens them as a small menu. t(key) gives the interface texts (theme.*, palette.*).
 */
export function themeControls(t) {
  const box = h('div', { class: 'appearance' });
  const close = () => { box.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
  const onOutside = (e) => { if (!box.contains(e.target)) { close(); document.removeEventListener('pointerdown', onOutside); } };
  const toggle = h('button', { class: 'md-icon-btn tonal md-state mode-toggle', 'data-mode-toggle': '',
    'data-to-dark': t('theme.toDark'), 'data-to-light': t('theme.toLight'), onclick: toggleMode }, icon('dark_mode'));
  const menuBtn = h('button', { class: 'md-icon-btn md-state palette-btn', 'aria-label': t('palette.label'), title: t('palette.label'),
    'aria-expanded': 'false', onclick: () => {
      const open = box.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      if (open) { document.addEventListener('pointerdown', onOutside); box.querySelector('.swatch[aria-pressed="true"]')?.focus(); }
    } }, h('span', { class: 'swatch-dot', 'aria-hidden': 'true' }));
  const swatches = h('div', { class: 'swatches', role: 'group', 'aria-label': t('palette.label'),
    onkeydown: (e) => { if (e.key === 'Escape' && box.classList.contains('open')) { close(); menuBtn.focus(); } } },
  PALETTES.map((p) => h('button', { class: 'swatch md-state', 'data-palette': p, 'aria-label': t(`palette.${p}`), title: t(`palette.${p}`),
    onclick: () => { setPalette(p); close(); } }, icon('check'))));
  box.append(toggle, menuBtn, swatches);
  queueMicrotask(sync);   // the controls are in the page by then
  return box;
}

/** The three-way choice (auto, light, dark) for a settings page. labels: {auto, light, dark}. */
export function modeChoice(labels) {
  return h('div', { class: 'md-segmented', role: 'group' }, ['auto', 'light', 'dark'].map((m) =>
    h('button', { 'data-mode-choice': m, 'aria-pressed': String(getMode() === m), onclick: () => setMode(m) }, labels[m])));
}
