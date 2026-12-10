/*! TeachMe — Математика · measuring games: Мерни единици, Часовник и календар, Пари, Части от цялото, Таблица · PolyForm Noncommercial 1.0.0 */
import { clock, money as moneyFig, fraction, dots, table as tableFig, pictureChart } from '../draw.js';
import { choice, forSkills, numberItem, P, wrongNums } from './util.js';
import { withUnit, money as moneyText } from '../text.js';
import { num, fmt } from '../arith.js';

export const UNIT_SKILLS = ['g1.meas.kilogram', 'g1.meas.cm_ops', 'g2.meas.dm_m', 'g2.meas.dm_m_ops', 'g2.meas.unit_ops', 'g2.meas.time_units',
  'g3.meas.mm_km', 'g3.meas.unit_ops', 'g3.meas.g_t', 'g3.meas.century', 'g3.meas.second'];

/** The skill's units that the child knows (grade ≤ the skill's), grouped by quantity. */
function unitsOf(ctx) {
  const U = ctx.content.unit;
  return (P(ctx).units || []).map((id) => U[id]).filter((u) => u && u.grade <= ctx.skill.grade);
}
/** Conversions between two of the skill's units: [{big, small, factor}] (lengths and masses from `base`, time from the list). */
export function conversionsOf(ctx) {
  const us = unitsOf(ctx), ids = new Set(us.map((u) => u.id)), out = [];
  for (const a of us) for (const b of us) {
    if (a.quantity === b.quantity && a.base > b.base && a.same_unit_ops !== false && b.same_unit_ops !== false) out.push({ big: a, small: b, factor: a.base / b.base });
  }
  for (const c of ctx.content.conversions) {
    if (ids.has(c.big) && ids.has(c.small) && c.grade <= ctx.skill.grade) out.push({ big: ctx.content.unit[c.big], small: ctx.content.unit[c.small], factor: c.factor });
  }
  return out;
}

/**
 * Two quantities to compare: [leftText, leftValue, rightText, rightValue, why]. Values are in the smaller unit.
 * Skills with one unit (кг, см) compare sums of the same unit.
 */
export function quantity(ctx) {
  const rng = ctx.rng, max = P(ctx).max, conv = conversionsOf(ctx);
  if (conv.length && rng.chance(0.85)) {
    const c = rng.pick(conv);
    const n = 1 + rng.int(Math.max(1, Math.min(9, Math.floor(max / c.factor))));
    if (n * c.factor > Math.max(max, 1000) * 10) return null;
    const exact = n * c.factor;
    const step = c.factor >= 100 ? c.factor / 10 : c.factor >= 10 ? 10 : 1;
    const m = rng.pick([exact, exact, exact - step * (1 + rng.int(3)), exact + step * (1 + rng.int(3)), n * 10, n * 100].filter((x) => Number.isInteger(x) && x > 0));
    const l = withUnit(n, c.big), r = withUnit(m, c.small);
    const flip = rng.chance(0.5);
    const why = `${withUnit(1, c.big)} = ${withUnit(c.factor, c.small)}, затова ${l} = ${withUnit(exact, c.small)}.`;
    return flip ? [r, m, l, exact, why] : [l, exact, r, m, why];
  }
  const us = unitsOf(ctx).filter((u) => u.same_unit_ops !== false);
  if (!us.length) return null;
  const u = rng.pick(us), lim = Math.min(max, 100);
  const a = 1 + rng.int(lim - 1), b = 1 + rng.int(Math.max(1, lim - a)), c = Math.max(1, a + b + rng.pick([0, 1, -1, 2, -2]));
  if (a + b > lim) return null;
  return [`${withUnit(a, u)} + ${withUnit(b, u)}`, a + b, withUnit(c, u), c, `${withUnit(a, u)} + ${withUnit(b, u)} = ${withUnit(a + b, u)}`];
}

// --- Мерни единици --------------------------------------------------------------------------------------------
function convert(ctx) {
  const rng = ctx.rng, conv = conversionsOf(ctx), max = Math.max(P(ctx).max, 1000);
  if (!conv.length) return null;
  const c = rng.pick(conv);
  const time = c.big.same_unit_ops === false;
  const n = 1 + rng.int(Math.max(1, Math.min(time ? 5 : 9, Math.floor(max / c.factor))));
  const up = !time && rng.chance(0.3) && c.factor <= 100;   // 300 см = _ м
  const ans = up ? n : n * c.factor;
  const display = up ? `${withUnit(n * c.factor, c.small)} = _ ${c.big.symbol}` : `${withUnit(n, c.big)} = _ ${c.small.count ? (ans === 1 ? c.small.sg : c.small.count) : c.small.symbol}`;
  const wrong = up ? [n * c.factor / 10, n * 10].filter((x) => x !== n) : [n * 10, n * 100, n * 1000, n * 60, n * 24].filter((x) => x !== ans);
  return numberItem(ctx, { answer: ans, question: 'Превърни.', display, key: `units:conv:${c.big.id}:${c.small.id}:${n}:${up}`,
    explain: `${withUnit(1, c.big)} = ${withUnit(c.factor, c.small)}.`, hint: { unitWrong: wrong, timeWrong: time ? [n * 100, n * 10].filter((x) => x !== ans) : [] } });
}

function mixed(ctx) {   // 2 м 35 см = _ см
  const conv = conversionsOf(ctx).filter((c) => c.factor === 10 || c.factor === 100 || c.factor === 1000 || c.factor === 60);
  if (!conv.length) return null;
  const rng = ctx.rng, c = rng.pick(conv), n = 1 + rng.int(4), r = 1 + rng.int(c.factor - 1);
  const ans = n * c.factor + r;
  if (ans > Math.max(P(ctx).max, 1000) * 10) return null;
  return numberItem(ctx, { answer: ans, question: 'Превърни.', display: `${withUnit(n, c.big)} и ${withUnit(r, c.small)} = _ ${c.small.count ? c.small.count : c.small.symbol}`,
    key: `units:mix:${c.big.id}:${n}:${r}`, explain: `${withUnit(n, c.big)} = ${withUnit(n * c.factor, c.small)}; ${num(n * c.factor)} + ${num(r)} = ${num(ans)}.`,
    hint: { unitWrong: [n * 10 + r, n * 100 + r, n + r].filter((x) => x !== ans), timeWrong: [n * 100 + r] } });
}

function sameUnitOp(ctx) {
  const rng = ctx.rng, p = P(ctx), us = unitsOf(ctx).filter((u) => u.same_unit_ops !== false);
  if (!us.length) return null;
  const u = rng.pick(us), max = p.max, op = rng.pick(p.ops || ['+', '-']);
  let a, b;
  if (op === '*') { a = 2 + rng.int(9); b = 2 + rng.int(8); if (a * b > max) return null; }
  else if (op === '/') { b = 2 + rng.int(8); a = b * (2 + rng.int(8)); if (a > max) return null; }
  else { a = 1 + rng.int(max - 1); b = 1 + rng.int(Math.max(1, max - 1)); if (op === '+' && a + b > max) return null; if (op === '-' && b >= a) return null; }
  const ans = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : a / b;
  const disp = op === '*' || op === '/' ? `${withUnit(a, u)} ${op === '*' ? '·' : ':'} ${b}` : `${withUnit(a, u)} ${op === '+' ? '+' : '−'} ${withUnit(b, u)}`;
  return numberItem(ctx, { answer: ans, question: 'Пресметни.', display: `${disp} = _ ${u.symbol}`, key: `units:op:${u.id}:${a}${op}${b}`,
    explain: `Смятаме с числата, мерната единица остава: ${disp} = ${withUnit(ans, u)}.`, hint: { a, op, b } });
}

export const units = {
  id: 'units', title: 'Мерни единици', icon: 'straighten',
  modes: {
    ...forSkills(['g1.meas.kilogram', 'g1.meas.cm_ops'], sameUnitOp),
    ...forSkills(['g2.meas.dm_m', 'g3.meas.mm_km', 'g3.meas.g_t'], (ctx) => (ctx.rng.chance(0.7) ? convert(ctx) : mixed(ctx))),
    ...forSkills(['g2.meas.dm_m_ops', 'g2.meas.unit_ops', 'g3.meas.unit_ops'], (ctx) => (ctx.rng.chance(0.55) ? sameUnitOp(ctx) : convert(ctx))),
    ...forSkills(['g2.meas.time_units', 'g3.meas.century', 'g3.meas.second'], convert),
  },
};

// --- Часовник и календар --------------------------------------------------------------------------------------
const hm = (h, m) => `${h}:${String(m).padStart(2, '0')}`;
function readClock(ctx) {
  const rng = ctx.rng, mins = P(ctx).minutes || [0], h = 1 + rng.int(12), m = rng.pick(mins);
  if (mins.length === 1) {
    const wrong = [h === 12 ? 1 : h + 1, h === 1 ? 12 : h - 1, (h + 5) % 12 || 12].filter((x) => x !== h);
    return choice(rng, `${h} часа`, [...new Set(wrong)].slice(0, 2).map((x) => `${x} часа`), { question: 'Колко часа показва часовникът?', figure: clock(h, 0),
      key: `clk:${h}`, explain: 'Голямата стрелка сочи 12, а малката — часа.' });
  }
  const swapH = m / 5 || 12, swapM = (h % 12) * 5;
  const wrong = [hm(swapH, swapM), hm(h === 12 ? 1 : h + 1, m), hm(h, (m + 30) % 60), hm(h, (m + 5) % 60)].filter((x) => x !== hm(h, m));
  return choice(rng, hm(h, m), [...new Set(wrong)].slice(0, 3), { question: 'Колко е часът?', figure: clock(h, m), key: `clk:${h}:${m}`,
    explain: 'Малката стрелка показва часа, голямата — минутите: всяко число на циферблата е 5 минути.' });
}

function duration(ctx) {
  const rng = ctx.rng, h = 8 + rng.int(9), m = 5 * rng.int(12), d = 5 * (2 + rng.int(20));
  const end = h * 60 + m + d;
  return numberItem(ctx, { answer: d, unit: 'мин', question: `Започва в ${hm(h, m)} и свършва в ${hm(Math.floor(end / 60), end % 60)}. Колко минути трае?`,
    key: `clk:dur:${h}:${m}:${d}`, explain: `От ${hm(h, m)} до ${hm(Math.floor(end / 60), end % 60)} са ${d} минути.`, hint: { timeWrong: [d + 40, d - 40] } });
}

function calendar(ctx) {
  const rng = ctx.rng, M = ctx.content.months, W = ctx.content.weekdays;
  const k = rng.int(3);
  if (k === 0) {
    const m = rng.pick(M.filter((x) => x.name !== 'февруари'));
    return choice(rng, String(m.days), ['30', '31'].filter((x) => x !== String(m.days)).concat(['28']), { question: `Колко дни има месец ${m.name}?`, key: `cal:days:${m.name}`,
      explain: 'Свий юмрук: месеците върху кокалчетата имат 31 дни, между тях — 30 (февруари — 28 или 29).' });
  }
  if (k === 1) {
    const i = rng.int(7), n = 1 + rng.int(3);
    return choice(rng, W[(i + n) % 7], rng.sample(W.filter((_, j) => j !== (i + n) % 7), 2), { question: `Днес е ${W[i]}. Кой ден ще е след ${n === 1 ? '1 ден' : `${n} дни`}?`,
      key: `cal:wd:${i}:${n}`, explain: `${W.slice(i).concat(W).slice(0, n + 1).join(', ')}.` });
  }
  const i = rng.int(12), n = 1 + rng.int(3);
  return choice(rng, M[(i + n) % 12].name, rng.sample(M.filter((_, j) => j !== (i + n) % 12), 2).map((x) => x.name), {
    question: `Сега е ${M[i].name}. Кой месец ще е след ${n === 1 ? '1 месец' : `${n} месеца`}?`, key: `cal:mo:${i}:${n}`,
    explain: `${M.slice(i).concat(M).slice(0, n + 1).map((x) => x.name).join(', ')}.` });
}

function centuryOf(ctx) {
  const rng = ctx.rng, c = 1 + rng.int(9);
  return numberItem(ctx, { answer: c * 100, unit: 'години', question: `Колко години са ${c === 1 ? '1 век' : `${c} века`}?`, key: `clk:cent:${c}`, explain: `1 век = 100 години, ${c} · 100 = ${c * 100}.`, hint: { timeWrong: [c * 10, c * 1000] } });
}

export const clockGame = {
  id: 'clock', title: 'Часовник и календар', icon: 'schedule',
  modes: {
    'g1.meas.hour': readClock,
    'g2.meas.clock': (ctx) => (ctx.rng.chance(0.7) ? readClock(ctx) : duration(ctx)),
    'g2.meas.time_units': calendar,
    'g3.meas.century': centuryOf,
    'g3.meas.second': (ctx) => {
      const s = 5 * (2 + ctx.rng.int(10));
      return numberItem(ctx, { answer: 60 - s, unit: 'сек', question: `Секундарната стрелка е изминала ${s} сек. Колко секунди остават до 1 минута?`,
        key: `clk:sec:${s}`, explain: `1 мин = 60 сек; 60 − ${s} = ${60 - s}.`, hint: { timeWrong: [100 - s] } });
    },
  },
};

// --- Пари ---------------------------------------------------------------------------------------------------
function countMoney(ctx) {
  const rng = ctx.rng, p = P(ctx), M = ctx.content.money;
  const cents = rng.chance(0.5);
  const pool = p.coins.filter((v) => (cents ? v < 100 : v >= 100));
  const vals = [];
  let sum = 0;
  const limit = cents ? 100 : p.max * 100;
  for (let t = 0; t < 30 && vals.length < 5; t++) {
    const v = rng.pick(pool);
    if (sum + v <= limit && (cents ? sum + v < 100 : true)) { vals.push(v); sum += v; }
  }
  if (vals.length < 2) return null;
  vals.sort((a, b) => b - a);
  const ans = cents ? sum : sum / 100;
  return numberItem(ctx, { answer: ans, unit: cents ? (ans === 1 ? 'цент' : 'цента') : 'евро', question: cents ? 'Колко цента са?' : 'Колко евро са?',
    figure: moneyFig(vals), key: `money:${vals.join(',')}`, explain: `${vals.map((v) => moneyText(v, M)).join(' + ')} = ${moneyText(sum, M)}.` });
}

function payExact(ctx) {
  const rng = ctx.rng, p = P(ctx), M = ctx.content.money;
  const euros = p.coins.filter((v) => v >= 100);
  const a = rng.pick(euros), b = rng.pick(euros.filter((v) => v !== a));
  const price = a + b;
  if (price > p.max * 100) return null;
  const right = [a, b].sort((x, y) => y - x).map((v) => moneyText(v, M)).join(' и ');
  const wrongs = [];
  for (let t = 0; t < 30 && wrongs.length < 2; t++) {
    const x = rng.pick(euros), y = rng.pick(euros);
    const s = [x, y].sort((u, v) => v - u).map((v) => moneyText(v, M)).join(' и ');
    if (x + y !== price && s !== right && !wrongs.includes(s)) wrongs.push(s);
  }
  if (wrongs.length < 2) return null;
  return choice(rng, right, wrongs, { question: `Нещо струва ${moneyText(price, M)}. Как да платиш точно?`, key: `money:pay:${price}:${right}`,
    explain: `${right.replace(' и ', ' + ')} = ${moneyText(price, M)}.` });
}

function change(ctx) {
  const rng = ctx.rng, max = P(ctx).max;
  const paid = rng.pick([10, 20, 50, 100, 200, 500].filter((x) => x <= max));
  const cost = 1 + rng.int(paid - 1);
  return numberItem(ctx, { answer: paid - cost, unit: 'евро', question: `Купуваш нещо за ${cost} евро и даваш ${paid} евро. Колко евро ресто ще получиш?`,
    key: `money:change:${paid}:${cost}`, explain: `${paid} − ${cost} = ${paid - cost}`, hint: { a: paid, op: '-', b: cost } });
}

export const moneyGame = {
  id: 'money', title: 'Пари', icon: 'payments',
  modes: {
    'g1.meas.money_10': countMoney,
    'g1.meas.money_100': (ctx) => (ctx.rng.chance(0.6) ? countMoney(ctx) : payExact(ctx)),
    'g3.model.shop': change,
  },
};

// --- Части от цялото -------------------------------------------------------------------------------------------
const PART_NAME = { 2: 'половинка', 3: 'третинка', 4: 'четвъртинка', 10: 'десетинка' };
const PARTS_NAME = { 2: 'половинки', 3: 'третинки', 4: 'четвъртинки', 10: 'десетинки' };
export const fractions = {
  id: 'fractions', title: 'Части от цялото', icon: 'pie_chart',
  modes: {
    'g3.num.fractions': (ctx) => {
      const rng = ctx.rng, parts = P(ctx).parts, d = rng.pick(parts);
      const k = rng.int(3);
      if (k === 0) {
        return choice(rng, `1/${d}`, parts.filter((x) => x !== d).map((x) => `1/${x}`), {
          question: 'Каква част от фигурата е оцветена?', figure: fraction(d, 1, d === 10 || rng.chance(0.4) ? 'bar' : 'circle'), key: `frac:shape:${d}`,
          explain: `Цялото е разделено на ${d} равни части; една от тях е ${PART_NAME[d]}: 1/${d}.` });
      }
      if (k === 1) {
        const n = d * (2 + rng.int(d === 10 ? 9 : 8));
        return numberItem(ctx, { answer: n / d, question: `Колко е 1/${d} от ${n}?`, display: `1/${d} от ${n} = _`, figure: n <= 40 ? dots(n, { per: n / d }) : null,
          key: `frac:of:${d}:${n}`, explain: `Делим на ${d} равни части: ${n} : ${d} = ${n / d}.`, hint: { a: n, op: '/', b: d, wrongOp: n * d } });
      }
      return numberItem(ctx, { answer: d, question: `Колко ${PARTS_NAME[d]} има в едно цяло?`, key: `frac:whole:${d}`,
        figure: fraction(d, 0, 'bar'), explain: `${d} равни части по 1/${d} правят цялото.` });
    },
  },
};

// --- Таблица ------------------------------------------------------------------------------------------------
function chartItem(ctx) {
  const rng = ctx.rng, names = rng.sample(ctx.content.names, 3).map((x) => x.name);
  const counts = names.map(() => 1 + rng.int(P(ctx).max <= 10 ? 9 : 10));
  const fig = pictureChart(names.map((nm, i) => [nm, counts[i]]), '●');
  const k = rng.int(3);
  if (k === 0) {
    const i = rng.int(3);
    return numberItem(ctx, { answer: counts[i], question: `Всяко ● е една ябълка. Колко ябълки има ${names[i]}?`, figure: fig, key: `tbl:pc:${names[i]}:${counts.join(',')}`,
      explain: `Броим кръгчетата в реда на ${names[i]}: ${counts[i]}.` });
  }
  if (k === 1) {
    const mx = Math.max(...counts);
    if (counts.filter((c) => c === mx).length > 1) return null;
    const who = names[counts.indexOf(mx)];
    return choice(rng, who, names.filter((n) => n !== who), { question: 'Всяко ● е една ябълка. Кой има най-много ябълки?', figure: fig, key: `tbl:most:${counts.join(',')}`,
      explain: `${who} има ${mx}, повече от другите.` });
  }
  const [i, j] = rng.sample([0, 1, 2], 2);
  if (counts[i] <= counts[j]) return null;
  return numberItem(ctx, { answer: counts[i] - counts[j], question: `С колко ябълки повече има ${names[i]} от ${names[j]}?`, figure: fig, key: `tbl:diff:${i}:${j}:${counts.join(',')}`,
    explain: `${counts[i]} − ${counts[j]} = ${counts[i] - counts[j]}`, hint: { a: counts[i], op: '-', b: counts[j] } });
}

function dataTable(ctx) {
  const rng = ctx.rng, max = P(ctx).max, big = max >= 1000;
  const names = rng.sample(ctx.content.names, 3).map((x) => x.name);
  const cols = big ? ['събота', 'неделя'] : ['понеделник', 'вторник'];
  const vals = names.map(() => cols.map(() => (big ? 50 + rng.int(400) : 5 + rng.int(40))));
  const fig = tableFig([big ? 'Прочетени страници' : 'Събрани кестени', ...cols], names.map((n, i) => [n, ...vals[i]]));
  const i = rng.int(3);
  if (rng.chance(0.5)) {
    const s = vals[i][0] + vals[i][1];
    return numberItem(ctx, { answer: s, question: `Колко общо са за ${names[i]} за двата дни?`, figure: fig, key: `tbl:sum:${vals.flat().join(',')}:${i}`,
      explain: `${vals[i][0]} + ${vals[i][1]} = ${s}`, hint: { a: vals[i][0], op: '+', b: vals[i][1] } });
  }
  const c = rng.int(2), col = vals.map((r) => r[c]), mx = Math.max(...col);
  if (col.filter((x) => x === mx).length > 1) return null;
  const who = names[col.indexOf(mx)];
  return choice(rng, who, names.filter((n) => n !== who), { question: `Кой има най-много в колоната „${cols[c]}“?`, figure: fig, key: `tbl:max:${vals.flat().join(',')}:${c}`,
    explain: `${who}: ${mx}.` });
}

function mulTableCell(ctx) {
  const rng = ctx.rng, a = 2 + rng.int(8), cols = [2, 3, 4, 5, 6, 7, 8, 9, 10].slice(0, 6 + rng.int(3)), hide = rng.pick(cols);
  const fig = tableFig(['·', ...cols.map(String)], [[a, ...cols.map((c) => (c === hide ? '?' : a * c))]]);
  return numberItem(ctx, { answer: a * hide, question: 'Кое число липсва в таблицата за умножение?', figure: fig, key: `tbl:mul:${a}:${hide}`,
    explain: `${a} · ${hide} = ${a * hide}`, fact: `${a}*${hide}`, hint: { a, op: '*', b: hide } });
}

export const tableGame = {
  id: 'table', title: 'Таблица', icon: 'table_chart',
  modes: {
    'g1.model.info': chartItem,
    'g2.model.info': (ctx) => (ctx.rng.chance(0.4) ? chartItem(ctx) : dataTable(ctx)),
    'g3.model.info': dataTable,
    'g2.num.mul_table': mulTableCell,
  },
};

export { fmt };
