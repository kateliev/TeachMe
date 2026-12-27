/*! TeachMe — Български език (V–XII клас) · grade V games: communication, text, lexis, morphemes, word classes, pronouns, verbs, sentence parts · PolyForm Noncommercial 1.0.0 */
// Item texts come from content/g5_*.yaml and the frames below. A game names only the terms the child has: e.g. the
// tense game offers "минало несвършено време" only once that skill is open (ctx.skills.closure).
// Games with the id of a grade-VI game (find, wsort, spell, tf6, whunt, pform, vform, vtense, vctx, tkind) are merged
// with it in games/index.js.
import { choice, pickFree, uniq, cap } from './util.js';
import { bare } from '../data.js';
import { kindChoice, kindSort, kindTF } from './grade6.js';

const knows = (ctx, id) => ctx.skills.closure(ctx.skill.id).has(id);
const tf = (ctx, question, display, ok, extra = {}) => choice(ctx.rng, ok ? 'Вярно' : 'Невярно', [ok ? 'Невярно' : 'Вярно'], { question, display, ...extra });
const sortItem = (ctx, question, bins, cards, explain, key, words = []) => {
  if (new Set(cards.map((c) => c.text)).size !== cards.length || bins.some((b, i) => !cards.some((c) => c.bin === i))) return null;
  return { kind: 'sort', question, bins, cards: ctx.rng.shuffle(cards), explain, key, words };
};
const orderItem = (ctx, question, answer, explain, key, extra = {}) => {
  if (new Set(answer).size !== answer.length) return null;
  return { kind: 'order', question, items: ctx.rng.shuffle(answer.slice()), answer, key, explain, ...extra };
};
const tapItem = (question, text, want, key, explain, words = []) => (want.length ? { kind: 'tapword', layout: 'sentence', question, tokens: text.split(' '), wrong: want, key, explain, words } : null);
const indicesOf = (text, words) => text.split(' ').map((t, i) => (words.includes(bare(t)) ? i : -1)).filter((i) => i >= 0);
function huntItem(ctx, question, lines, key, explain) {
  if (lines.length < 3 || new Set(lines.map((l) => l.text)).size !== lines.length) return null;
  const bad = ctx.rng.chance(0.75) ? ctx.rng.int(lines.length) : -1;
  if (bad >= 0 && !lines[bad].wrong) return null;
  const tokens = lines.map((l, i) => (i === bad ? l.wrong : l.text));
  if (new Set(tokens).size !== tokens.length) return null;
  return { kind: 'tapword', layout: 'list', single: true, allowNone: true, question, tokens, wrong: bad >= 0 ? [bad] : [], fixes: bad >= 0 ? { [bad]: lines[bad].text } : {},
    key: `${key}:${tokens.join('|')}`, explain: bad >= 0 ? `Правилно е: ${lines[bad].text}. ${explain}` : `Всичко е правилно. ${explain}` };
}
const G = (ctx) => ctx.c.g5 || {};

// =====================================================================================================================
// 1.–2. Общуване
// =====================================================================================================================
const FIELD = { goal: 'целта на общуването', subject: 'предметът на общуването (за какво се говори)', who: 'участниците', where: 'условията (къде и как се общува)' };
const FIELD_Q = { goal: 'Каква е целта на общуването?', subject: 'За какво се говори (предметът на общуването)?', who: 'Кои са участниците?', where: 'Какви са условията (къде и как)?' };
function situChoice(ctx) {
  const all = G(ctx).situations, s = pickFree(ctx, all);
  if (!s) return null;
  const f = ctx.rng.pick(Object.keys(FIELD)), wrongs = uniq(all.filter((x) => x[f] !== s[f]).map((x) => x[f]));
  return choice(ctx.rng, s[f], ctx.rng.sample(wrongs, 3), { question: FIELD_Q[f], display: s.text, key: `sit:${s.id}:${f}`, words: [s.id], optionStyle: 'sentence',
    explain: `Речевата ситуация: цел — ${s.goal}; предмет — ${s.subject}; участници — ${s.who}; условия — ${s.where}.` });
}
function situTF(ctx) {
  const all = G(ctx).situations, s = ctx.rng.pick(all), f = ctx.rng.pick(Object.keys(FIELD)), ok = ctx.rng.chance(0.5);
  const shown = ok ? s[f] : ctx.rng.pick(all.filter((x) => x[f] !== s[f]))[f];
  return tf(ctx, `Вярно ли е, че ${FIELD[f]} ${f === 'who' || f === 'where' ? 'са' : 'е'}: ${shown}?`, s.text, ok, { key: `sitf:${s.id}:${f}:${shown}`, explain: `${cap(FIELD[f])}: ${s[f]}.` });
}
function situSort(ctx) {
  const s = pickFree(ctx, G(ctx).situations);
  if (!s) return null;
  const keys = ['goal', 'who', 'where'];
  return sortItem(ctx, `„${s.text}“ Подреди: какво е всяко?`, ['цел', 'участници', 'условия'], keys.map((k, i) => ({ text: s[k], bin: i })),
    'Целта — защо общуваме; участниците — кой с кого; условията — къде, кога, как.', `sits:${s.id}`, [s.id]);
}
const OFF = (o) => (o ? 'официално общуване' : 'неофициално общуване');
function offSort(ctx) {
  const L = G(ctx).lines, cards = [...ctx.rng.sample(L.filter((x) => x.official), 3), ...ctx.rng.sample(L.filter((x) => !x.official), 3)].map((x) => ({ text: x.text, bin: x.official ? 0 : 1 }));
  return sortItem(ctx, 'Подреди изреченията.', [OFF(true), OFF(false)], cards, 'Официално: „Вие“, учтиви формули, подбрани думи. Неофициално: „ти“, разговорни думи.', `offs:${cards.map((c) => c.text).sort()}`);
}
function offChoice(ctx) {
  const x = pickFree(ctx, G(ctx).lines);
  if (!x) return null;
  return choice(ctx.rng, OFF(x.official), [OFF(!x.official)], { question: 'Какво е общуването?', display: x.text, key: `offc:${x.id}`, words: [x.id],
    explain: x.official ? 'Учтиво обръщение, „Вие“, подбрани думи — официално общуване.' : 'Обръщение на „ти“, разговорни думи — неофициално общуване.' });
}
function offTF(ctx) {
  const x = ctx.rng.pick(G(ctx).lines), ok = ctx.rng.chance(0.5), shown = ok ? x.official : !x.official;
  return tf(ctx, `Вярно ли е, че това е ${OFF(shown)}?`, x.text, ok, { key: `offt:${x.id}:${shown}`, explain: `Това е ${OFF(x.official)}.` });
}
function etiqChoice(ctx) {
  const e = pickFree(ctx, G(ctx).etiquette);
  if (!e) return null;
  return choice(ctx.rng, e.right, e.wrong, { question: `Кое е уместно? (${e.act} — към ${e.to})`, key: `etq:${e.id}`, words: [e.id], optionStyle: 'sentence',
    explain: `${e.official ? 'Официално общуване: учтиви формули, „Вие“.' : 'Неофициално общуване: на „ти“, но пак учтиво.'} Уместно е: „${e.right}“` });
}
function etiqHunt(ctx) {
  const es = ctx.rng.sample(G(ctx).etiquette, 4);
  return huntItem(ctx, 'Коя реплика не е уместна? Докосни я (или избери „няма грешка“).', es.map((e) => ({ text: `${cap(e.act)} — към ${e.to}: „${e.right}“`, wrong: `${cap(e.act)} — към ${e.to}: „${e.wrong[0]}“` })),
    'etqh', 'Речевият етикет зависи от това към кого се обръщаме.');
}
function etiqSort(ctx) {
  const E = G(ctx).etiquette, cards = [...ctx.rng.sample(E.filter((e) => e.official), 3), ...ctx.rng.sample(E.filter((e) => !e.official), 2)].map((e) => ({ text: e.right, bin: e.official ? 0 : 1 }));
  return sortItem(ctx, 'Подреди формулите на речевия етикет.', [OFF(true), OFF(false)], cards, 'Официално — „Вие“, „Уважаеми …“, „Благодаря Ви“. Неофициално — „ти“, „Здрасти“, „Чао“.', `etqs:${cards.map((c) => c.text).sort()}`);
}
function stressAsk(ctx) {
  const s = pickFree(ctx, G(ctx).stress);
  if (!s) return null;
  return { s, a: ctx.rng.pick(s.ask) };
}
function stressChoice(ctx) {
  const x = stressAsk(ctx);
  if (!x) return null;
  const others = uniq(x.s.ask.map((a) => a.word).filter((w) => w !== x.a.word));
  return choice(ctx.rng, x.a.word, others.slice(0, 3), { question: `Отговаряме на въпроса „${x.a.q}“. Коя дума е с логическо ударение?`, display: x.s.text, key: `str:${x.s.id}:${x.a.word}`, words: [x.s.id],
    explain: `Най-важна за отговора е думата „${x.a.word}“ — тя носи логическото ударение.` });
}
function stressTap(ctx) {
  const x = stressAsk(ctx);
  return x && tapItem(`Отговорът на въпроса „${x.a.q}“. Докосни думата с логическо ударение.`, x.s.text, indicesOf(x.s.text, [x.a.word]), `strt:${x.s.id}:${x.a.word}`,
    `Логическото ударение е върху „${x.a.word}“.`, [x.s.id]);
}
function stressTF(ctx) {
  const s = ctx.rng.pick(G(ctx).stress), a = ctx.rng.pick(s.ask), ok = ctx.rng.chance(0.5), w = ok ? a.word : ctx.rng.pick(s.ask.filter((b) => b.word !== a.word)).word;
  return tf(ctx, `На въпроса „${a.q}“ логическото ударение е върху „${w}“. Вярно ли е?`, s.text, ok, { key: `strf:${s.id}:${a.word}:${w}`, explain: `Логическото ударение е върху „${a.word}“.` });
}

// =====================================================================================================================
// 3.–4. Текст
// =====================================================================================================================
const textOf = (t) => t.paragraphs.map((p) => p.text).join('\n\n');
function titleChoice(ctx) {
  const t = pickFree(ctx, G(ctx).texts);
  if (!t) return null;
  return choice(ctx.rng, t.title, t.wrong_titles, { question: 'Коя е темата на текста? Избери заглавие.', display: textOf(t), key: `ttl:${t.id}`, words: [t.id],
    explain: `Темата е „${t.title}“. Подтемите: ${t.paragraphs.map((p) => p.plan.toLowerCase()).join('; ')}.` });
}
function keyTap(ctx) {
  const t = pickFree(ctx, G(ctx).texts);
  if (!t) return null;
  const p = ctx.rng.pick(t.paragraphs);
  return tapItem(`Подтема „${p.plan}“. Докосни ключовите думи.`, p.text, indicesOf(p.text, p.keys), `key:${t.id}:${p.plan}`, `Ключови думи: ${p.keys.join(', ')}.`, [t.id]);
}
function keySort(ctx) {
  const t = pickFree(ctx, G(ctx).texts);
  if (!t) return null;
  const cards = t.paragraphs.flatMap((p, i) => p.keys.map((k) => ({ text: k, bin: i })));
  return sortItem(ctx, `Текстът „${t.title}“. Към коя подтема е всяка ключова дума?`, t.paragraphs.map((p) => p.plan), cards, 'Ключовите думи на абзаца показват неговата подтема.', `keys:${t.id}`, [t.id]);
}
function planOrder(ctx) {
  const t = pickFree(ctx, G(ctx).texts);
  if (!t) return null;
  return orderItem(ctx, 'Подреди плана на текста.', t.paragraphs.map((p) => p.plan), 'Точките на плана следват абзаците на текста.', `pln:${t.id}`, { display: textOf(t), words: [t.id] });
}
function planMissing(ctx) {
  const all = G(ctx).texts, t = pickFree(ctx, all);
  if (!t) return null;
  const i = ctx.rng.int(t.paragraphs.length), plan = t.paragraphs.map((p, j) => `${j + 1}. ${j === i ? '…' : p.plan}`).join('  ');
  const wrongs = ctx.rng.sample(all.filter((x) => x.id !== t.id).flatMap((x) => x.paragraphs.map((p) => p.plan)), 2);
  return choice(ctx.rng, t.paragraphs[i].plan, wrongs, { question: `Коя точка липсва в плана? ${plan}`, display: textOf(t), key: `plm:${t.id}:${i}`, words: [t.id],
    explain: `Точка ${i + 1} е „${t.paragraphs[i].plan}“ — подтемата на абзац ${i + 1}.` });
}
function planTF(ctx) {
  const all = G(ctx).texts, t = ctx.rng.pick(all), i = ctx.rng.int(t.paragraphs.length), ok = ctx.rng.chance(0.5);
  const shown = ok ? t.paragraphs[i].plan : ctx.rng.pick(t.paragraphs.filter((_, j) => j !== i)).plan;
  return tf(ctx, `Вярно ли е, че точка ${i + 1} от плана на текста е „${shown}“?`, textOf(t), ok, { key: `plt:${t.id}:${i}:${shown}`, explain: `Точка ${i + 1}: „${t.paragraphs[i].plan}“.` });
}

// =====================================================================================================================
// 5.–6. Лексика
// =====================================================================================================================
function lexChoice(ctx) {
  const x = pickFree(ctx, G(ctx).lex);
  if (!x) return null;
  return choice(ctx.rng, x.right, x.wrong, { question: `Какво е речниковото значение на думата „${x.word}“?`, key: `lex:${x.id}`, words: [x.id], optionStyle: 'sentence', explain: `„${x.word}“ — ${x.right}.` });
}
function gramChoice(ctx) {
  const x = pickFree(ctx, G(ctx).gram);
  if (!x) return null;
  return choice(ctx.rng, x.right, x.wrong, { question: `Какво е граматичното значение на формата „${x.word}“ (${x.pos})?`, key: `grm:${x.id}`, words: [x.id], optionStyle: 'sentence', explain: `„${x.word}“ — ${x.right}.` });
}
function meaningTF(ctx) {
  if (ctx.rng.chance(0.5)) {
    const x = ctx.rng.pick(G(ctx).gram), ok = ctx.rng.chance(0.5), shown = ok ? x.right : ctx.rng.pick(x.wrong);
    return tf(ctx, 'Вярно ли е?', `Граматичното значение на „${x.word}“: ${shown}.`, ok, { key: `mtf:g:${x.id}:${shown}`, explain: `„${x.word}“ — ${x.right}.` });
  }
  const x = ctx.rng.pick(G(ctx).lex), ok = ctx.rng.chance(0.5), shown = ok ? x.right : ctx.rng.pick(x.wrong);
  return tf(ctx, 'Вярно ли е?', `Речниковото значение на „${x.word}“ е „${shown}“.`, ok, { key: `mtf:l:${x.id}:${shown}`, explain: `„${x.word}“ — ${x.right}.` });
}
function senseChoice(ctx) {
  const w = pickFree(ctx, G(ctx).poly);
  if (!w) return null;
  const s = ctx.rng.pick(w.senses);
  return choice(ctx.rng, s.m, w.senses.filter((x) => x !== s).map((x) => x.m), { question: `Какво значи думата „${w.word}“ в това изречение?`, display: s.s, highlight: s.form, key: `sns:${w.id}:${s.m}`, words: [w.id],
    optionStyle: 'sentence', explain: `Многозначната дума „${w.word}“ тук значи „${s.m}“ — разбираме го от контекста.` });
}
const DIR = (d) => (d ? 'пряко значение' : 'преносно значение');
function figSort(ctx) {
  const F = G(ctx).figurative, cards = [...ctx.rng.sample(F.filter((x) => x.direct), 2), ...ctx.rng.sample(F.filter((x) => !x.direct), 2)].map((x) => ({ text: x.text, bin: x.direct ? 0 : 1 }));
  return sortItem(ctx, 'В какво значение е прилагателното или глаголът?', [DIR(true), DIR(false)], cards, 'Прякото значение е основното; преносното е по сходство (златно сърце — добро).', `figs:${cards.map((c) => c.text).sort()}`);
}
function figTF(ctx) {
  const x = ctx.rng.pick(G(ctx).figurative), ok = ctx.rng.chance(0.5), shown = ok ? x.direct : !x.direct;
  return tf(ctx, `Вярно ли е, че думата „${x.word}“ е в ${DIR(shown)}?`, x.text, ok, { key: `figt:${x.id}:${shown}`, highlight: x.word, explain: `„${x.word}“ тук е в ${DIR(x.direct)}.` });
}
function homChoice(ctx) {
  const all = G(ctx).homonyms, h = pickFree(ctx, all);
  if (!h) return null;
  const [s, o] = ctx.rng.chance(0.5) ? [h.a, h.b] : [h.b, h.a], other = ctx.rng.pick(all.filter((x) => x.id !== h.id));
  return choice(ctx.rng, s.m, [o.m, other.a.m], { question: `Какво значи думата „${h.word}“ в изречението?`, display: s.s, key: `hom:${h.id}:${s.m}`, words: [h.id], optionStyle: 'sentence',
    explain: `„${h.word}“ има омоним: ${h.a.m} — ${h.b.m}. Тук значи „${s.m}“.` });
}
function homTF(ctx) {
  const h = ctx.rng.pick(G(ctx).homonyms), [s, o] = ctx.rng.chance(0.5) ? [h.a, h.b] : [h.b, h.a], ok = ctx.rng.chance(0.5);
  return tf(ctx, `Вярно ли е, че тук „${h.word}“ значи „${ok ? s.m : o.m}“?`, s.s, ok, { key: `homt:${h.id}:${s.m}:${ok}`, explain: `Тук „${h.word}“ значи „${s.m}“; омонимът му значи „${o.m}“.` });
}
function homSort(ctx) {
  const [h1, h2] = ctx.rng.sample(G(ctx).homonyms, 2), bins = [`${h1.word} — ${h1.a.m}`, `${h1.word} — ${h1.b.m}`, `${h2.word} — ${h2.a.m}`, `${h2.word} — ${h2.b.m}`];
  const cards = [h1.a.s, h1.b.s, h2.a.s, h2.b.s].map((t, i) => ({ text: t, bin: i }));
  return sortItem(ctx, 'Какво значи думата във всяко изречение?', bins, cards, 'Омонимите звучат еднакво, но значенията им нямат връзка.', `homs:${h1.id}:${h2.id}`);
}
function synChoice(ctx) {
  const rng = ctx.rng;
  if (rng.chance(0.5)) {
    const g = rng.pick(G(ctx).synonyms), [w, s] = rng.sample(g.words, 2), wrongs = rng.sample(G(ctx).synonyms.filter((x) => x !== g).flatMap((x) => x.words), 2);
    const ant = G(ctx).antonyms.find((a) => a.a === w || a.b === w);
    return choice(rng, s, uniq([...(ant ? [ant.a === w ? ant.b : ant.a] : []), ...wrongs]).slice(0, 3), { question: `Кой е синоним на „${w}“?`, key: `syn:${w}:${s}`, explain: `„${w}“ и „${s}“ са синоними — думи с близко значение.` });
  }
  const a = rng.pick(G(ctx).antonyms), [w, o] = rng.chance(0.5) ? [a.a, a.b] : [a.b, a.a], g = G(ctx).synonyms.find((x) => x.words.includes(w));
  const wrongs = uniq([...(g ? g.words.filter((x) => x !== w) : []), ...rng.sample(G(ctx).antonyms.filter((x) => x !== a).map((x) => x.a), 3)]).slice(0, 3);
  return choice(rng, o, wrongs, { question: `Кой е антоним на „${w}“?`, key: `ant:${w}`, explain: `„${w}“ и „${o}“ са антоними — думи с противоположно значение.` });
}
function pairOf(ctx) {
  const rng = ctx.rng, k = rng.int(3);
  if (k === 0) { const g = rng.pick(G(ctx).synonyms), [a, b] = rng.sample(g.words, 2); return { text: `${a} — ${b}`, bin: 0 }; }
  if (k === 1) { const a = rng.pick(G(ctx).antonyms); return { text: `${a.a} — ${a.b}`, bin: 1 }; }
  const h = rng.pick(G(ctx).homonyms); return { text: `${h.word} (${h.a.m}) — ${h.word} (${h.b.m})`, bin: 2 };
}
function relSort(ctx) {
  const cards = [];
  for (let t = 0; t < 60 && cards.length < 6; t++) { const p = pairOf(ctx); if (!cards.some((c) => c.text === p.text) && cards.filter((c) => c.bin === p.bin).length < 2) cards.push(p); }
  return sortItem(ctx, 'Подреди двойките думи.', ['синоними', 'антоними', 'омоними'], cards, 'Синоними — близко значение; антоними — противоположно; омоними — еднакво звучене, различно значение.', `rels:${cards.map((c) => c.text).sort()}`);
}
function relTF(ctx) {
  const p = pairOf(ctx), names = ['синоними', 'антоними', 'омоними'], ok = ctx.rng.chance(0.5), shown = ok ? p.bin : ctx.rng.pick([0, 1, 2].filter((x) => x !== p.bin));
  return tf(ctx, 'Вярно ли е?', `${p.text}: ${names[shown]}.`, ok, { key: `relt:${p.text}:${shown}`, explain: `${p.text} — ${names[p.bin]}.` });
}

// =====================================================================================================================
// 7.–8. Морфеми и правопис
// =====================================================================================================================
const PART = { pre: 'представката', root: 'коренът', suf: 'наставката', end: 'окончанието' };
const splitOf = (w) => [w.pre, w.root, ...(w.suf ? w.suf.split('-') : []), w.end].filter(Boolean).join('-');
const PART_Q = { pre: 'Коя е представката', root: 'Кой е коренът', suf: 'Коя е наставката', end: 'Кое е окончанието' };
function morphChoice(ctx) {
  const w = pickFree(ctx, G(ctx).words);
  if (!w) return null;
  const parts = Object.keys(PART).filter((k) => w[k] && !w[k].includes('-')), k = ctx.rng.pick(parts), right = w[k];
  const pieces = uniq([w.pre, w.root, ...(w.suf ? w.suf.split('-') : []), w.end, w.root + (w.suf ? w.suf.split('-')[0] : ''), (w.pre || '') + w.root].filter((x) => x && x !== right));
  if (pieces.length < 2) return null;
  return choice(ctx.rng, right, ctx.rng.sample(pieces, Math.min(3, pieces.length)), { question: `${PART_Q[k]} в думата „${w.word}“?`, key: `mor:${w.id}:${k}`, words: [w.id], explain: `${w.word}: ${splitOf(w)}.` });
}
function famSort(ctx) {
  const all = G(ctx).families, f = pickFree(ctx, all);
  if (!f) return null;
  const others = ctx.rng.sample(all.filter((x) => x.id !== f.id), 1).map((x) => x.odd);
  const cards = [...ctx.rng.sample(f.words, 3).map((w) => ({ text: w, bin: 0 })), { text: f.odd, bin: 1 }, ...others.map((w) => ({ text: w, bin: 1 }))];
  return sortItem(ctx, `Кои думи са сродни на „${f.words[0]}“ (имат същия корен)?`, ['сродни думи', 'друг корен'], cards, f.why, `fam:${f.id}:${cards.map((c) => c.text).sort()}`, [f.id]);
}
function morphTF(ctx) {
  const w = ctx.rng.pick(G(ctx).words), k = ctx.rng.pick(Object.keys(PART).filter((x) => w[x])), ok = ctx.rng.chance(0.5);
  const others = Object.keys(PART).filter((x) => w[x] && x !== k), shown = ok ? w[k].replace(/-/g, '') : others.length ? w[ctx.rng.pick(others)].replace(/-/g, '') : null;
  if (!shown) return null;
  const name = { pre: 'представката', root: 'коренът', suf: 'наставката', end: 'окончанието' }[k];
  return tf(ctx, 'Вярно ли е?', `В думата „${w.word}“ ${name} е „${shown}“.`, ok, { key: `mtf:${w.id}:${k}:${shown}`, words: [w.id], explain: `${w.word}: ${splitOf(w)}.` });
}
function borderSpell(ctx) {
  const b = pickFree(ctx, G(ctx).border);
  return b && choice(ctx.rng, b.right, b.wrong, { question: 'Как се пише правилно?', key: `brd:${b.id}`, words: [b.id], explain: b.rule });
}
function borderHunt(ctx) {
  const bs = ctx.rng.sample(G(ctx).border, 4);
  return huntItem(ctx, 'Има ли грешно написана дума? Докосни я.', bs.map((b) => ({ text: b.right, wrong: b.wrong[0] })), 'brdh', 'Представките без-, из-, раз- се пишат със з; от-, под-, над-, пред- — с т и д, както се пишат.');
}
function borderTF(ctx) {
  const b = ctx.rng.pick(G(ctx).border), ok = ctx.rng.chance(0.5), shown = ok ? b.right : b.wrong[0];
  return tf(ctx, 'Правилно ли е написана думата?', shown, ok, { key: `brdt:${shown}`, explain: `Пише се „${b.right}“. ${b.rule}` });
}
const slot = (s) => { const m = /^(.*)\[(.+)\](.*)$/.exec(s); return m && { before: m[1], letter: m[2], after: m[3], word: m[1] + m[2] + m[3] }; };
function vowelGap(ctx) {
  if (ctx.rng.chance(0.35)) {
    const c = pickFree(ctx, G(ctx).clusters);
    return c && choice(ctx.rng, c.right, [c.wrong], { question: 'Как се пише правилно?', key: `cls:${c.id}`, words: [c.id], explain: `Пише се „${c.right}“ — проверка: „${c.check}“.` });
  }
  const v = pickFree(ctx, G(ctx).vowels);
  if (!v) return null;
  const s = slot(v.word);
  return choice(ctx.rng, s.letter, [v.other], { question: 'Коя буква липсва?', display: `${s.before}_${s.after}`, key: `vw:${v.id}`, words: [v.id], explain: `„${s.word}“ — проверка с „${v.check}“, където звукът е ударен.` });
}
const vowelWrong = (v) => { const s = slot(v.word); return s.before + v.other + s.after; };
function vowelHunt(ctx) {
  const lines = [...ctx.rng.sample(G(ctx).vowels, 2).map((v) => ({ text: slot(v.word).word, wrong: vowelWrong(v) })), ...ctx.rng.sample(G(ctx).clusters, 2).map((c) => ({ text: c.right, wrong: c.wrong }))];
  return huntItem(ctx, 'Има ли грешно написана дума? Докосни я.', ctx.rng.shuffle(lines), 'vwh', 'Проверявай със сродна дума: гора — гори, радостна — радост.');
}
function vowelTF(ctx) {
  if (ctx.rng.chance(0.5)) {
    const c = ctx.rng.pick(G(ctx).clusters), ok = ctx.rng.chance(0.5);
    return tf(ctx, 'Правилно ли е написана думата?', ok ? c.right : c.wrong, ok, { key: `clst:${c.id}:${ok}`, explain: `Пише се „${c.right}“ (${c.check}).` });
  }
  const v = ctx.rng.pick(G(ctx).vowels), ok = ctx.rng.chance(0.5);
  return tf(ctx, 'Правилно ли е написана думата?', ok ? slot(v.word).word : vowelWrong(v), ok, { key: `vwt:${v.id}:${ok}`, explain: `Пише се „${slot(v.word).word}“ (проверка: ${v.check}).` });
}
function vowelSort(ctx) {
  const pairs = [['о', 'у'], ['а', 'ъ'], ['е', 'и']], [x, y] = ctx.rng.pick(pairs), V = G(ctx).vowels.filter((v) => [x, y].includes(slot(v.word).letter));
  const cards = ctx.rng.sample(V, Math.min(5, V.length)).map((v) => { const s = slot(v.word); return { text: `${s.before}_${s.after}`, bin: s.letter === x ? 0 : 1 }; });
  return sortItem(ctx, `${cap(x)} или ${y}? Подреди думите.`, [x, y], cards, 'Провери със сродна дума или форма, в която звукът е под ударение.', `vws:${cards.map((c) => c.text).sort()}`);
}
function erGap(ctx) {
  if (ctx.rng.chance(0.4)) {
    const d = pickFree(ctx, G(ctx).dropping);
    if (!d) return null;
    const wrong = `${d.with}а`;   // сладък → сладъка
    return choice(ctx.rng, d.without, [wrong], { question: `Как е в женски род прилагателното „${d.with}“?`, key: `drp:${d.id}`, words: [d.id], explain: `„${d.with}“ — „${d.without}“: непостоянното ъ изчезва.` });
  }
  const m = pickFree(ctx, G(ctx).moving);
  if (!m) return null;
  const s = slot(ctx.rng.chance(0.5) ? m.a : m.b), other = s.letter === 'ръ' ? 'ър' : 'ръ';
  return choice(ctx.rng, s.letter, [other], { question: 'Ръ или ър?', display: `${s.before}__${s.after}`, key: `mov:${s.word}`, words: [m.id], explain: `${slot(m.a).word} — ${slot(m.b).word}: подвижно ъ. Пишем, както изговаряме.` });
}
function erSort(ctx) {
  const cards = ctx.rng.sample(G(ctx).moving, 3).flatMap((m) => [slot(m.a), slot(m.b)]).map((s) => ({ text: `${s.before}__${s.after}`, bin: s.letter === 'ръ' ? 0 : 1 }));
  return sortItem(ctx, 'Ръ или ър? Подреди думите.', ['ръ', 'ър'], cards, 'Подвижно ъ: връх — върхове, кръв — кървав, гръб — гърбът.', `ers:${cards.map((c) => c.text).sort()}`);
}
function erTF(ctx) {
  const d = ctx.rng.pick(G(ctx).dropping), ok = ctx.rng.chance(0.5), wrong = `${d.with}а`;
  return tf(ctx, 'Правилно ли е написана думата?', ok ? d.without : wrong, ok, { key: `ert:${d.id}:${ok}`, explain: `„${d.with}“ — „${d.without}“: непостоянното ъ изчезва.` });
}
function erHunt(ctx) {
  const ds = ctx.rng.sample(G(ctx).dropping, 4);
  return huntItem(ctx, 'Има ли грешно написана дума? Докосни я.', ds.map((d) => ({ text: d.without, wrong: `${d.with}а` })), 'erh', 'Непостоянното ъ изчезва в женски род: сладък — сладка.');
}

// =====================================================================================================================
// 9., 14. Части на речта
// =====================================================================================================================
const POS = { noun: 'съществително име', adj: 'прилагателно име', num: 'числително име', pron: 'местоимение', verb: 'глагол', adv: 'наречие', prep: 'предлог' };
const POS_PL = { noun: 'съществителните имена', adj: 'прилагателните имена', num: 'числителните имена', pron: 'местоименията', verb: 'глаголите', adv: 'наречията', prep: 'предлозите' };
const POS_BIN = { noun: 'съществителни', adj: 'прилагателни', num: 'числителни', pron: 'местоимения', verb: 'глаголи', adv: 'наречия', prep: 'предлози' };
const VAR = ['noun', 'adj', 'num', 'pron', 'verb'];
const posFor = (ctx) => (ctx.skill.id === 'g5.word.adverb' ? ['adv', 'prep'] : VAR);
const knownPos = (ctx) => (knows(ctx, 'g5.word.adverb') ? [...VAR, 'adv', 'prep'] : VAR);
function posTap(ctx) {
  const want = posFor(ctx), s = pickFree(ctx, G(ctx).sentences.filter((x) => Object.values(x.tags).some((p) => want.includes(p))));
  if (!s) return null;
  const p = ctx.rng.pick(uniq(Object.values(s.tags).filter((x) => want.includes(x)))), ws = Object.entries(s.tags).filter(([, v]) => v === p).map(([w]) => w);
  return tapItem(`Докосни ${POS_PL[p]} в изречението.`, s.text, indicesOf(s.text, ws), `pst:${s.id}:${p}`, `${cap(POS_PL[p])}: ${ws.join(', ')}.`, [s.id]);
}
function posSort(ctx) {
  const use = ctx.skill.id === 'g5.word.adverb' ? ['adv', 'prep', ctx.rng.pick(VAR)] : ctx.rng.sample(VAR, 3);
  const cards = use.flatMap((p, i) => ctx.rng.sample(G(ctx).posWords.filter((w) => w.pos === p), 2).map((w) => ({ text: w.word, bin: i })));
  return sortItem(ctx, 'Подреди думите по части на речта.', use.map((p) => POS_BIN[p]), cards, use.map((p) => `${POS_BIN[p]}: ${cards.filter((c) => c.bin === use.indexOf(p)).map((c) => c.text).join(', ')}`).join('; '),
    `pss:${cards.map((c) => c.text).sort()}`);
}
function posChoice(ctx) {
  const s = pickFree(ctx, G(ctx).sentences);
  if (!s) return null;
  const known = knownPos(ctx), entries = Object.entries(s.tags).filter(([, p]) => known.includes(p)), [w, p] = ctx.rng.pick(entries);
  return choice(ctx.rng, POS[p], ctx.rng.sample(known.filter((x) => x !== p), 3).map((x) => POS[x]), { question: 'Каква част на речта е подчертаната дума?', display: s.text, highlight: w,
    key: `psc:${s.id}:${w}`, words: [s.id], explain: `„${w}“ е ${POS[p]}.` });
}
function posTF(ctx) {
  const known = knownPos(ctx), w = ctx.rng.pick(G(ctx).posWords.filter((x) => known.includes(x.pos))), ok = ctx.rng.chance(0.5), p = ok ? w.pos : ctx.rng.pick(known.filter((x) => x !== w.pos));
  return tf(ctx, 'Вярно ли е?', `„${w.word}“ е ${POS[p]}.`, ok, { key: `pstf:${w.id}:${p}`, words: [w.id], explain: `„${w.word}“ е ${POS[w.pos]}.` });
}
function advSpell(ctx) {
  const z = pickFree(ctx, G(ctx).advSpelling);
  return z && choice(ctx.rng, z.right, z.wrong, { question: 'Как се пише правилно?', key: `asp:${z.id}`, words: [z.id], explain: z.rule });
}
function prepForm(ctx) {
  const q = pickFree(ctx, G(ctx).prepForms);
  return q && choice(ctx.rng, q.right, [q.wrong], { question: 'Кой предлог е правилен?', display: q.text.replace('___', '_'), key: `prf:${q.id}`, words: [q.id], explain: q.rule });
}

// =====================================================================================================================
// 10.–11. Местоимения
// =====================================================================================================================
const PK = { personal: 'лично местоимение', refl: 'възвратно лично местоимение', poss: 'притежателно местоимение', refl_poss: 'възвратно притежателно местоимение' };
const PK_PL = { personal: 'личното местоимение', refl: 'възвратното лично местоимение', poss: 'притежателното местоимение', refl_poss: 'възвратното притежателно местоимение' };
const kindsFor = (ctx) => (ctx.skill.id === 'g5.pron.personal' ? ['personal', 'refl'] : ['personal', 'refl', 'poss', 'refl_poss']);
const ownKinds = (ctx) => (ctx.skill.id === 'g5.pron.personal' ? ['personal', 'refl'] : ['poss', 'refl_poss']);
function pronTap(ctx) {
  const s = pickFree(ctx, G(ctx).pronSentences.filter((x) => ownKinds(ctx).includes(x.kind)));
  return s && tapItem(`Докосни ${PK_PL[s.kind]}.`, s.text, indicesOf(s.text, [s.word]), `prt:${s.id}`, `${cap(PK_PL[s.kind])} е „${s.word}“.`, [s.id]);
}
function pronKind(ctx) {
  const s = pickFree(ctx, G(ctx).pronSentences.filter((x) => ownKinds(ctx).includes(x.kind)));
  if (!s) return null;
  const kinds = kindsFor(ctx);
  return choice(ctx.rng, PK[s.kind], kinds.filter((k) => k !== s.kind).map((k) => PK[k]), { question: 'Какво е подчертаното местоимение?', display: s.text, highlight: s.word, key: `prk:${s.id}`, words: [s.id],
    explain: `„${s.word}“ е ${PK[s.kind]}.` });
}
const PN = (p, n) => `${p} лице, ${n === 'sg' ? 'единствено' : 'множествено'} число`;
function pronPerson(ctx) {
  const s = pickFree(ctx, G(ctx).pronSentences.filter((x) => ownKinds(ctx).includes(x.kind) && x.person > 0));
  if (!s) return null;
  const right = PN(s.person, s.number), wrongs = ctx.rng.sample([1, 2, 3].flatMap((p) => ['sg', 'pl'].map((n) => PN(p, n))).filter((x) => x !== right), 3);
  return choice(ctx.rng, right, wrongs, { question: `Какви са лицето и числото на местоимението „${s.word}“?`, display: s.text, highlight: s.word, key: `prp:${s.id}`, words: [s.id], explain: `„${s.word}“ — ${right}.` });
}
function pronForm5(ctx) {
  const f = pickFree(ctx, G(ctx).pronForms.filter((x) => ownKinds(ctx).includes(x.kind)));
  return f && choice(ctx.rng, f.right, [f.wrong], { question: 'Коя форма е правилна?', display: f.text.replace('___', '_'), key: `pfm5:${f.id}`, words: [f.id], explain: f.why });
}
function pronTF(ctx) {
  const s = ctx.rng.pick(G(ctx).pronSentences.filter((x) => ownKinds(ctx).includes(x.kind))), kinds = kindsFor(ctx), ok = ctx.rng.chance(0.5), k = ok ? s.kind : ctx.rng.pick(kinds.filter((x) => x !== s.kind));
  return tf(ctx, `Вярно ли е, че „${s.word}“ е ${PK[k]}?`, s.text, ok, { key: `prtf:${s.id}:${k}`, highlight: s.word, explain: `„${s.word}“ е ${PK[s.kind]}.` });
}

// =====================================================================================================================
// 12.–13. Глагол
// =====================================================================================================================
const PERS = ['аз', 'ти', 'той', 'ние', 'вие', 'те'];
const TN5 = { present: 'сегашно време', future: 'бъдеще време', aor: 'минало свършено време', imp: 'минало несвършено време' };
const learnt = (ctx) => ['present', 'future', 'aor', ...(knows(ctx, 'g5.verb.imperfect') ? ['imp'] : [])];
const ROM = { 1: 'първо спрежение', 2: 'второ спрежение', 3: 'трето спрежение' };
/** The six present forms from the basic form and the 3rd person singular. */
function presentOf(v) {
  if (v.conj === 3) return [v.verb, `${v.third}ш`, v.third, `${v.third}ме`, `${v.third}те`, `${v.third}т`];
  return [v.verb, `${v.third}ш`, v.third, `${v.third}м`, `${v.third}те`, `${v.verb}т`];
}
const formOf = (v, t, p) => (t === 'aor' ? v.aor[p] : t === 'imp' ? v.imp[p] : t === 'future' ? `ще ${presentOf(v)[p]}` : presentOf(v)[p]);
function basicForm(ctx) {
  const V = G(ctx).verbs, v = pickFree(ctx, V);
  if (!v) return null;
  const p = ctx.rng.int(6), t = ctx.rng.pick(['aor', 'imp', 'present']), shown = formOf(v, t, p);
  if (shown === v.verb) return null;
  const wrongs = uniq([v.third, v.aor[0], ...ctx.rng.sample(V.filter((x) => x.id !== v.id), 2).map((x) => x.verb)]).filter((x) => x !== v.verb && x !== shown).slice(0, 3);
  return choice(ctx.rng, v.verb, wrongs, { question: `Коя е основната форма на глагола „${PERS[p]} ${shown}“?`, key: `bas:${v.id}:${p}:${t}`, words: [v.id], explain: `Основната форма е 1 лице, единствено число, сегашно време: „${v.verb}“.` });
}
function conjChoice(ctx) {
  const v = pickFree(ctx, G(ctx).verbs);
  return v && choice(ctx.rng, ROM[v.conj], Object.values(ROM).filter((x) => x !== ROM[v.conj]), { question: `От кое спрежение е глаголът „${v.verb}“?`, key: `cnj:${v.id}`, words: [v.id],
    explain: `3 лице, ед. ч.: „той ${v.third}“ — окончание -${v.third.slice(-1)}: ${ROM[v.conj]}. (I — -е, II — -и, III — -а/-я.)` });
}
function conjSort(ctx) {
  const cards = [1, 2, 3].flatMap((c) => ctx.rng.sample(G(ctx).verbs.filter((v) => v.conj === c), 2).map((v) => ({ text: v.verb, bin: c - 1 })));
  return sortItem(ctx, 'Подреди глаголите по спрежение.', Object.values(ROM), cards, 'Гледай 3 лице, ед. ч.: -е — I спрежение (чете), -и — II (говори), -а/-я — III (чака, стреля).', `cns:${cards.map((c) => c.text).sort()}`);
}
const own = (ctx) => (ctx.skill.id === 'g5.verb.imperfect' ? 'imp' : 'aor');
function tenseChoice5(ctx) {
  const rng = ctx.rng, v = pickFree(ctx, G(ctx).verbs), ts = learnt(ctx);
  if (!v) return null;
  const p = rng.int(6);
  if (rng.chance(0.5)) {   // which tense is the form?
    const t = rng.chance(0.5) ? own(ctx) : rng.pick(ts), form = formOf(v, t, p);
    const same = ts.filter((x) => x !== t && formOf(v, x, p) === form);
    if (same.length) return null;   // вървях: aorist and imperfect sound the same
    return choice(rng, TN5[t], ts.filter((x) => x !== t).map((x) => TN5[x]), { question: 'В кое време е глаголът?', display: `${PERS[p]} ${form}`, key: `tns:${v.id}:${p}:${t}`, words: [v.id], explain: `„${PERS[p]} ${form}“ — ${TN5[t]}.` });
  }
  const t = own(ctx), right = formOf(v, t, p), wrongs = uniq(ts.filter((x) => x !== t).map((x) => formOf(v, x, p)).concat([v[t][(p + 3) % 6]])).filter((x) => x !== right);
  if (wrongs.length < 2) return null;
  return choice(rng, right, rng.sample(wrongs, Math.min(3, wrongs.length)), { question: `Коя е формата на „${v.verb}“ за „${PERS[p]}“ в ${TN5[t]}?`, key: `tnf:${v.id}:${p}:${t}`, words: [v.id],
    explain: `${TN5[t]}: ${v[t].map((f, i) => `${PERS[i]} ${f}`).join(', ')}.` });
}
function tenseContext5(ctx) {
  const ts = learnt(ctx), c = pickFree(ctx, G(ctx).contexts.filter((x) => ts.includes(x.tense)));
  return c && choice(ctx.rng, c.right, [c.wrong], { question: 'Коя форма подхожда?', display: c.text.replace('___', '_'), key: `tcx:${c.id}`, words: [c.id], explain: c.why });
}
function tenseHunt5(ctx) {
  const t = own(ctx), lines = ctx.rng.sample(G(ctx).verbs, 4).map((v) => {
    const p = ctx.rng.int(6), text = `${PERS[p]} ${v[t][p]}`, w = v[t][(p + 3) % 6];
    return { text, wrong: w === v[t][p] ? null : `${PERS[p]} ${w}` };
  });
  return huntItem(ctx, `Има ли грешна форма в ${TN5[t]}? Докосни я.`, lines, `tnh:${t}`, 'Формата трябва да отговаря на лицето и числото.');
}
function tenseSort5(ctx) {
  const cards = [];
  for (let t = 0; t < 60 && cards.length < 6; t++) {
    const v = ctx.rng.pick(G(ctx).verbs), p = ctx.rng.int(6), tense = cards.filter((c) => c.bin === 0).length < 3 ? 'aor' : 'imp';
    if (v.aor[p] === v.imp[p] || [v.aor[p], v.imp[p]].includes(presentOf(v)[p]) || [v.aor[p], v.imp[p]].includes(v.third)) continue;   // forms that read two ways
    const text = `${PERS[p]} ${v[tense][p]}`;
    if (!cards.some((c) => c.text === text)) cards.push({ text, bin: tense === 'aor' ? 0 : 1 });
  }
  return sortItem(ctx, 'Подреди формите по време.', [TN5.aor, TN5.imp], cards, 'Минало свършено: прочетох, писах. Минало несвършено: четях, пишех.', `tss:${cards.map((c) => c.text).sort()}`);
}
function tenseTF5(ctx) {
  const v = ctx.rng.pick(G(ctx).verbs), p = ctx.rng.int(6), ts = learnt(ctx), t = own(ctx), ok = ctx.rng.chance(0.5), shownT = ok ? t : ctx.rng.pick(ts.filter((x) => x !== t)), form = formOf(v, t, p);
  if (ts.some((x) => x !== t && formOf(v, x, p) === form)) return null;
  return tf(ctx, 'Вярно ли е?', `„${PERS[p]} ${form}“ е в ${TN5[shownT]}.`, ok, { key: `tntf:${v.id}:${p}:${shownT}`, explain: `„${PERS[p]} ${form}“ — ${TN5[t]}.` });
}
const PT = { ap: 'минало свършено деятелно причастие', ip: 'минало несвършено деятелно причастие' };
function partChoice5(ctx) {
  const v = pickFree(ctx, G(ctx).verbs.filter((x) => x.ap[0] !== x.ip[0]));
  if (!v) return null;
  const k = ctx.rng.pick(['ap', 'ip']), g = ctx.rng.int(4), right = v[k][g], other = k === 'ap' ? 'ip' : 'ap';
  return choice(ctx.rng, right, uniq([v[other][g], v.aor[0], v.imp[0]]).filter((x) => x !== right).slice(0, 3), { question: `Кое е ${PT[k]} на глагола „${v.verb}“?`, key: `pt5:${v.id}:${k}:${g}`, words: [v.id],
    explain: `${cap(PT[k])}: ${v[k].join(', ')}.` });
}
function partSpell5(ctx) {
  const v = pickFree(ctx, G(ctx).verbs.filter((x) => x.ip[0].endsWith('ял') && x.ip[3].endsWith('ели')));
  if (!v) return null;
  const wrong = v.ip[3].replace(/ели$/, 'яли');
  return wrong === v.ip[3] ? null : choice(ctx.rng, v.ip[3], [wrong], { question: `Как се пише формата за множествено число на „${v.ip[0]}“?`, key: `ps5:${v.id}`, words: [v.id],
    explain: `${v.ip[0]} — ${v.ip[3]}: в множествено число я се променя в е.` });
}
function partSort5(ctx) {
  const vs = ctx.rng.sample(G(ctx).verbs.filter((x) => x.ap[0] !== x.ip[0]), 3);
  const cards = vs.flatMap((v) => { const g = ctx.rng.int(4); return [{ text: v.ap[g], bin: 0 }, { text: v.ip[g], bin: 1 }]; });
  return sortItem(ctx, 'Подреди причастията.', [PT.ap, PT.ip], cards, 'От минало свършено време: четох → чел. От минало несвършено: четях → четял.', `pts5:${cards.map((c) => c.text).sort()}`);
}
function partTF5(ctx) {
  const v = ctx.rng.pick(G(ctx).verbs.filter((x) => x.ap[0] !== x.ip[0])), k = ctx.rng.pick(['ap', 'ip']), ok = ctx.rng.chance(0.5), shownK = ok ? k : k === 'ap' ? 'ip' : 'ap', g = ctx.rng.int(4);
  return tf(ctx, 'Вярно ли е?', `„${v[k][g]}“ е ${PT[shownK]}.`, ok, { key: `ptf5:${v.id}:${k}:${g}:${shownK}`, explain: `„${v[k][g]}“ е ${PT[k]} на „${v.verb}“.` });
}

// =====================================================================================================================
// 15.–16. Изречение
// =====================================================================================================================
const ROLE = { subj: 'подлог', pred: 'сказуемо', obj: 'допълнение', adv: 'обстоятелствено пояснение', attr: 'определение' };
const ROLE_ACC = { subj: 'подлога', pred: 'сказуемото', obj: 'допълнението', adv: 'обстоятелственото пояснение', attr: 'определението' };
const ROLE_PL = { subj: 'подлозите', pred: 'сказуемите', obj: 'допълненията', adv: 'обстоятелствените пояснения', attr: 'определенията' };
const rolesFor = (ctx) => (ctx.skill.id === 'g5.syn.main' ? ['subj', 'pred'] : ['obj', 'adv', 'attr']);
const knownRoles = (ctx) => (knows(ctx, 'g5.syn.secondary') ? Object.keys(ROLE) : ['subj', 'pred']);
function roleTap(ctx) {
  const want = rolesFor(ctx), s = pickFree(ctx, G(ctx).synSentences.filter((x) => Object.values(x.tags).some((r) => want.includes(r))));
  if (!s) return null;
  const r = ctx.rng.pick(uniq(Object.values(s.tags).filter((x) => want.includes(x)))), ws = Object.entries(s.tags).filter(([, v]) => v === r).map(([w]) => w);
  const name = ws.length > 1 ? ROLE_PL[r] : ROLE_ACC[r];
  return tapItem(`Докосни ${name}.`, s.text, indicesOf(s.text, ws), `rlt:${s.id}:${r}`, `${cap(name)}: ${ws.join(', ')}.`, [s.id]);
}
function roleChoice(ctx) {
  const s = pickFree(ctx, G(ctx).synSentences);
  if (!s) return null;
  const known = knownRoles(ctx), [w, r] = ctx.rng.pick(Object.entries(s.tags).filter(([, x]) => known.includes(x)));
  return choice(ctx.rng, ROLE[r], known.filter((x) => x !== r).map((x) => ROLE[x]), { question: 'Каква част на изречението е подчертаната дума?', display: s.text, highlight: w, key: `rlc:${s.id}:${w}`, words: [s.id],
    explain: `„${w}“ е ${ROLE[r]}.` });
}
function roleSort(ctx) {
  const s = pickFree(ctx, G(ctx).synSentences);
  if (!s) return null;
  const known = knownRoles(ctx), used = uniq(Object.values(s.tags).filter((r) => known.includes(r)));
  const cards = Object.entries(s.tags).filter(([, r]) => used.includes(r)).map(([w, r]) => ({ text: w, bin: used.indexOf(r) }));
  return sortItem(ctx, `„${s.text}“ Подреди думите по части на изречението.`, used.map((r) => ROLE[r]), cards, 'Синтактичен анализ: подлог, сказуемо, допълнение, обстоятелствено пояснение, определение.', `rls:${s.id}`, [s.id]);
}
function roleTF(ctx) {
  const s = ctx.rng.pick(G(ctx).synSentences), known = knownRoles(ctx), [w, r] = ctx.rng.pick(Object.entries(s.tags).filter(([, x]) => known.includes(x)));
  const ok = ctx.rng.chance(0.5), shown = ok ? r : ctx.rng.pick(known.filter((x) => x !== r));
  return tf(ctx, `Вярно ли е, че „${w}“ е ${ROLE[shown]}?`, s.text, ok, { key: `rltf:${s.id}:${w}:${shown}`, highlight: w, explain: `„${w}“ е ${ROLE[r]}.` });
}
function article(ctx) {
  const only = ctx.skill.id === 'g5.syn.main' ? null : false;   // secondary parts: the nouns that are not the subject
  const a = pickFree(ctx, G(ctx).articles.filter((x) => only === null || x.subj === only));
  return a && choice(ctx.rng, a.right, [a.wrong], { question: 'Пълен или кратък член? Избери правилната форма.', display: a.text.replace('___', '_'), key: `art:${a.id}`, words: [a.id],
    explain: a.subj ? `„${a.right}“ е подлог — пълен член (-ът, -ят).` : `„${a.right}“ не е подлог — кратък член (-а, -я).` });
}

// =====================================================================================================================
const T = (fn) => (ctx) => { const it = fn(ctx); if (it && !it.terms) it.terms = ctx.skill.terms; return it; };
const game = (id, title, icon, modes) => ({ id, title, icon, modes: Object.fromEntries(Object.entries(modes).map(([k, f]) => [k, T(f)])) });
const each = (ids, fn) => Object.fromEntries(ids.map((id) => [id, fn]));
const PRON = ['g5.pron.personal', 'g5.pron.possessive'], TNS = ['g5.verb.aorist', 'g5.verb.imperfect'];

export const G5_GAMES = [
  game('situ', 'Речева ситуация', 'forum', { 'g5.comm.situation': situChoice, 'g5.comm.official': offChoice }),
  game('etiq', 'Речев етикет', 'waving_hand', { 'g5.comm.etiquette': etiqChoice }),
  game('stress', 'Логическо ударение', 'record_voice_over', { 'g5.comm.stress': stressChoice }),
  game('ttopic', 'Тема и план', 'title', { 'g5.text.topic': titleChoice, 'g5.text.plan': planMissing }),
  game('tplan', 'Подреди плана', 'format_list_numbered', { 'g5.text.plan': planOrder }),
  game('tkind', 'Вид текст', 'article', { 'g5.text.kinds': kindChoice }),
  game('meaning', 'Значение на думата', 'menu_book', { 'g5.lex.meaning': lexChoice, 'g5.lex.polysemy': senseChoice, 'g5.lex.homonyms': homChoice, 'g5.lex.synonyms': synChoice }),
  game('gram', 'Граматично значение', 'label', { 'g5.lex.meaning': gramChoice, 'g5.word.classes': gramChoice }),
  game('morph', 'Морфеми', 'content_cut', { 'g5.morph.parts': morphChoice }),
  game('pos', 'Част на речта', 'category', { 'g5.word.classes': posChoice, 'g5.word.adverb': posChoice }),
  game('pkind', 'Какво е местоимението', 'person_search', each(PRON, pronKind)),
  game('pperson', 'Лице и число', 'groups', { 'g5.pron.personal': pronPerson, 'g5.pron.possessive': pronPerson }),
  game('pform', 'Правилната форма', 'spellcheck', { ...each(PRON, pronForm5), 'g5.word.adverb': prepForm }),
  game('vconj', 'Спрежение', 'tune', { 'g5.verb.basics': conjChoice }),
  game('vform', 'Глаголни форми', 'build', { 'g5.verb.basics': basicForm, 'g5.verb.participles': partChoice5 }),
  game('vtense', 'Глаголно време', 'schedule', each(TNS, tenseChoice5)),
  game('vctx', 'Кое време подхожда', 'chat', each(TNS, tenseContext5)),
  game('role', 'Част на изречението', 'account_tree', { 'g5.syn.secondary': roleChoice }),
  game('article', 'Пълен или кратък член', 'text_fields', { 'g5.syn.main': article, 'g5.syn.secondary': article }),
  game('find', 'Намери думите', 'touch_app', { 'g5.comm.stress': stressTap, 'g5.text.topic': keyTap, 'g5.word.classes': posTap, 'g5.word.adverb': posTap, ...each(PRON, pronTap),
    'g5.syn.main': roleTap, 'g5.syn.secondary': roleTap }),
  game('wsort', 'Подреди', 'view_column', { 'g5.comm.situation': situSort, 'g5.comm.official': offSort, 'g5.comm.etiquette': etiqSort, 'g5.text.topic': keySort, 'g5.text.kinds': kindSort,
    'g5.lex.polysemy': figSort, 'g5.lex.homonyms': homSort, 'g5.lex.synonyms': relSort, 'g5.morph.parts': famSort, 'g5.spell.vowels': vowelSort, 'g5.spell.er': erSort, 'g5.word.classes': posSort,
    'g5.word.adverb': posSort, 'g5.verb.basics': conjSort, 'g5.verb.imperfect': tenseSort5, 'g5.verb.participles': partSort5, 'g5.syn.secondary': roleSort }),
  game('spell', 'Как се пише', 'edit', { 'g5.morph.spelling': borderSpell, 'g5.spell.vowels': vowelGap, 'g5.spell.er': erGap, 'g5.verb.participles': partSpell5, 'g5.word.adverb': advSpell }),
  game('tf6', 'Вярно или не', 'rule', { 'g5.comm.situation': situTF, 'g5.comm.official': offTF, 'g5.comm.stress': stressTF, 'g5.text.plan': planTF, 'g5.text.kinds': kindTF, 'g5.lex.meaning': meaningTF,
    'g5.lex.polysemy': figTF, 'g5.lex.homonyms': homTF, 'g5.lex.synonyms': relTF, 'g5.morph.parts': morphTF, 'g5.morph.spelling': borderTF, 'g5.spell.vowels': vowelTF, 'g5.spell.er': erTF,
    'g5.word.classes': posTF, ...each(PRON, pronTF), 'g5.verb.aorist': tenseTF5, 'g5.verb.participles': partTF5, 'g5.syn.main': roleTF }),
  game('whunt', 'Грешната дума', 'search', { 'g5.comm.etiquette': etiqHunt, 'g5.morph.spelling': borderHunt, 'g5.spell.vowels': vowelHunt, 'g5.spell.er': erHunt, ...each(TNS, tenseHunt5) }),
];
