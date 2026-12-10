/*! TeachMe — Математика · the page of printable sheets (sheets.html), by grade · PolyForm Noncommercial 1.0.0 */
import { h, icon } from '../../../shared/js/ui/dom.js';
import { applyTheme, themeControls } from '../../../shared/js/app/theme.js';
import { strings } from './strings.js';
import { SHEETS } from './sheets/index.js';

const LANG = document.documentElement.lang || 'bg';

async function start() {
  applyTheme();
  const t = await strings(LANG);
  document.title = `${t('subject.title')} · ${t('site.title')}`;
  const card = (s) => h('a', { class: 'md-card filled md-state tile subject', href: `sheet.html?id=${s.id}` },
    icon(s.icon, true), h('h3', {}, t(`${s.id}.title`)), h('p', {}, t(`${s.id}.text`)),
    h('span', { class: 'md-chip assist' }, icon('print'), t('sheets.a4')));
  const grades = [...new Set(SHEETS.map((s) => s.grade).filter((g) => g != null))].sort((a, b) => a - b);
  const forAll = SHEETS.filter((s) => s.grade == null);
  const bar = h('header', { class: 'md-top-bar' },
    h('a', { class: 'md-icon-btn md-state', href: 'index.html', 'aria-label': t('sheets.back'), title: t('sheets.back') }, icon('arrow_back')),
    h('h1', { class: 'title' }, t('subject.title')), themeControls(t));
  window.onscroll = () => bar.classList.toggle('scrolled', window.scrollY > 4);
  document.getElementById('app').append(bar,
    h('main', { class: 'screen' },
      h('section', { class: 'hero' }, h('h2', {}, t('sheets.title')), h('p', {}, t('sheets.text'))),
      grades.map((g) => [
        h('h2', { class: 'section-title' }, t('sheets.grade', { g })),
        h('div', { class: 'grid-2' }, SHEETS.filter((s) => s.grade === g).map(card)),
      ]),
      forAll.length ? [h('h2', { class: 'section-title' }, t('sheets.all')), h('div', { class: 'grid-2' }, forAll.map(card))] : null));
}
start();
