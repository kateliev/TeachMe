/*! TeachMe — shared · mastery, spaced repetition and saved progress · PolyForm Noncommercial 1.0.0 */

export const MASTERED = 4;
export const MAX_LEVEL = 5;
export const INTERVALS = [0, 1, 3, 7, 14, 30]; // days until a skill at this level is due again
export const REPEAT_DAYS = 7;                   // the same item (word + game) does not come back sooner
const DAY = 86400000;

export const dayKey = (t) => new Date(t).toISOString().slice(0, 10);

export function newProgress() {
  return { skills: {}, items: {}, facts: {}, sessions: [], streak: { days: [], freezes: 2 }, opened: [] };
}

/** A parent opens skills (a whole topic) without the ones before them. */
export function openSkills(p, ids) {
  p.opened = [...new Set([...(p.opened || []), ...ids])];
}

function skillState(p, id) {
  return (p.skills[id] ||= { level: 0, last: 0, games: [], days: [], seen: 0, right: 0, wrong: 0, byGame: {} });
}

/** Is the skill due for review at time `now`? */
export function isDue(st, now) {
  if (!st || st.level < 1) return false;
  return now - st.last >= INTERVALS[Math.min(st.level, MAX_LEVEL)] * DAY;
}

export const DECAY_MIN_DAYS = 21; // the child practises weekly, so a short gap is not forgetting

/** Levels slip back when a skill is left alone for twice its interval (and at least 3 weeks). Call at session start. */
export function decay(p, now) {
  for (const st of Object.values(p.skills)) {
    if (st.level < 1) continue;
    const iv = INTERVALS[Math.min(st.level, MAX_LEVEL)] * DAY;
    if (now - st.last > Math.max(2 * iv, DECAY_MIN_DAYS * DAY)) { st.level -= 1; st.last = now - iv; }
  }
}

// --- facts: small sub-items (7 + 5, 6 · 8 …) with their own spaced repetition ------------------------------
// A result may carry `fact`. A right answer moves the fact one box up, a wrong one back to box 0.
export const FACT_DAYS = [0, 1, 2, 4, 9, 21];   // days until a fact in this box is due again

export function recordFact(p, fact, correct, now) {
  const f = ((p.facts ||= {})[fact] ||= { box: 0, last: 0, right: 0, wrong: 0 });
  if (correct) { f.box = Math.min(f.box + 1, FACT_DAYS.length - 1); f.right++; }
  else { f.box = 0; f.wrong++; }
  f.last = now;
}

/** How much a fact wants to be practised now: weak and due facts most, new ones next, fresh ones little but never 0. */
export function factWeight(f, now) {
  if (!f) return 2;
  if (f.box === 0) return 6;
  return now - f.last >= FACT_DAYS[f.box] * DAY ? 3 : 0.15;
}

/** Pick one of `keys` (fact ids) by weight; `facts` is progress.facts. */
export function pickFact(rng, keys, facts = {}, now = Date.now()) {
  const w = keys.map((k) => factWeight(facts[k], now));
  let x = rng.next() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < keys.length; i++) { x -= w[i]; if (x < 0) return keys[i]; }
  return keys[keys.length - 1];
}

/**
 * Record one finished session. results: [{skill, game, key, correct, fact?}].
 * Per skill: +1 level for ≥80% correct; a level above 3 needs success in ≥3 game types on ≥3 days.
 * Returns {skillId: {before, after}}.
 */
export function recordSession(p, results, now, kind = 'normal') {
  const day = dayKey(now);
  const per = {};
  for (const r of results) {
    const s = (per[r.skill] ||= { n: 0, ok: 0, games: new Set() });
    s.n++;
    if (r.correct) { s.ok++; s.games.add(r.game); }
    p.items[r.key] = now;
    const st = skillState(p, r.skill);
    st.seen++;
    r.correct ? st.right++ : st.wrong++;
    const g = (st.byGame[r.game] ||= { right: 0, wrong: 0 });
    r.correct ? g.right++ : g.wrong++;
    if (r.fact) recordFact(p, r.fact, r.correct, now);
  }
  const changes = {};
  for (const [id, s] of Object.entries(per)) {
    const st = skillState(p, id);
    const before = st.level;
    if (s.ok / s.n >= 0.8) {
      for (const g of s.games) if (!st.games.includes(g)) st.games.push(g);
      if (!st.days.includes(day)) st.days.push(day);
      const canMaster = st.games.length >= 3 && st.days.length >= 3;
      st.level = Math.min(st.level + 1, canMaster ? MAX_LEVEL : MASTERED - 1);
    } else if (s.ok / s.n < 0.5 && st.level > 0) {
      st.level -= 1;
    }
    st.last = now;
    changes[id] = { before, after: st.level };
  }
  const right = results.filter((r) => r.correct).length;
  p.sessions.push({ at: now, n: results.length, right, kind });
  if (p.sessions.length > 400) p.sessions.splice(0, p.sessions.length - 400);
  if (!p.streak.days.includes(day)) p.streak.days.push(day);
  // forget item timestamps older than the repeat window
  for (const [k, t] of Object.entries(p.items)) if (now - t > REPEAT_DAYS * DAY) delete p.items[k];
  return changes;
}

/** Keys of items seen in the last REPEAT_DAYS days. */
export function recentKeys(p, now) {
  return new Set(Object.entries(p.items).filter(([, t]) => now - t < REPEAT_DAYS * DAY).map(([k]) => k));
}

/**
 * Weeks in a row with practice. A week without practice uses a freeze day (2 at the start,
 * one more is earned after every 4 practised weeks) instead of breaking the streak.
 */
export function streakWeeks(p, now) {
  const week = (t) => Math.floor((t / DAY + 3) / 7); // weeks start on Monday
  const weeks = new Set(p.streak.days.map((d) => week(Date.parse(d))));
  let w = week(now), n = 0, freezes = p.streak.freezes;
  if (!weeks.has(w)) w -= 1; // this week may still come
  while (true) {
    if (weeks.has(w)) { n++; if (n % 4 === 0) freezes++; }
    else if (freezes > 0 && n > 0) freezes--;
    else break;
    w--;
  }
  return n;
}

// --- saving -----------------------------------------------------------------------------------
// One store for the whole app: profiles (children) are shared by all subjects;
// each profile keeps per-subject state in profile.subjects[subjectId].
const KEY = 'teachme.v1';

export function loadAll(storage = globalThis.localStorage) {
  try { return JSON.parse(storage.getItem(KEY)) || { profiles: [], current: null }; }
  catch { return { profiles: [], current: null }; }
}

export function saveAll(all, storage = globalThis.localStorage) {
  storage.setItem(KEY, JSON.stringify(all));
}

export function exportJson(all) {
  return JSON.stringify({ app: 'teachme', version: 1, exported: new Date().toISOString(), ...all }, null, 1);
}

export function importJson(text) {
  const d = JSON.parse(text);
  if (d.app !== 'teachme' || !Array.isArray(d.profiles)) throw new Error('not a TeachMe progress file');
  return { profiles: d.profiles, current: d.current ?? d.profiles[0]?.id ?? null };
}
