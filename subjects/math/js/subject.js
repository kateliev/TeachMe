/*! TeachMe — Математика · the subject module for the shared app shell · PolyForm Noncommercial 1.0.0 */
// See shared/js/app/shell.js for what a subject module provides.
import { makeSkills } from '../../../shared/js/core/skills.js';
import { makeContent } from './data.js';
import { registry } from './games/index.js';
import { BASE_TERMS } from './terms.js';
import { nerdle, numberOfDay } from './daily.js';
import { sudoku, inequalities, pyramidOfDay, race } from './extras.js';

const BASE = new URL('../', import.meta.url);   // subjects/math/
const json = (path) => fetch(new URL(path, BASE)).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); });

/** The printable sheets live on their own page. */
const sheets = {
  id: 'sheets', icon: 'print', title: 'home.sheets', text: 'home.sheets.text',
  view() { location.href = new URL('sheets.html', BASE).href; },
};

export const subject = {
  id: 'math',
  lang: 'bg',
  async load() {
    const [curriculum, raw, strings] = await Promise.all([json('data/curriculum.json'), json('data/content.json'), json('i18n/bg/ui.json')]);
    const content = makeContent(raw);
    return { curriculum, data: { content }, draft: content.draft, strings };
  },
  makeSkills: (curriculum) => makeSkills(curriculum, { baseTerms: BASE_TERMS }),
  registry,
  extras: [nerdle, numberOfDay, pyramidOfDay, sudoku, inequalities, race, sheets],
  weakSheetHref: (ids) => `${new URL('sheet.html', BASE).href}?id=weak&skills=${encodeURIComponent(ids.slice(0, 6).join(','))}`,
  guide: {
    url: new URL('../../documentation/2026-12-10-kak-decata-uchat-matematika.md', BASE).href,
    title: 'guide.title',
    text: 'guide.text',
  },
};
