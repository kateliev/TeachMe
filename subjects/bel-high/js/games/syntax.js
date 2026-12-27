/*! TeachMe — Български език (V–XII клас) · sentence games: kind of sentence, kind of clause, conjunctions, sorting · PolyForm Noncommercial 1.0.0 */
import { choice, pickFree } from './util.js';
import { PUNCT } from './commas.js';

export const KIND = { compound: 'сложно съчинено', complex: 'сложно съставно', mixed: 'сложно смесено' };
export const LINK = { asyndetic: 'безсъюзна', copulative: 'съединителна', adversative: 'противопоставителна', disjunctive: 'разделителна' };
export const SUB = { subject: 'подложно', object: 'допълнително', relative: 'определително', adverbial: 'обстоятелствено' };
export const ADV = {
  time: 'за време', place: 'за място', manner: 'за начин', cause: 'за причина', purpose: 'за цел',
  condition: 'за условие', concession: 'за отстъпване', consequence: 'за следствие', quantity: 'за количество и степен',
};
/** Conjunctions that lead one kind of adverbial clause only („като“ leads several and is left out). */
export const CONJ = {
  time: ['когато', 'щом', 'докато', 'след като', 'преди да', 'откакто'],
  place: ['където', 'накъдето', 'откъдето', 'докъдето'],
  manner: ['както', 'сякаш', 'като че ли', 'без да'],
  cause: ['защото', 'понеже', 'тъй като'],
  purpose: ['за да', 'та да'],
  condition: ['ако', 'в случай че', 'при условие че'],
  concession: ['макар че', 'въпреки че', 'макар и да'],
  consequence: ['така че'],
};

const subName = (x) => (x.type === 'adverbial' ? `${SUB.adverbial} ${ADV[x.adv]}` : SUB[x.type]);
const withSub = (pool, f = () => true) => pool.filter((s) => (s.sub || []).some(f));

/** The link between the clauses of a compound sentence. */
function linkItem(ctx) {
  const s = pickFree(ctx, ctx.c.compound);
  if (!s) return null;
  const right = LINK[s.link];
  return choice(ctx.rng, right, Object.values(LINK).filter((x) => x !== right), {
    question: 'Каква е връзката между простите изречения?', display: s.text,
    key: `skind:link:${s.id}`, words: [s.id], terms: ctx.skill.terms, explain: `${s.text} — ${right} връзка.`,
  });
}

/** Вид изречение: the kind of a complex sentence, or the link of a compound one. */
export const skind = {
  id: 'skind',
  title: 'Вид изречение',
  icon: 'account_tree',
  modes: {
    'g6.syn.compound': linkItem,
    'g8.syn.compound': linkItem,
    'g8.syn.complex_kinds': (ctx) => {
      const s = pickFree(ctx, [...ctx.c.compound, ...ctx.c.subordinate]);
      if (!s) return null;
      const right = KIND[s.kind];
      return choice(ctx.rng, right, [KIND.compound, KIND.complex].filter((x) => x !== right), {
        question: 'Какво е изречението?', display: s.text,
        key: `skind:kind:${s.id}`, words: [s.id], terms: ctx.skill.terms,
        explain: s.kind === 'compound' ? 'Простите изречения са равноправни — никое не зависи от другото.'
          : 'Едното изречение зависи от другото и отговаря на въпрос от него.',
      });
    },
    'g8.punct.mixed': (ctx) => {
      const s = pickFree(ctx, ctx.c.complex);
      if (!s) return null;
      const right = KIND[s.kind];
      return choice(ctx.rng, right, Object.values(KIND).filter((x) => x !== right), {
        question: 'Какво е изречението?', display: s.text,
        key: `skind:all:${s.id}`, words: [s.id], terms: ctx.skill.terms,
        explain: { compound: 'Само равноправни изречения.', complex: 'Главно и подчинено, без равноправна връзка.', mixed: 'Има и равноправна, и подчинителна връзка.' }[s.kind],
      });
    },
  },
};

function subItem(ctx, pool, { adverbOnly = false } = {}) {
  const s = pickFree(ctx, adverbOnly ? withSub(pool, (x) => x.type === 'adverbial') : withSub(pool));
  if (!s) return null;
  const subs = s.sub.filter((x) => !adverbOnly || x.type === 'adverbial');
  const x = ctx.rng.pick(subs);
  if (adverbOnly) {
    const right = ADV[x.adv];
    const wrongs = ctx.rng.sample(Object.values(ADV).filter((v) => v !== right), 3);
    return choice(ctx.rng, right, wrongs, {
      question: 'Какво е подчертаното обстоятелствено изречение?', display: s.text, highlight: x.text,
      key: `ssub:adv:${s.id}:${x.text}`, words: [s.id], terms: ctx.skill.terms, explain: `„${x.text}“ — подчинено обстоятелствено ${right}.`,
    });
  }
  const right = SUB[x.type];
  return choice(ctx.rng, right, Object.values(SUB).filter((v) => v !== right), {
    question: 'Какво е подчертаното подчинено изречение?', display: s.text, highlight: x.text,
    key: `ssub:${s.id}:${x.text}`, words: [s.id], terms: ctx.skill.terms, explain: `„${x.text}“ — подчинено ${subName(x)}.`,
  });
}

/** Подчиненото: the kind of the underlined subordinate clause. */
export const ssub = {
  id: 'ssub',
  title: 'Подчиненото',
  icon: 'format_underlined',
  modes: {
    'g8.syn.complex_kinds': (ctx) => subItem(ctx, ctx.c.subordinate),
    'g8.syn.adverbial': (ctx) => subItem(ctx, ctx.c.subordinate, { adverbOnly: true }),
    'g8.punct.relative': (ctx) => subItem(ctx, PUNCT['g8.punct.relative'].pool(ctx.c)),
    'g8.punct.object': (ctx) => subItem(ctx, PUNCT['g8.punct.object'].pool(ctx.c)),
    'g8.punct.subject': (ctx) => subItem(ctx, PUNCT['g8.punct.subject'].pool(ctx.c)),
    'g8.punct.adverbial': (ctx) => subItem(ctx, PUNCT['g8.punct.adverbial'].pool(ctx.c), { adverbOnly: true }),
    'g8.punct.mixed': (ctx) => subItem(ctx, ctx.c.mixed),
  },
};

/** Съюзите: which conjunction leads a given kind of adverbial clause, or what a conjunction leads. */
export const sconj = {
  id: 'sconj',
  title: 'Съюзите',
  icon: 'link',
  modes: {
    'g8.syn.adverbial': (ctx) => {
      const kinds = Object.keys(CONJ);
      const k = ctx.rng.pick(kinds);
      const right = ctx.rng.pick(CONJ[k]);
      if (ctx.rng.chance(0.5)) {
        const wrongs = ctx.rng.sample(kinds.filter((x) => x !== k), 3).map((x) => ctx.rng.pick(CONJ[x]));
        return choice(ctx.rng, right, wrongs, {
          question: `Кой съюз води подчинено обстоятелствено изречение ${ADV[k]}?`,
          key: `sconj:${k}:${right}`, words: [], terms: ctx.skill.terms, explain: `${ADV[k]}: ${CONJ[k].join(', ')}.`,
        });
      }
      const wrongs = ctx.rng.sample(kinds.filter((x) => x !== k), 3).map((x) => ADV[x]);
      return choice(ctx.rng, ADV[k], wrongs, {
        question: 'Какво подчинено обстоятелствено изречение води съюзът?', display: right,
        key: `sconj:r:${right}`, words: [], terms: ctx.skill.terms, explain: `„${right}“ — ${ADV[k]}.`,
      });
    },
  },
};

/** Подреди: sort sentences (or their underlined clauses) by kind. */
function sortItem(ctx, pool, keyOf, nameOf, { per = 2, nBins = 3, hl = false, question }) {
  const groups = new Map();
  for (const s of ctx.rng.shuffle(pool.filter((s) => !ctx.used?.has(s.id)))) {
    const subs = hl ? s.sub || [] : [null];
    const x = hl ? ctx.rng.pick(subs) : null;
    if (hl && !x) continue;
    const k = keyOf(s, x);
    if (!k) continue;
    if (!groups.has(k)) groups.set(k, []);
    if (groups.get(k).length < per) groups.get(k).push({ s, x });
  }
  const full = [...groups.entries()].filter(([, v]) => v.length === per);
  if (full.length < 2) return null;
  const chosen = ctx.rng.sample(full, Math.min(nBins, full.length));
  const bins = chosen.map(([k]) => nameOf(k));
  const cards = ctx.rng.shuffle(chosen.flatMap(([, v], bi) => v.map(({ s, x }) => ({ text: s.text, bin: bi, hl: x?.text }))));
  const ids = cards.map((c) => c.text);
  return { kind: 'sort', question, bins, cards, key: `ssort:${ids.join('|')}`, words: chosen.flatMap(([, v]) => v.map(({ s }) => s.id)), terms: ctx.skill.terms,
    explain: chosen.map(([k, v]) => `${nameOf(k)}: ${v.map(({ s, x }) => (x ? `„${x.text}“` : s.text)).join('; ')}`).join(' ') };
}

export const ssort = {
  id: 'ssort',
  title: 'Подреди',
  icon: 'view_column',
  modes: {
    'g8.syn.complex_kinds': (ctx) => sortItem(ctx, ctx.c.subordinate, (s, x) => x.type, (k) => SUB[k],
      { hl: true, question: 'Подреди изреченията според подчертаното подчинено изречение.' }),
    'g8.syn.adverbial': (ctx) => sortItem(ctx, withSub(ctx.c.subordinate, (x) => x.type === 'adverbial'), (s, x) => (x.type === 'adverbial' ? x.adv : null), (k) => ADV[k],
      { hl: true, question: 'Подреди изреченията според вида на подчертаното обстоятелствено изречение.' }),
    'g8.punct.mixed': (ctx) => sortItem(ctx, ctx.c.complex, (s) => s.kind, (k) => KIND[k],
      { question: 'Подреди изреченията по вид.' }),
  },
};
