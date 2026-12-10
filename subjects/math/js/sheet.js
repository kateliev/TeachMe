/*! TeachMe — Математика · sheet page: sheet.html?id=<sheet id> · PolyForm Noncommercial 1.0.0 */
import { startSheet } from '../../../shared/js/sheets/sheet.js';
import { strings } from './strings.js';
import { SHEETS } from './sheets/index.js';

const LANG = document.documentElement.lang || 'bg';

async function start() {
  const t = await strings(LANG);
  const entry = SHEETS.find((s) => s.id === new URLSearchParams(location.search).get('id'));
  if (!entry) { location.replace('sheets.html'); return; }
  const { sheet } = await entry.load();
  await startSheet(sheet, { t, back: { href: 'sheets.html', label: t('sheets.title') } });
}
start();
