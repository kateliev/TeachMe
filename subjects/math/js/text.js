/*! TeachMe — Математика · Bulgarian number + noun agreement and word-problem text · PolyForm Noncommercial 1.0.0 */
// The placeholders are listed at the top of content/problems.yaml.
import { num } from './arith.js';

/** "1 молив", "5 молива", "5 ябълки", "5 ученици". */
export function counted(n, noun) {
  return `${num(n)} ${n === 1 ? noun.sg : noun.count}`;
}

const ONE = { m: 'един', f: 'една', n: 'едно' };
const EACH = { m: 'всеки', f: 'всяка', n: 'всяко' };
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** The form of a noun: sg, pl, kolko (after "колко"), one ("един молив"), One, each ("всяка кутия"). */
export function form(noun, f) {
  switch (f) {
    case 'sg': return noun.sg;
    case 'pl': return noun.pl;
    case 'kolko': return noun.count;
    case 'one': return `${ONE[noun.gender]} ${noun.sg}`;
    case 'One': return cap(`${ONE[noun.gender]} ${noun.sg}`);
    case 'each': return `${EACH[noun.gender]} ${noun.sg}`;
    default: throw new Error(`unknown noun form ${f}`);
  }
}

/**
 * Fill a template string. v: numbers {a, b, …}; nouns {item, cont}; names [{name, g}, …].
 * Throws on an unknown placeholder, so the tests catch every typo.
 */
export function fill(str, v, nouns, names) {
  return str.replace(/\{([^{}]+)\}/g, (_, ph) => {
    let m;
    if (/^[abdekmnpx]$/.test(ph)) { if (v[ph] == null) throw new Error(`no value for ${ph}`); return num(v[ph]); }
    if ((m = /^([abdekmnpx]) (item|cont)$/.exec(ph))) return counted(v[m[1]], nouns[m[2]]);
    if ((m = /^(item|cont):(\w+)$/.exec(ph))) return form(nouns[m[1]], m[2]);
    if ((m = /^N([123])$/.exec(ph))) return names[m[1] - 1].name;
    if ((m = /^N([123]):([^|]+)\|(.+)$/.exec(ph))) return names[m[1] - 1].g === 'f' ? m[3] : m[2];
    if (ph === 'both') return names[0].g === 'f' && names[1].g === 'f' ? 'двете' : 'двамата';
    throw new Error(`unknown placeholder {${ph}}`);
  });
}

/** Money in cents as words: "3 евро и 20 цента", "1 евро", "50 цента". */
export function money(cents, M) {
  const e = Math.floor(cents / 100), c = cents % 100;
  const eu = e ? `${num(e)} ${e === 1 ? M.main.sg : M.main.count}` : '';
  const ce = c ? `${c} ${c === 1 ? M.cent.sg : M.cent.count}` : '';
  return eu && ce ? `${eu} и ${ce}` : eu || ce || `0 ${M.main.count}`;
}

/** A unit after a number: the symbol for lengths and masses, the word for time ("3 часа", "1 седмица"). */
export function withUnit(n, u) {
  if (u.count) return `${num(n)} ${n === 1 ? u.sg : u.count}`;
  return `${num(n)} ${u.symbol}`;
}
