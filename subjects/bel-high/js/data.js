/*! TeachMe — Български език (V–XII клас) · content loading and indexes · PolyForm Noncommercial 1.0.0 */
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

/** The four forms m, f, n, pl of a participle: one word (писал → писала, писало, писали) or the list as written. */
export const forms4 = (x) => (Array.isArray(x) ? x : x ? [x, `${x}а`, `${x}о`, `${x}и`] : null);
/** A word as it stands in a sentence, without the punctuation around it. */
export const bare = (w) => w.replace(/^[„"(]+|[.,!?;:“")]+$/g, '');
/** "б[я]л" → {before: "б", letter: "я", after: "л", word: "бял"} */
export function vowelSlot(s) {
  const m = /^(.*)\[(.)\](.*)$/.exec(s);
  return m ? { before: m[1], letter: m[2], after: m[3], word: m[1] + m[2] + m[3] } : null;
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
    // grade VI
    pronouns: { words: raw.pronouns?.words || [], sentences: raw.pronouns?.sentences || [], forms: raw.pronouns?.forms || [] },
    ya: { pairs: raw.ya?.pairs || [], exceptions: raw.ya?.exceptions || [] },
    verbs: {
      impf: (raw.verbs?.imperfective || []).map((v) => ({ ...v, past: forms4(v.past) })),
      perf: (raw.verbs?.perfective || []).map((v) => ({ ...v, past: forms4(v.past), pass: forms4(v.pass) })),
      contexts: raw.verbs?.contexts || [],
    },
    wordclass: { words: raw.wordclass?.words || [], sentences: raw.wordclass?.sentences || [], spelling: raw.wordclass?.spelling || [] },
    science: { passages: raw.science?.passages || [], fragments: raw.science?.fragments || [], terms: raw.science?.terms || [] },
    // grade V (content/g5_*.yaml)
    g5: {
      situations: raw.g5_comm?.situations || [], lines: raw.g5_comm?.lines || [], etiquette: raw.g5_comm?.etiquette || [], stress: raw.g5_comm?.stress || [],
      texts: raw.g5_text?.texts || [],
      gram: raw.g5_lexis?.gram || [], lex: raw.g5_lexis?.lex || [], poly: raw.g5_lexis?.poly || [], figurative: raw.g5_lexis?.figurative || [],
      homonyms: raw.g5_lexis?.homonyms || [], synonyms: raw.g5_lexis?.synonyms || [], antonyms: raw.g5_lexis?.antonyms || [],
      words: raw.g5_morph?.words || [], families: raw.g5_morph?.families || [], border: raw.g5_morph?.border || [], vowels: raw.g5_morph?.vowels || [],
      clusters: raw.g5_morph?.clusters || [], moving: raw.g5_morph?.moving || [], dropping: raw.g5_morph?.dropping || [],
      posWords: raw.g5_words?.words || [], sentences: raw.g5_words?.sentences || [], advSpelling: raw.g5_words?.adv_spelling || [], prepForms: raw.g5_words?.prep_forms || [],
      pronSentences: raw.g5_pron?.sentences || [], pronForms: raw.g5_pron?.forms || [],
      verbs: raw.g5_verbs?.verbs || [], contexts: raw.g5_verbs?.contexts || [],
      synSentences: raw.g5_syntax?.sentences || [], articles: raw.g5_syntax?.articles || [],
    },
    homogeneous: simple.filter((s) => s.part === 'homogeneous'),
    interjections: simple.filter((s) => s.part === 'interjection'),
  };
}
