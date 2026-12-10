/*! TeachMe — Математика · interface texts: the shared ones and the subject's · PolyForm Noncommercial 1.0.0 */
import { loadStrings } from '../../../shared/js/app/shell.js';

const json = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); });

/** t(key, vars) over shared/i18n/<lang>/app.json and subjects/math/i18n/<lang>/ui.json (the subject's win). */
export async function strings(lang) {
  const [shared, own] = await Promise.all([loadStrings(lang), json(new URL(`../i18n/${lang}/ui.json`, import.meta.url))]);
  const ui = { ...shared, ...own };
  return (k, v = {}) => String(ui[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
}
