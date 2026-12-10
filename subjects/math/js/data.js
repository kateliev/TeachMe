/*! TeachMe — Математика · data loading and indexes · PolyForm Noncommercial 1.0.0 */
// data/content.json is written by tools/build.py. makeContent() is pure so that Node tests can use it.

export function makeContent(raw) {
  const units = raw.units.units || [];
  return {
    raw,
    draft: !!raw.meta?.draft,
    nouns: raw.nouns,
    names: raw.names,
    templates: raw.templates,
    units,
    unit: Object.fromEntries(units.map((u) => [u.id, u])),
    conversions: raw.units.conversions || [],
    months: raw.units.months || [],
    weekdays: raw.units.weekdays || [],
    money: raw.money,
    mistakes: raw.mistakes || {},
  };
}
