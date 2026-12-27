/*! TeachMe — Български език (V–XII клас) · the subject module for the shared app shell · PolyForm Noncommercial 1.0.0 */
// See shared/js/app/shell.js for what a subject module provides.
import { makeSkills } from '../../../shared/js/core/skills.js';
import { makeContent } from './data.js';
import { registry } from './games/index.js';
import { BASE_TERMS } from './terms.js';

const BASE = new URL('../', import.meta.url);   // subjects/bel-high/
const json = (path) => fetch(new URL(path, BASE)).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); });

export const subject = {
  id: 'bel-high',
  lang: 'bg',
  base: BASE,
  async load() {
    const [curriculum, content, strings] = await Promise.all([json('data/curriculum.json'), json('data/content.json'), json('i18n/bg/ui.json')]);
    const c = makeContent(content);
    return { curriculum, data: { c }, draft: c.draft, strings };
  },
  makeSkills: (curriculum) => makeSkills(curriculum, { baseTerms: BASE_TERMS }),
  registry,
  extras: [],
};
