/*! TeachMe — Състезателна математика · IV клас: части, движение, сбор по двойки, лице и обиколка, повторение · PolyForm Noncommercial 1.0.0 */
// Each maker takes (rng, level) and returns an item; `meta.g4` names the maker, so that the tests can check the
// answer another way from the numbers behind the problem. The texts avoid the grade-V terms „скорост“ and „остатък“.
import { numberItem, choiceItem, stepsItem, kids, cap, between } from './util.js';
import { bars, road, grid, stairs } from '../figures.js';

const hours = (t) => (t === 1 ? 'час' : 'часа');

// --- части от цялото ----------------------------------------------------------------------------------
const PART = { 2: { sg: 'половинка', pl: 'половинки' }, 3: { sg: 'третинка', pl: 'третинки' }, 4: { sg: 'четвъртинка', pl: 'четвъртинки' }, 10: { sg: 'десетинка', pl: 'десетинки' } };
const NUM_F = ['', 'една', 'две', 'три', 'четири', 'пет', 'шест', 'седем', 'осем', 'девет'];
/** "третинка", "две третинки", "половината" (the natural word for one half in a text). */
export const partsOf = (m, k) => (m === 1 ? (k === 2 ? 'половината' : PART[k].sg) : `${NUM_F[m]} ${PART[k].pl}`);
/** "Една третинка", "Половината" at the start of a solution line. */
const oneOf = (k) => (k === 2 ? 'Половината' : `Една ${PART[k].sg}`);
const HINT_PARTS = 'Начертай цялото като отсечка и я раздели на равни части. Колко е една част?';

const PART_CTX = [
  { of: (N, P) => [`В една кутия има ${N} бонбона. ${cap(P)} от тях са с шоколад.`, 'Колко бонбона са с шоколад?'],
    whole: (x, P) => [`${cap(P)} от бонбоните в една кутия са с шоколад. Те са ${x}.`, 'Колко бонбона има в кутията?'] },
  { of: (N, P, kid) => [`Една книжка има ${N} страници. ${kid} прочете ${P} от нея.`, `Колко страници прочете ${kid}?`],
    whole: (x, P, kid) => [`${kid} прочете ${P} от една книжка. Това са ${x} страници.`, 'Колко страници има книжката?'] },
  { of: (N, P) => [`В едно училище има ${N} деца. ${cap(P)} от тях ходят на плуване.`, 'Колко деца ходят на плуване?'],
    whole: (x, P) => [`${cap(P)} от децата в едно училище ходят на плуване. Те са ${x}.`, 'Колко деца има в училището?'] },
  { of: (N, P, kid) => [`${kid} имаше ${N} евро. Похарчи ${P} от тях.`, `Колко евро похарчи ${kid}?`],
    whole: (x, P, kid) => [`${kid} похарчи ${P} от парите си. Това са ${x} евро.`, `Колко евро имаше ${kid} в началото?`] },
];

function partData(rng, multi) {
  const k = multi ? rng.pick([3, 4, 10]) : rng.pick([2, 3, 4, 10]);
  const m = multi ? between(rng, 2, k - 1) : k === 2 ? 1 : between(rng, 1, k - 1);
  const u = between(rng, 2, k === 10 ? 30 : 60);
  return { k, m, u, N: k * u, x: m * u, ctx: rng.pick(PART_CTX), kid: kids(rng, 1)[0].name };
}
const wholeLines = ({ k, m, u, N, x }) => [`${cap(partsOf(m, k))} е ${x}.`, m > 1 ? `${oneOf(k)}: ${x} : ${m} = ${u}.` : null,
  `Цялото е ${k} такива части: ${u} · ${k} = ${N}.`, `Проверка: ${N} : ${k} = ${u}${m > 1 ? `, ${u} · ${m} = ${x}` : ''} ✔`, `Отговор: ${N}.`].filter(Boolean);

export function parts(rng, level) {
  const kind = level === 'easy' ? rng.pick(['of', 'whole']) : rng.pick(['rest', 'compare', 'sum2']);
  if (kind === 'of' || kind === 'whole') {
    const d = partData(rng, false), P = partsOf(d.m, d.k);
    if (kind === 'of') {
      const [say, q] = d.ctx.of(d.N, P, d.kid);
      return numberItem({ key: `parts:of:${d.k}:${d.m}:${d.u}:${PART_CTX.indexOf(d.ctx)}`, question: `${say} ${q}`, answer: d.x, hint: HINT_PARTS,
        solution: [`Цялото е ${d.N}. Делим го на ${d.k} равни части.`, `${oneOf(d.k)}: ${d.N} : ${d.k} = ${d.u}.`,
          d.m > 1 ? `${cap(P)}: ${d.u} · ${d.m} = ${d.x}.` : null, `Отговор: ${d.x}.`].filter(Boolean), meta: { g4: 'parts', kind, ...d, ctx: null } });
    }
    const [say, q] = d.ctx.whole(d.x, P, d.kid);
    return numberItem({ key: `parts:whole:${d.k}:${d.m}:${d.u}:${PART_CTX.indexOf(d.ctx)}`, question: `${say} ${q}`, answer: d.N, hint: HINT_PARTS,
      solution: wholeLines(d), meta: { g4: 'parts', kind, ...d, ctx: null } });
  }
  if (kind === 'rest') {
    for (let t = 0; t < 100; t++) {
      const k1 = rng.pick([2, 3, 4]), k2 = rng.pick([2, 3, 4]), w = between(rng, 2, 60);
      const rest1 = (k1 - 1) * w, N = k1 * w;
      if (rest1 % k2 || N > 600) continue;
      const R = (rest1 / k2) * (k2 - 1), kid = kids(rng, 1)[0].name, book = rng.chance(0.5);
      const unit = book ? 'страници' : 'евро';
      const question = book
        ? `${kid} чете книжка. Първия ден прочете ${partsOf(1, k1)} от нея, а втория ден — ${partsOf(1, k2)} от останалото. Остават още ${R} страници. Колко страници има книжката?`
        : `${kid} имаше някакви пари. Похарчи ${partsOf(1, k1)} от тях, после ${partsOf(1, k2)} от останалите и остана с ${R} евро. Колко евро имаше ${kid} в началото?`;
      const second = book ? 'втория ден' : 'второто харчене', first = book ? 'първия ден' : 'първото харчене';
      const lines = ['Тръгваме от края.',
        `След ${second} остават ${partsOf(k2 - 1, k2)} от това, което е имало преди него, и това са ${R}.`,
        k2 - 1 > 1 ? `${oneOf(k2)}: ${R} : ${k2 - 1} = ${R / (k2 - 1)}. Преди ${second}: ${R / (k2 - 1)} · ${k2} = ${rest1}.` : `Преди ${second}: ${R} · 2 = ${rest1}.`,
        `След ${first} остават ${partsOf(k1 - 1, k1)} от цялото, и това са ${rest1}.`,
        k1 - 1 > 1 ? `${oneOf(k1)}: ${rest1} : ${k1 - 1} = ${w}. Цялото: ${w} · ${k1} = ${N}.` : `Цялото: ${rest1} · 2 = ${N}.`,
        `Проверка: ${N} − ${N / k1} = ${rest1}, ${rest1} − ${rest1 / k2} = ${R} ✔`, `Отговор: ${N} ${unit}.`];
      return numberItem({ key: `parts:rest:${k1}:${k2}:${w}:${book}`, question, answer: N, unit: book ? null : 'евро',
        hint: 'Тръгни от края. Ако е изхарчена третинка, остават две третинки.', solution: lines, meta: { g4: 'parts', kind, k1, k2, R, N } });
    }
    return null;
  }
  if (kind === 'compare') {
    const [k2, k1] = rng.pick([[2, 3], [2, 4], [3, 4]]), u = between(rng, 2, 40), D = (k1 - k2) * u;
    const [A, B] = kids(rng, 2).map((x) => x.name), [th, thDef] = rng.pick([['топчета', 'топчетата'], ['картички', 'картичките'], ['марки', 'марките'], ['стикерчета', 'стикерчетата']]);
    const ans = k2 * u, dp = k1 - k2;
    return numberItem({ key: `parts:cmp:${k1}:${k2}:${u}`, answer: ans, hint: 'Една третинка (или половината) е 1 част. Колко части има всяко дете?',
      figure: bars([{ label: A, parts: Array.from({ length: k1 }, () => ({ len: 1, label: '' })) }, { label: B, parts: Array.from({ length: k2 }, () => ({ len: 1, label: '' })) }]),
      question: `${cap(partsOf(1, k1))} от ${thDef} на ${A} са колкото ${partsOf(1, k2)} от ${thDef} на ${B}. ${A} има с ${D} ${th} повече от ${B}. Колко ${th} има ${B}?`,
      solution: [`Наричаме това еднакво количество 1 част. ${A} има ${k1} части, ${B} има ${k2} части.`,
        `Разликата е ${dp} ${dp === 1 ? 'част' : 'части'} и тя е ${D}.`, dp === 1 ? `Една част е ${D}.` : `Една част: ${D} : ${dp} = ${u}.`,
        `${B} има ${u} · ${k2} = ${ans}, а ${A} има ${u} · ${k1} = ${k1 * u}.`, `Проверка: ${k1 * u} − ${ans} = ${D} ✔`, `Отговор: ${ans}.`],
      meta: { g4: 'parts', kind, k1, k2, D, ans } });
  }
  // sum2: a part and another part of the same number
  const [k1, k2, L] = rng.pick([[2, 3, 6], [2, 4, 4], [3, 4, 12], [2, 10, 10]]), u = between(rng, 2, Math.floor(600 / L));
  const N = L * u, p = L / k1 + L / k2, S = p * u;
  return numberItem({ key: `parts:sum2:${k1}:${k2}:${u}`, answer: N, hint: `Раздели числото на ${L} равни части. Колко части е всяка от двете?`,
    question: `${cap(partsOf(1, k1))} от едно число и ${partsOf(1, k2)} от същото число са общо ${S}. Кое е числото?`,
    solution: [`Делим числото на ${L} равни части: ${L} се дели и на ${k1}, и на ${k2}.`,
      `${oneOf(k1)} е ${L / k1} ${L / k1 === 1 ? 'част' : 'части'}, ${oneOf(k2).toLowerCase()} е ${L / k2} ${L / k2 === 1 ? 'част' : 'части'}.`,
      `Заедно: ${L / k1} + ${L / k2} = ${p} части, и те са ${S}.`, `Една част: ${S} : ${p} = ${u}.`, `Числото: ${u} · ${L} = ${N}.`,
      `Проверка: ${N} : ${k1} = ${N / k1}, ${N} : ${k2} = ${N / k2}, ${N / k1} + ${N / k2} = ${S} ✔`, `Отговор: ${N}.`],
    meta: { g4: 'parts', kind, k1, k2, S, N } });
}

export function partsGuided(rng) {
  const d = partData(rng, true), P = partsOf(d.m, d.k);
  const [say, q] = d.ctx.whole(d.x, P, d.kid);
  return stepsItem({ key: `gparts:${d.k}:${d.m}:${d.u}:${PART_CTX.indexOf(d.ctx)}`, question: `${say} ${q}`,
    steps: [{ q: `${cap(P)} са ${d.x}. Колко е ${PART[d.k].sg}?`, a: d.u, hint: `${d.x} : ${d.m}` },
      { q: `Цялото е ${d.k} ${PART[d.k].pl}. Колко е цялото?`, a: d.N, hint: `${d.u} · ${d.k}` }],
    solution: wholeLines(d), meta: { g4: 'parts', kind: 'whole', ...d, ctx: null } });
}

// --- задачи с движение ---------------------------------------------------------------------------------
const VEH = [
  { sg: 'кола', one: 'Една кола', def: 'колата', obj: 'колата', rel: 'която', lo: 5, hi: 9 },
  { sg: 'камион', one: 'Един камион', def: 'камионът', obj: 'камиона', rel: 'който', lo: 4, hi: 7 },
  { sg: 'автобус', one: 'Един автобус', def: 'автобусът', obj: 'автобуса', rel: 'който', lo: 5, hi: 8 },
  { sg: 'влак', one: 'Един влак', def: 'влакът', obj: 'влака', rel: 'който', lo: 6, hi: 12 },
];
/** Two different vehicles with different numbers of km per hour (tens). */
function twoVeh(rng) {
  const [A, B] = rng.sample(VEH, 2);
  let v1 = 10 * between(rng, A.lo, A.hi), v2 = 10 * between(rng, B.lo, B.hi);
  if (v1 === v2) v2 += 10;
  return { A, B, v1, v2 };
}
const per = (v) => `изминава по ${v} км за час`;
const HINT_MEET = 'С колко километра се приближават двете превозни средства за 1 час?';

function meetData(rng) {
  const { A, B, v1, v2 } = twoVeh(rng), t = between(rng, 2, 6);
  return { A, B, v1, v2, t, D: (v1 + v2) * t };
}
const meetText = ({ A, B, v1, v2, D }) => `Разстоянието между градовете А и Б е ${D} км. От А към Б тръгна ${A.sg}, ${A.rel} ${per(v1)}. В същото време от Б към А тръгна ${B.sg}, ${B.rel} ${per(v2)}.`;
const meetLines = ({ A, B, v1, v2, t, D }) => [`За 1 час ${A.def} и ${B.def} се приближават с ${v1} + ${v2} = ${v1 + v2} км.`,
  `Целия път от ${D} км изминават заедно за ${D} : ${v1 + v2} = ${t} ${hours(t)}.`,
  `Проверка: ${A.def} изминава ${v1} · ${t} = ${v1 * t} км, ${B.def} изминава ${v2} · ${t} = ${v2 * t} км, ${v1 * t} + ${v2 * t} = ${D} ✔`];

export function move(rng, level) {
  const kind = level === 'easy' ? rng.pick(['time2', 'meet', 'meetD']) : rng.pick(['late', 'apart', 'meetLate', 'where']);
  if (kind === 'time2') {
    const V = rng.pick(VEH), v = 10 * between(rng, V.lo, V.hi), t1 = between(rng, 2, 5);
    let t2 = between(rng, 2, 9);
    if (t2 === t1) t2 = t1 + 4;
    return numberItem({ key: `move:time2:${VEH.indexOf(V)}:${v}:${t1}:${t2}`, answer: t2, unit: hours(t2), hint: 'Колко километра изминава за 1 час?',
      question: `${V.one} измина ${v * t1} км за ${t1} часа. За колко часа ще измине ${v * t2} км, ако се движи все така?`,
      solution: [`За 1 час: ${v * t1} : ${t1} = ${v} км.`, `${v * t2} км ще измине за ${v * t2} : ${v} = ${t2} ${hours(t2)}.`, `Отговор: ${t2} ${hours(t2)}.`],
      meta: { g4: 'move', kind, D: v * t2, v, t: t2 } });
  }
  if (kind === 'meet' || kind === 'meetD') {
    const d = meetData(rng);
    if (kind === 'meet') {
      return numberItem({ key: `move:meet:${d.v1}:${d.v2}:${d.t}`, figure: road(`${d.D} км`, 'meet'), answer: d.t, unit: hours(d.t), hint: HINT_MEET,
        question: `${meetText(d)} След колко часа ще се срещнат?`, solution: [...meetLines(d), `Отговор: след ${d.t} ${hours(d.t)}.`],
        meta: { g4: 'move', kind, D: d.D, v: d.v1 + d.v2, t: d.t } });
    }
    return numberItem({ key: `move:meetD:${d.v1}:${d.v2}:${d.t}`, figure: road('? км', 'meet'), answer: d.D, unit: 'км', hint: HINT_MEET,
      question: `От град А към град Б тръгна ${d.A.sg}, ${d.A.rel} ${per(d.v1)}. В същото време от Б към А тръгна ${d.B.sg}, ${d.B.rel} ${per(d.v2)}. Те се срещнаха след ${d.t} часа. Колко километра е разстоянието между А и Б?`,
      solution: [`За 1 час ${d.A.def} и ${d.B.def} се приближават с ${d.v1} + ${d.v2} = ${d.v1 + d.v2} км.`, `За ${d.t} часа: ${d.v1 + d.v2} · ${d.t} = ${d.D} км.`,
        `Отговор: ${d.D} км.`], meta: { g4: 'move', kind, D: d.D, v: d.v1 + d.v2, t: d.t } });
  }
  if (kind === 'late') {
    for (let t = 0; t < 100; t++) {
      const [S, F] = rng.sample(VEH, 2), v1 = 10 * between(rng, S.lo, S.hi), v2 = 10 * between(rng, F.lo, F.hi), h = between(rng, 1, 3);
      if (v2 <= v1) continue;
      const lead = v1 * h, d = v2 - v1;
      if (lead % d) continue;
      const x = lead / d;
      if (x > 8) continue;
      return numberItem({ key: `move:late:${v1}:${v2}:${h}`, figure: road('', 'chase'), answer: x, unit: hours(x),
        hint: 'Колко километра е напред първият, когато тръгва вторият? С колко километра намалява разстоянието между тях всеки час?',
        question: `От град А тръгна ${S.sg}, ${S.rel} ${per(v1)}. След ${h} ${hours(h)} от А по същия път тръгна ${F.sg}, ${F.rel} ${per(v2)}. След колко часа от тръгването си ${F.def} ще настигне ${S.obj}?`,
        solution: [`За първите ${h} ${hours(h)} ${S.def} изминава ${v1} · ${h} = ${lead} км. Толкова е напред, когато тръгва ${F.def}.`,
          `Всеки час разстоянието между тях намалява с ${v2} − ${v1} = ${d} км.`, `${lead} : ${d} = ${x} ${hours(x)}.`,
          `Проверка: за ${x} ${hours(x)} ${F.def} изминава ${v2} · ${x} = ${v2 * x} км, а ${S.def} изминава общо ${v1} · ${h + x} = ${v1 * (h + x)} км ✔`,
          `Отговор: след ${x} ${hours(x)}.`], meta: { g4: 'move', kind, D: lead, v: d, t: x } });
    }
    return null;
  }
  if (kind === 'apart') {
    const [A, B] = kids(rng, 2).map((k) => k.name), v1 = between(rng, 10, 20), v2 = between(rng, 10, 20), t = between(rng, 2, 6), D = (v1 + v2) * t;
    return numberItem({ key: `move:apart:${v1}:${v2}:${t}`, figure: road('', 'apart'), answer: t, unit: hours(t), hint: 'С колко километра се отдалечават един от друг за 1 час?',
      question: `${A} и ${B} тръгнаха с колела едновременно от едно и също място в противоположни посоки. ${A} ${per(v1)}, а ${B} — по ${v2} км за час. След колко часа разстоянието между тях ще е ${D} км?`,
      solution: [`За 1 час двамата се отдалечават един от друг с ${v1} + ${v2} = ${v1 + v2} км.`, `${D} : ${v1 + v2} = ${t} ${hours(t)}.`,
        `Проверка: ${v1} · ${t} + ${v2} · ${t} = ${v1 * t} + ${v2 * t} = ${D} ✔`, `Отговор: след ${t} ${hours(t)}.`], meta: { g4: 'move', kind, D, v: v1 + v2, t } });
  }
  if (kind === 'meetLate') {
    const { A, B, v1, v2 } = twoVeh(rng), h = between(rng, 1, 3), t = between(rng, 1, 5), D = v1 * h + (v1 + v2) * t;
    return numberItem({ key: `move:mlate:${v1}:${v2}:${h}:${t}`, figure: road(`${D} км`, 'meet'), answer: t, unit: hours(t), hint: 'Колко е разстоянието между тях, когато тръгва вторият?',
      question: `Разстоянието между градовете А и Б е ${D} км. От А към Б тръгна ${A.sg}, ${A.rel} ${per(v1)}. След ${h} ${hours(h)} от Б към А тръгна ${B.sg}, ${B.rel} ${per(v2)}. След колко часа от тръгването на ${B.obj} ще се срещнат?`,
      solution: [`За първите ${h} ${hours(h)} ${A.def} изминава ${v1} · ${h} = ${v1 * h} км.`, `Когато тръгва ${B.def}, между тях остават ${D} − ${v1 * h} = ${D - v1 * h} км.`,
        `Оттам нататък се приближават с ${v1} + ${v2} = ${v1 + v2} км за час: ${D - v1 * h} : ${v1 + v2} = ${t} ${hours(t)}.`,
        `Проверка: ${A.def} изминава ${v1} · ${h + t} = ${v1 * (h + t)} км, ${B.def} изминава ${v2} · ${t} = ${v2 * t} км, общо ${D} км ✔`,
        `Отговор: след ${t} ${hours(t)}.`], meta: { g4: 'move', kind, D: D - v1 * h, v: v1 + v2, t } });
  }
  // where: how far from А they meet
  const d = meetData(rng), ans = d.v1 * d.t;
  return numberItem({ key: `move:where:${d.v1}:${d.v2}:${d.t}`, figure: road(`${d.D} км`, 'meet'), answer: ans, unit: 'км', hint: 'Първо намери след колко часа ще се срещнат.',
    question: `${meetText(d)} На колко километра от А ще се срещнат?`,
    solution: [...meetLines(d), `До срещата ${d.A.def} е изминал${d.A.sg === 'кола' ? 'а' : ''} ${d.v1} · ${d.t} = ${ans} км от А.`, `Отговор: ${ans} км.`],
    meta: { g4: 'move', kind, D: d.D, v: d.v1 + d.v2, t: d.t, where: ans, v1: d.v1 } });
}

export function moveGuided(rng) {
  const d = meetData(rng);
  return stepsItem({ key: `gmove:${d.v1}:${d.v2}:${d.t}`, figure: road(`${d.D} км`, 'meet'), question: `${meetText(d)} След колко часа ще се срещнат?`,
    steps: [{ q: 'С колко километра се приближават за 1 час?', a: d.v1 + d.v2, hint: `${d.v1} + ${d.v2}` },
      { q: 'След колко часа ще се срещнат?', a: d.t, hint: `${d.D} : ${d.v1 + d.v2}` }],
    solution: [...meetLines(d), `Отговор: след ${d.t} ${hours(d.t)}.`], meta: { g4: 'move', kind: 'meet', D: d.D, v: d.v1 + d.v2, t: d.t } });
}

// --- сбор по двойки ------------------------------------------------------------------------------------
const HINT_SUMS = 'Събери първото с последното, второто с предпоследното… Колко такива двойки има?';
/** The worked lines for a + (a + d) + … + b with k numbers. */
const twiceLines = (a, b, k, d) => [
  d > 1 || a > 1 ? `Първо броим числата: от ${a} до ${b} има ${b} − ${a} = ${b - a}${d > 1 ? `, това са ${b - a} : ${d} = ${(b - a) / d} стъпки по ${d}` : ' стъпки'}. Числата са с 1 повече: ${k}.` : null,
  'Пишем сбора два пъти: веднъж отпред назад и веднъж отзад напред.',
  `Числата едно под друго дават винаги един и същ сбор: ${a} + ${b} = ${a + b}, ${a + d} + ${b - d} = ${a + b}, …`,
  `Такива двойки са ${k}: двата сбора заедно са ${k} · ${a + b} = ${k * (a + b)}.`,
  `Един сбор е половината: ${k * (a + b)} : 2 = ${(k * (a + b)) / 2}.`,
].filter(Boolean);
const shown = (a, d, b) => `${a} + ${a + d} + ${a + 2 * d} + … + ${b}`;

export function sums(rng, level) {
  const kind = level === 'easy' ? rng.pick(['gauss', 'range']) : rng.pick(['step', 'odds', 'consec', 'count']);
  if (kind === 'gauss' || kind === 'range') {
    const a = kind === 'gauss' ? 1 : between(rng, 2, 60), k = kind === 'gauss' ? between(rng, 10, 100) : between(rng, 6, 60), b = a + k - 1, ans = (k * (a + b)) / 2;
    return numberItem({ key: `sums:${kind}:${a}:${b}`, question: `Колко е сборът ${shown(a, 1, b)}?`, answer: ans, hint: HINT_SUMS,
      solution: [...twiceLines(a, b, k, 1), `Отговор: ${ans}.`], meta: { g4: 'sums', kind, a, d: 1, k } });
  }
  if (kind === 'step' || kind === 'odds') {
    const d = kind === 'odds' ? 2 : between(rng, 2, 5), a = kind === 'odds' ? 1 : between(rng, 1, 20), k = between(rng, 6, kind === 'odds' ? 40 : 30), b = a + (k - 1) * d;
    const ans = (k * (a + b)) / 2;
    return numberItem({ key: `sums:${kind}:${a}:${d}:${k}`, question: `Колко е сборът ${shown(a, d, b)}?`, answer: ans, hint: HINT_SUMS,
      solution: [...twiceLines(a, b, k, d), kind === 'odds' ? `Виж: сборът на първите ${k} нечетни числа е ${k} · ${k}. (1 + 3 = 2 · 2, 1 + 3 + 5 = 3 · 3, …)` : null, `Отговор: ${ans}.`].filter(Boolean),
      meta: { g4: 'sums', kind, a, d, k } });
  }
  if (kind === 'count') {
    const d = between(rng, 2, 9), a = between(rng, 1, 20), k = between(rng, 10, 80), b = a + (k - 1) * d;
    return numberItem({ key: `sums:count:${a}:${d}:${k}`, question: `Колко числа има в редицата ${a}, ${a + d}, ${a + 2 * d}, …, ${b}?`, answer: k,
      hint: 'Колко стъпки има от първото до последното число? Числата са с 1 повече от стъпките.',
      solution: [`Всяко следващо число е с ${d} по-голямо.`, `От ${a} до ${b}: ${b} − ${a} = ${b - a}, това са ${b - a} : ${d} = ${k - 1} стъпки.`,
        `Числата са с 1 повече от стъпките (като стълбовете на ограда): ${k - 1} + 1 = ${k}.`, `Отговор: ${k}.`], meta: { g4: 'sums', kind, a, d, k, b } });
  }
  // consec: k consecutive numbers with a given sum
  const k = rng.pick([3, 5]), m = between(rng, 10, 300), S = k * m, big = rng.chance(0.5), h = (k - 1) / 2, ans = big ? m + h : m - h;
  const nums = Array.from({ length: k }, (_, i) => m - h + i);
  return numberItem({ key: `sums:consec:${k}:${m}:${big}`, answer: ans, hint: 'Ако вземеш от най-голямото и дадеш на най-малкото, всички стават равни на средното число.',
    question: `Сборът на ${k === 3 ? 'три' : 'пет'} последователни числа е ${S}. Кое е най-${big ? 'голямото' : 'малкото'} от тях?`,
    solution: [`Последователните числа са едно след друго: всяко е с 1 по-голямо от предишното.`,
      `Най-голямото е с ${h} повече от средното, а най-малкото — с ${h} по-малко. Ако изравним, всички стават колкото средното.`,
      `Средното число: ${S} : ${k} = ${m}.`, `Числата са ${nums.join(', ')}.`, `Проверка: ${nums.join(' + ')} = ${S} ✔`, `Отговор: ${ans}.`],
    meta: { g4: 'sums', kind, k, S, big } });
}

export function sumsGuided(rng) {
  const n = 2 * between(rng, 5, 25), ans = (n * (n + 1)) / 2;
  return stepsItem({ key: `gsums:${n}`, question: `Колко е сборът 1 + 2 + 3 + … + ${n}? Събираме по двойки.`,
    steps: [{ q: `Колко е 1 + ${n}?`, a: n + 1, hint: 'Първото и последното число.' },
      { q: `А 2 + ${n - 1}?`, a: n + 1, hint: 'Второто и предпоследното число.' },
      { q: `Колко такива двойки има в числата от 1 до ${n}?`, a: n / 2, hint: `${n} числа, по 2 в двойка.` },
      { q: 'Колко е сборът?', a: ans, hint: `${n / 2} двойки по ${n + 1}` }],
    solution: [`Събираме първото с последното, второто с предпоследното…: всяка двойка дава ${n + 1}.`, `Числата са ${n}, двойките са ${n} : 2 = ${n / 2}.`,
      `Сборът: ${n / 2} · ${n + 1} = ${ans}.`, `Отговор: ${ans}.`], meta: { g4: 'sums', kind: 'gauss', a: 1, d: 1, k: n } });
}

// --- лице и обиколка -----------------------------------------------------------------------------------
const HINT_AREA = 'Обиколката е сборът от всички страни. Лицето на правоъгълник е дължината по ширината.';
const sqLines = (s) => [`Квадратът има 4 равни страни: ${4 * s} : 4 = ${s} см.`, `Лице: ${s} · ${s} = ${s * s} кв. см.`];

export function area(rng, level) {
  const kind = level === 'easy' ? rng.pick(['sqP2A', 'sqA2P', 'rect', 'rectP']) : rng.pick(['row', 'stairs', 'maxP', 'minP', 'cut']);
  if (kind === 'sqP2A') {
    const s = between(rng, 3, 25);
    return numberItem({ key: `area:sqP2A:${s}`, question: `Обиколката на един квадрат е ${4 * s} см. Колко квадратни сантиметра е лицето му?`, answer: s * s, unit: 'кв. см',
      hint: 'Първо намери страната на квадрата.', solution: [...sqLines(s), `Отговор: ${s * s} кв. см.`], meta: { g4: 'area', kind, s } });
  }
  if (kind === 'sqA2P') {
    const s = between(rng, 2, 15);
    return numberItem({ key: `area:sqA2P:${s}`, question: `Лицето на един квадрат е ${s * s} кв. см. Колко сантиметра е обиколката му?`, answer: 4 * s, unit: 'см',
      hint: 'Кое число, умножено по себе си, дава лицето?', solution: [`Кое число по себе си дава ${s * s}? ${s} · ${s} = ${s * s}, значи страната е ${s} см.`,
        `Обиколка: 4 · ${s} = ${4 * s} см.`, `Отговор: ${4 * s} см.`], meta: { g4: 'area', kind, s } });
  }
  if (kind === 'rect' || kind === 'rectP') {
    const a = between(rng, 2, 20);
    let b = between(rng, 2, 30);
    if (b === a) b += 1;
    if (kind === 'rect') {
      return numberItem({ key: `area:rect:${a}:${b}`, question: `Лицето на един правоъгълник е ${a * b} кв. см, а едната му страна е ${a} см. Колко сантиметра е обиколката му?`,
        answer: 2 * (a + b), unit: 'см', hint: HINT_AREA,
        solution: [`Другата страна: ${a * b} : ${a} = ${b} см.`, `Обиколка: 2 · (${a} + ${b}) = ${2 * (a + b)} см.`, `Отговор: ${2 * (a + b)} см.`], meta: { g4: 'area', kind, a, b } });
    }
    return numberItem({ key: `area:rectP:${a}:${b}`, question: `Обиколката на един правоъгълник е ${2 * (a + b)} см, а едната му страна е ${a} см. Колко квадратни сантиметра е лицето му?`,
      answer: a * b, unit: 'кв. см', hint: HINT_AREA,
      solution: [`Две съседни страни заедно са половината от обиколката: ${2 * (a + b)} : 2 = ${a + b} см.`, `Другата страна: ${a + b} − ${a} = ${b} см.`,
        `Лице: ${a} · ${b} = ${a * b} кв. см.`, `Отговор: ${a * b} кв. см.`], meta: { g4: 'area', kind, a, b } });
  }
  if (kind === 'row') {
    const k = between(rng, 2, 6), s = between(rng, 2, 12), P = 2 * (k + 1) * s, ans = k * s * s;
    return numberItem({ key: `area:row:${k}:${s}`, figure: grid(k, 1), answer: ans, unit: 'кв. см', hint: 'Колко страни на квадратче има по обиколката на правоъгълника?',
      question: `Правоъгълникът на чертежа е съставен от ${k} еднакви квадратчета. Обиколката му е ${P} см. Колко квадратни сантиметра е лицето му?`,
      solution: [`Дългата страна е ${k} страни на квадратче, късата е 1 страна. По обиколката има 2 · (${k} + 1) = ${2 * (k + 1)} страни на квадратче.`,
        `Една страна на квадратче: ${P} : ${2 * (k + 1)} = ${s} см.`, `Лице на едно квадратче: ${s} · ${s} = ${s * s} кв. см. На всичките ${k}: ${s * s} · ${k} = ${ans} кв. см.`,
        `Отговор: ${ans} кв. см.`], meta: { g4: 'area', kind, k, s } });
  }
  if (kind === 'stairs') {
    const n = between(rng, 3, 6), s = between(rng, 1, 10), side = n * s, ans = 4 * side;
    return numberItem({ key: `area:stairs:${n}:${s}`, figure: stairs(n), answer: ans, unit: 'см', hint: 'Премести отсечките на стъпалата: на коя страна стават равни?',
      question: `Фигурата на чертежа е направена от квадратчета със страна ${s} см. Колко сантиметра е обиколката ѝ?`,
      solution: [`Долната страна е ${n} квадратчета: ${n} · ${s} = ${side} см. Дясната страна също е ${n} квадратчета: ${side} см.`,
        `Хоризонталните отсечки на стъпалата отгоре заедно са колкото долната страна: ${side} см.`,
        `Вертикалните отсечки отляво (и лявата страна) заедно са колкото дясната страна: ${side} см.`,
        `Обиколка: ${side} + ${side} + ${side} + ${side} = ${ans} см, колкото обиколката на квадрат със страна ${side} см.`, `Отговор: ${ans} см.`],
      meta: { g4: 'area', kind, n, s } });
  }
  if (kind === 'maxP' || kind === 'minP') {
    const S = rng.pick([12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48, 50, 54, 56, 60, 64, 72, 80, 90, 96]);
    const pairs = [];
    for (let a = 1; a * a <= S; a++) if (S % a === 0) pairs.push([a, S / a]);
    const P = pairs.map(([a, b]) => 2 * (a + b)), big = kind === 'maxP', ans = big ? Math.max(...P) : Math.min(...P);
    return numberItem({ key: `area:${kind}:${S}`, answer: ans, unit: 'см', hint: 'Изброй по ред всички двойки цели числа, които умножени дават лицето.',
      question: `Един правоъгълник има лице ${S} кв. см, а страните му са цял брой сантиметри. Колко сантиметра е най-${big ? 'голямата' : 'малката'} възможна обиколка?`,
      solution: ['Изброяваме по ред страните, които умножени дават лицето:', ...pairs.map(([a, b], i) => `${a} и ${b} см: обиколка 2 · (${a} + ${b}) = ${P[i]} см.`),
        big ? 'Колкото по-дълъг и тесен е правоъгълникът, толкова по-голяма е обиколката.' : 'Колкото по-близо са страните една до друга, толкова по-малка е обиколката.',
        `Отговор: ${ans} см.`], meta: { g4: 'area', kind, S } });
  }
  // cut: a square cut into two rectangles
  const a = between(rng, 6, 30), x = between(rng, 1, a - 1), P1 = 2 * (a + x), ans = 2 * (2 * a - x);
  return numberItem({ key: `area:cut:${a}:${x}`, answer: ans, unit: 'см', hint: 'Каква е общата страна на двата правоъгълника? Намери другата страна на първия.',
    question: `Квадрат със страна ${a} см е разрязан с една права линия на два правоъгълника. Обиколката на единия правоъгълник е ${P1} см. Колко сантиметра е обиколката на другия?`,
    solution: [`И двата правоъгълника имат по една страна ${a} см, колкото страната на квадрата.`,
      `При първия: ${P1} : 2 = ${a + x}, другата му страна е ${a + x} − ${a} = ${x} см.`, `Другата страна на втория: ${a} − ${x} = ${a - x} см.`,
      `Обиколка на втория: 2 · (${a} + ${a - x}) = ${ans} см.`, `Проверка: двете обиколки заедно са ${P1} + ${ans} = ${P1 + ans} = 6 · ${a} ✔`, `Отговор: ${ans} см.`],
    meta: { g4: 'area', kind, a, x } });
}

export function areaGuided(rng) {
  const s = between(rng, 3, 25);
  return stepsItem({ key: `garea:${s}`, question: `Обиколката на един квадрат е ${4 * s} см. Колко квадратни сантиметра е лицето му?`,
    steps: [{ q: 'Колко сантиметра е страната на квадрата?', a: s, hint: `Квадратът има 4 равни страни: ${4 * s} : 4.` },
      { q: 'Колко квадратни сантиметра е лицето?', a: s * s, hint: `${s} · ${s}` }],
    solution: [...sqLines(s), `Отговор: ${s * s} кв. см.`], meta: { g4: 'area', kind: 'sqP2A', s } });
}

// --- повторение през равни стъпки ----------------------------------------------------------------------
const BEADS = [{ n: 'червено', pl: 'червени' }, { n: 'синьо', pl: 'сини' }, { n: 'жълто', pl: 'жълти' }, { n: 'зелено', pl: 'зелени' }, { n: 'бяло', pl: 'бели' }];
const HINT_PERIOD = 'Колко е дълго едно повторение? Колко цели повторения има и колко остават след тях?';
/** "N = q · L + r" and what it means for place N. */
const divLines = (N, L, what) => {
  const q = Math.floor(N / L), r = N % L;
  return r ? [`${N} = ${q} · ${L} + ${r}.`, `След ${q} цели повторения (${q * L} ${what}) идват още ${r}: търсим място ${r} в повторението.`]
    : [`${N} = ${q} · ${L}: точно ${q} цели повторения. Търсим последното място в повторението.`];
};
const placeIn = (N, L) => ((N - 1) % L) + 1;
/** Last digits of b, b·b, b·b·b, … until they repeat. */
export function lastCycle(b) {
  const out = [];
  let v = b % 10;
  while (!out.includes(v)) { out.push(v); v = (v * b) % 10; }
  return out;
}

export function period(rng, level) {
  const kind = level === 'easy' ? rng.pick(['beads', 'digit', 'count']) : rng.pick(['last', 'clock', 'nth', 'count']);
  const kid = kids(rng, 1)[0].name;
  if (kind === 'beads') {
    const L = between(rng, 3, 5), cols = rng.sample(BEADS, Math.min(L, 4));
    const block = Array.from({ length: L }, (_, i) => cols[i % cols.length]);
    if (L === 5) [block[3], block[4]] = [block[4], block[3]];
    const N = between(rng, 20, 199), p = placeIn(N, L), ans = block[p - 1].n;
    const seq = [...block, ...block].map((b) => b.n).join(', ');
    return choiceItem(rng, { key: `per:beads:${block.map((b) => b.n[0]).join('')}:${N}`, right: ans, wrongs: cols.map((c) => c.n).filter((x) => x !== ans), keepOrder: true, order: cols.map((c) => c.n),
      question: `${kid} нанизва мъниста в този ред: ${seq} и така нататък. Какъв цвят е мънистото с номер ${N}?`, hint: HINT_PERIOD,
      solution: [`Цветовете се повтарят през ${L}: ${block.map((b) => b.n).join(', ')}.`, ...divLines(N, L, 'мъниста'), `На място ${p} в повторението е ${ans}.`, `Отговор: ${ans}.`],
      meta: { g4: 'period', kind, block: block.map((b) => b.n), N } });
  }
  if (kind === 'digit') {
    const L = between(rng, 3, 6), block = rng.sample([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].slice(1), L).join(''), N = between(rng, 20, 300), p = placeIn(N, L), ans = Number(block[p - 1]);
    return numberItem({ key: `per:digit:${block}:${N}`, answer: ans, hint: HINT_PERIOD,
      question: `Пишем цифрите ${block} отново и отново, без интервали: ${block.repeat(3)}… Коя цифра стои на място номер ${N}?`,
      solution: [`Цифрите се повтарят през ${L}.`, ...divLines(N, L, 'цифри'), `На място ${p} в ${block} е цифрата ${ans}.`, `Отговор: ${ans}.`],
      meta: { g4: 'period', kind, block, N } });
  }
  if (kind === 'count') {
    const L = between(rng, 3, 5), cols = rng.sample(BEADS, 2), X = cols[0];
    const block = rng.shuffle([X, X, ...Array.from({ length: L - 2 }, () => cols[1])]);
    const N = level === 'easy' ? between(rng, 20, 100) : between(rng, 101, 999), q = Math.floor(N / L), r = N % L;
    const inBlock = block.filter((b) => b === X).length, inRest = block.slice(0, r).filter((b) => b === X).length, ans = q * inBlock + inRest;
    return numberItem({ key: `per:count:${block.map((b) => b.n[0]).join('')}:${N}`, answer: ans, hint: 'Колко такива мъниста има в едно повторение? Колко са целите повторения?',
      question: `${kid} нанизва мъниста в този ред: ${[...block, ...block].map((b) => b.n).join(', ')} и така нататък. Колко ${X.pl} мъниста има сред първите ${N}?`,
      solution: [`Цветовете се повтарят през ${L}: ${block.map((b) => b.n).join(', ')}. В едно повторение има ${inBlock} ${X.pl}.`,
        `${N} = ${q} · ${L} + ${r}: ${q} цели повторения${r ? ` и още ${r} ${r === 1 ? 'мънисто' : 'мъниста'}` : ''}.`,
        `В целите повторения: ${q} · ${inBlock} = ${q * inBlock}.`, r ? `В последните ${r}: ${inRest}.` : null, `Общо: ${ans}.`, `Отговор: ${ans}.`].filter(Boolean),
      meta: { g4: 'period', kind, block: block.map((b) => b.n), X: X.n, N } });
  }
  if (kind === 'last') {
    const b = rng.pick([2, 3, 4, 7, 8, 9]), n = between(rng, 10, 60), cyc = lastCycle(b), L = cyc.length, p = placeIn(n, L), ans = cyc[p - 1];
    return numberItem({ key: `per:last:${b}:${n}`, answer: ans, hint: 'Гледай само последната цифра след всяко умножение. Кога започва да се повтаря?',
      question: `Умножаваме ${n} числа, всяко от които е ${b}: ${b} · ${b} · ${b} · … · ${b}. Коя е последната цифра на произведението?`,
      solution: [`Последната цифра зависи само от последните цифри. Умножаваме по ${b} и гледаме само нея: ${cyc.join(', ')}, после пак ${cyc[0]}, …`,
        `Последните цифри се повтарят през ${L}.`, ...divLines(n, L, 'множителя'), `На място ${p} в ${cyc.join(', ')} е ${ans}.`, `Отговор: ${ans}.`],
      meta: { g4: 'period', kind, b, n } });
  }
  if (kind === 'clock') {
    const h0 = between(rng, 1, 12), n = between(rng, 20, 400), r = n % 12, s = h0 + r, ans = s > 12 ? s - 12 : s;
    return numberItem({ key: `per:clock:${h0}:${n}`, answer: ans, hint: 'На всеки 12 часа стрелките показват пак същото.',
      question: `Часовник със стрелки показва ${h0} ${hours(h0)}. Колко часа ще показва след ${n} часа?`,
      solution: ['Стрелките показват едно и също на всеки 12 часа.', `${n} = ${Math.floor(n / 12)} · 12 + ${r}.`,
        r ? `След ${n - r} часа часовникът пак показва ${h0}, после още ${r}: ${h0} + ${r} = ${s}${s > 12 ? `, а на часовника това е ${ans}` : ''}.` : `${n} часа са цели обиколки на стрелката: пак ${h0}.`,
        `Отговор: ${ans}.`], meta: { g4: 'period', kind, h0, n } });
  }
  // nth: the digit at place N in 123456789101112…
  const N = between(rng, 12, 189), m = N - 9, q = Math.floor(m / 2), r = m % 2;
  const num = r ? 10 + q : 9 + q, ans = Number(String(num)[r ? 0 : 1]);
  return numberItem({ key: `per:nth:${N}`, answer: ans, hint: 'Колко места заемат числата от 1 до 9? По колко места заема всяко двуцифрено число?',
    question: `Пишем числата 1, 2, 3, … едно след друго без интервали: 123456789101112131415… Коя цифра стои на място номер ${N}?`,
    solution: ['Числата от 1 до 9 заемат първите 9 места.', `Остават ${N} − 9 = ${m} места. Всяко двуцифрено число заема 2 места: ${m} = ${q} · 2${r ? ' + 1' : ''}.`,
      r ? `${q} цели двуцифрени числа (от 10 до ${9 + q}) и още 1 място: това е първата цифра на ${num}.` : `Това са ${q} цели двуцифрени числа: от 10 до ${num}. Мястото е последната цифра на ${num}.`,
      `Отговор: ${ans}.`], meta: { g4: 'period', kind, N } });
}
