/*! TeachMe — Математика · the printable sheets of the subject · PolyForm Noncommercial 1.0.0 */
// One entry per sheet: its texts are `<id>.*` in i18n/<lang>/ui.json, its module exports `sheet` (see shared/js/sheets/sheet.js)
// or makeSheet({skills, content}) when its numbers come from the skills' params (sheet.js then loads the data).
export const SHEETS = [
  { id: 'g3-calc', grade: 3, icon: 'calculate', load: () => import('./g3-calc.js') },
  { id: 'g3-geo', grade: 3, icon: 'square_foot', load: () => import('./g3-geo.js') },
  { id: 'g4-calc', grade: 4, icon: 'calculate', load: () => import('./g4-calc.js') },
  { id: 'logic', grade: null, icon: 'extension', load: () => import('./logic.js') },   // for every grade
];
