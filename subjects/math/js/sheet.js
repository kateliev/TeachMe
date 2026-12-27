/*! TeachMe — Математика · sheet page: sheet.html?id=<sheet id> · PolyForm Noncommercial 1.0.0 */
import { startSheet } from '../../../shared/js/sheets/sheet.js';
import { loadAll } from '../../../shared/js/core/progress.js';
import { makeSkills } from '../../../shared/js/core/skills.js';
import { makeContent } from './data.js';
import { BASE_TERMS } from './terms.js';
import { registry } from './games/index.js';
import { strings } from './strings.js';
import { SHEETS } from './sheets/index.js';

const LANG = document.documentElement.lang || 'bg';

function storedWeakIds() {
  const all = loadAll();
  const p = all.profiles.find((x) => x.id === all.current) || all.profiles[0];
  const pr = p?.subjects?.math?.progress;
  if (!pr?.skills) return [];
  return Object.entries(pr.skills).filter(([, s]) => s.seen >= 3 && s.wrong / s.seen > 0.3)
    .sort((a, b) => b[1].wrong / b[1].seen - a[1].wrong / a[1].seen).slice(0, 6).map(([id]) => id);
}

async function start() {
  const t = await strings(LANG);
  const params = new URLSearchParams(location.search);
  const id = params.get('id');
  if (id === 'weak') {
    const [{ makeWeakSheet }, curriculum, raw] = await Promise.all([
      import('./sheets/weak.js'),
      fetch('data/curriculum.json').then((r) => r.json()),
      fetch('data/content.json').then((r) => r.json()),
    ]);
    const fromUrl = (params.get('skills') || '').split(',').map((s) => s.trim()).filter(Boolean);
    const skillIds = fromUrl.length ? fromUrl : storedWeakIds();
    const sheet = makeWeakSheet({ skills: makeSkills(curriculum, { baseTerms: BASE_TERMS }), content: makeContent(raw), registry, skillIds });
    await startSheet(sheet, { t, back: { href: 'index.html#/parent', label: t('parent.title') } });
    return;
  }
  const entry = SHEETS.find((s) => s.id === id);
  if (!entry) { location.replace('sheets.html'); return; }
  const mod = await entry.load();
  let sheet = mod.sheet;
  if (!sheet) {   // a sheet made from the curriculum (ranges from the skills' params) and the content (units)
    const [curriculum, raw] = await Promise.all([fetch('data/curriculum.json').then((r) => r.json()), fetch('data/content.json').then((r) => r.json())]);
    sheet = mod.makeSheet({ skills: Object.fromEntries(curriculum.skills.map((s) => [s.id, s])), content: makeContent(raw) });
  }
  await startSheet(sheet, { t, back: { href: 'sheets.html', label: t('sheets.title') } });
}
start();
