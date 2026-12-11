/*! TeachMe — shared · start page: the list of subjects · PolyForm Noncommercial 1.0.0 */
import { h, icon } from '../ui/dom.js';
import { loadStrings } from './shell.js';
import { applyTheme, themeControls } from './theme.js';

const LANG = document.documentElement.lang || 'bg';

async function start() {
  applyTheme();
  const [ui, reg] = await Promise.all([loadStrings(LANG), fetch('subjects.json').then((r) => r.json())]);
  const t = (k, v = {}) => String(ui[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
  const grades = (gs) => (gs.length > 1 ? `${gs[0]}–${gs[gs.length - 1]}` : `${gs[0]}`);
  const card = (s) => {
    const body = [icon(s.icon, true), h('h3', {}, s.title[LANG]), h('p', {}, s.text[LANG]),
      h('span', { class: 'md-chip assist' }, s.ready ? t('site.grades', { g: grades(s.grades) }) : t('site.soon'))];
    return s.ready ? h('a', { class: 'md-card filled md-state tile subject', href: s.path }, body)
      : h('div', { class: 'md-card outlined tile subject soon', 'aria-disabled': 'true' }, body);
  };
  document.getElementById('app').append(
    h('header', { class: 'md-top-bar' }, h('h1', { class: 'title' }, t('site.title')), themeControls(t)),
    h('main', { class: 'screen' },
      h('section', { class: 'hero' }, h('h2', {}, t('site.tagline')), h('p', {}, t('site.text'))),
      h('h2', { class: 'section-title' }, t('site.subjects')),
      h('div', { class: 'grid-2' }, reg.subjects.map(card)),
      h('h2', { class: 'section-title' }, t('parent.title')),
      h('a', { class: 'md-card outlined md-state tile subject', href: 'subjects/math/index.html#/guide' },
        icon('auto_stories', true), h('h3', {}, t('site.guide.title')), h('p', {}, t('site.guide.text')))));
}
start();
