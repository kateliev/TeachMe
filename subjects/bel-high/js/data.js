/*! TeachMe — Български език (гимназия) · content loading and indexes · PolyForm Noncommercial 1.0.0 */
// data/content.json is written by tools/build.py (one key per file in content/). makeContent() is pure, so that the
// Node tests can use it; js/subject.js loads the file.

/** The comma decision at `at` in a sentence: {index of `at` in the text, has a comma before it}. */
export function gapAt(text, at) {
  const re = new RegExp(`(?<=[ ,])${at.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![а-яА-Я])`, 'g');
  const hits = [...text.matchAll(re)].map((m) => m.index);
  if (hits.length !== 1) throw new Error(`gap '${at}' found ${hits.length} times in: ${text}`);
  const i = hits[0];
  return { i, comma: text.slice(0, i).endsWith(', ') };
}

/** The sentence with the comma at a gap set or removed. */
export function setGap(text, at, comma) {
  const g = gapAt(text, at);
  const before = text.slice(0, g.i).replace(/,? $/, '');
  return `${before}${comma ? ', ' : ' '}${text.slice(g.i)}`;
}

export function makeContent(raw) {
  const rules = new Map((raw.punctuation?.rules || []).map((r) => [r.id, r]));
  const complex = raw.sentences?.sentences || [];
  const simple = raw.simple?.sentences || [];
  const hasRule = (s, ids) => s.gaps.some((g) => ids.includes(g.rule));
  return {
    raw,
    draft: !!raw.meta?.draft,
    rules,
    complex,
    simple,
    compound: complex.filter((s) => s.kind === 'compound'),
    subordinate: complex.filter((s) => s.kind === 'complex'),
    mixed: complex.filter((s) => s.kind === 'mixed'),
    hasRule,
    norms: raw.norms || {},
    styles: raw.styles || {},
    figures: raw.figures || {},
    lexis: raw.lexis || {},
    phrases: raw.phrases || {},
    etiquette: raw.etiquette || {},
  };
}
