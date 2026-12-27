/*! TeachMe — Състезателна математика · the subject module for the shared app shell · PolyForm Noncommercial 1.0.0 */
// See shared/js/app/shell.js for what a subject module provides. This section is not tied to the МОН programme:
// its "curriculum" is our own list of solving methods (programme/grade-3.yaml), built by tools/build.py.
import { makeSkills } from '../../../shared/js/core/skills.js';
import { makeContent } from './data.js';
import { registry } from './games/index.js';

const BASE = new URL('../', import.meta.url);   // subjects/math-contest/
const json = (path) => fetch(new URL(path, BASE)).then((r) => { if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); });

export const subject = {
  id: 'math-contest',
  lang: 'bg',
  base: BASE,
  async load() {
    const [curriculum, content, strings] = await Promise.all([json('data/curriculum.json'), json('data/content.json'), json('i18n/bg/ui.json')]);
    const c = makeContent(content);
    return { curriculum, data: { c }, draft: c.draft, strings };
  },
  makeSkills: (curriculum) => makeSkills(curriculum),
  registry,
  extras: [],
};
