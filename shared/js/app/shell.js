/*! TeachMe — shared · app shell for any subject: profiles, home, lessons, skill map, parent view · PolyForm Noncommercial 1.0.0 */
// A subject page calls startApp(subject). The subject module provides:
//   id, lang                         e.g. 'bel', 'bg'
//   load()                           → {curriculum, data, draft, strings}   (data goes to the item generators)
//   makeSkills(curriculum)           → the skill graph (shared/js/core/skills.js)
//   registry                         → shared/js/core/registry.js
//   extras                           → optional extra games on the home screen:
//        [{id, icon, title, text, available(api), done(api), view(api)}]   (title/text are string keys)
//        view() may call api.play(items, kind, {scored, registry, again}): scored records the results like a
//        lesson; registry (its own games) makes the "similar item" after a mistake; again() replays from the summary
//   base                             → optional URL of the subject folder; topics with `lesson` (a Markdown file
//                                      path relative to it) get a lesson reader (#/lesson/<topic id>)
// An item with `explainAlways` shows its `explain` after a right answer too (a worked solution); lines become paragraphs.
// Children (profiles) are shared by all subjects; per-subject state lives in profile.subjects[id].
import { makeRng } from '../core/rng.js';
import { unlockedSkills } from '../core/skills.js';
import { composeSession } from '../core/session.js';
import { newProgress, recordSession, decay, loadAll, saveAll, exportJson, importJson, streakWeeks, dayKey, openSkills, MASTERED } from '../core/progress.js';
import { renderItem } from '../ui/items.js';
import { renderMarkdown } from '../ui/md.js';
import { h, icon, clear, put, snackbar } from '../ui/dom.js';
import { applyTheme, themeControls, modeChoice } from './theme.js';

const AVATARS = ['🦊', '🐻', '🐰', '🦉', '🐢', '🐬', '🦄', '🐝', '🦁', '🐧', '🐸', '🐼'];
const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const SHARED = new URL('../../', import.meta.url);   // shared/

let S, CUR, DATA, SK, UI, ALL, root;

export const t = (key, vars = {}) => {
  let s = UI?.[key] ?? key;
  if (Array.isArray(s)) s = s[Math.floor(Math.random() * s.length)];
  return String(s).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
};
const now = () => Date.now();
const today = () => dayKey(now());
const save = () => saveAll(ALL);
const child = () => ALL.profiles.find((p) => p.id === ALL.current);
const titleOf = (s) => s.title ?? s[`title_${S.lang}`] ?? s.id;
const maxGrade = () => Math.max(...SK.list.map((s) => s.grade));
const minGrade = () => Math.min(...SK.list.map((s) => s.grade));
const subjectGrades = () => new Set(SK.list.map((s) => s.grade));

/** The subject's part of a child's profile, created on first use. */
function state(p = child()) {
  const st = ((p.subjects ||= {})[S.id] ||= { reachedOrder: 0, progress: newProgress(), daily: {}, weekly: [] });
  return st;
}
/**
 * What the engine needs: the child's grade (brought into the subject's grades) and how far the school is.
 * A child past the subject's last grade knows all of it; a child before its first grade starts at its beginning.
 */
const learner = (p = child()) => ({
  grade: Math.max(minGrade(), Math.min(p.grade, maxGrade())),
  reachedOrder: p.grade > maxGrade() ? 999 : p.grade < minGrade() ? 0 : state(p).reachedOrder,
});

export { applyTheme };

// --- routing ------------------------------------------------------------------------------------
const ROUTES = { profiles: viewProfiles, home: viewHome, topics: viewTopics, skills: viewTopics, parent: viewParent, guide: viewGuide, play: viewPlay, x: viewExtra,
  topic: (id) => viewPlay('topic', null, id), lesson: viewLesson,
  skill: (id) => (SK.byId.get(id)?.topic ? practiseSkill(SK.byId.get(id)) : go('topics')) };
function go(route, arg) { location.hash = arg ? `#/${route}/${arg}` : `#/${route}`; }
function route() {
  const [, name = '', arg] = location.hash.split('/');
  if (!child() && name !== 'profiles' && name !== 'guide') return go('profiles');
  (ROUTES[name] || viewHome)(arg);
  window.scrollTo(0, 0);
}

function shell(active, ...content) {
  clear(root);
  root.className = 'app has-nav';
  const nav = h('nav', { class: 'md-nav-bar', 'aria-label': t('nav.label') },
    [['home', 'home', t('nav.home')], ['topics', 'menu_book', t('nav.topics')], ['parent', 'family_restroom', t('nav.parent')]].map(([r, ic, label]) =>
      h('button', { class: 'md-nav-item', 'aria-current': active === r ? 'page' : null, onclick: () => go(r) },
        h('span', { class: 'pill' }, icon(ic)), label)));
  put(root, ...content, nav);
}

/** The top bar of every screen but the lesson player: back, title, the light/dark and palette controls, actions. */
function topBar(title, { back, actions = [], appearance = true } = {}) {
  const bar = h('header', { class: 'md-top-bar' },
    back ? h('button', { class: 'md-icon-btn md-state', 'aria-label': t('back'), onclick: back }, icon('arrow_back')) : null,
    h('h1', { class: 'title' }, title), appearance ? themeControls(t) : null, ...actions);
  window.onscroll = () => bar.classList.toggle('scrolled', window.scrollY > 4);
  return bar;
}

const draftChip = () => (CUR.draft ? h('span', { class: 'md-chip assist draft-chip', title: t('draft.tip') }, icon('construction'), h('span', { class: 'chip-label' }, t('draft'))) : null);
const allSubjects = () => h('a', { class: 'md-icon-btn md-state', href: new URL('../index.html', SHARED).href, 'aria-label': t('subjects.all') }, icon('apps'));

// --- profiles ----------------------------------------------------------------------------------
function viewProfiles() {
  clear(root);
  root.className = 'app';
  const list = h('div', { class: 'stack' });
  for (const p of ALL.profiles) {
    list.append(h('button', { class: 'md-card outlined md-state profile-card', onclick: () => { ALL.current = p.id; save(); go('home'); } },
      h('span', { class: 'avatar large' }, p.avatar), h('span', {}, h('span', { class: 'md-title-large' }, p.name), h('br'),
        h('span', { class: 'md-body-medium muted' }, t('profiles.grade', { g: p.grade })))));
  }
  if (!ALL.profiles.length) list.append(h('p', { class: 'muted' }, t('profiles.empty')));
  root.append(topBar(t('subject.title'), { actions: [draftChip(), allSubjects()].filter(Boolean) }),
    h('main', { class: 'screen' }, h('h1', {}, t('profiles.title')), list,
      h('div', { class: 'row', style: { marginTop: '24px' } }, h('button', { class: 'md-btn filled large', onclick: () => editProfile() }, icon('person_add'), t('profiles.add')))));
}

function editProfile(p) {
  const isNew = !p;
  p = p || { id: `p${Date.now().toString(36)}`, name: '', grade: subjectGrades().has(2) ? 2 : minGrade(), avatar: AVATARS[0], subjects: {} };
  const st = state(p);
  const dlg = h('dialog', { class: 'md-dialog' });
  const name = h('input', { value: p.name, maxlength: 20, required: true, autocomplete: 'off', id: 'pname' });
  let grade = p.grade, avatar = p.avatar;
  // grades the subject has no exercises for yet are shown but cannot be chosen (unless the child is already there)
  const gradeSel = h('div', { class: 'md-segmented grade-pick', role: 'radiogroup', 'aria-labelledby': 'pgrade' },
    GRADES.map((g) => {
      const ready = subjectGrades().has(g);
      return h('button', { type: 'button', role: 'radio', 'aria-checked': String(g === grade), 'aria-pressed': String(g === grade),
        'aria-label': t('profiles.grade', { g }) + (ready ? '' : ` · ${t('site.soon')}`), title: ready ? null : t('site.soon'),
        disabled: !ready && g !== grade, onclick: (e) => {
          grade = g;
          [...gradeSel.children].forEach((b) => { const on = String(b === e.currentTarget); b.setAttribute('aria-checked', on); b.setAttribute('aria-pressed', on); });
          fillReached();
        } }, String(g));
    }));
  const reached = h('select', { id: 'preached' });
  const reachedBox = h('div', { class: 'md-field' }, h('label', { for: 'preached' }, t('profile.reached')), reached);
  function fillReached() {
    clear(reached);
    reached.append(h('option', { value: 0 }, t('profile.reached.start')));
    for (const s of SK.list.filter((x) => x.grade === grade && !x.blocked)) reached.append(h('option', { value: s.order, selected: s.order === st.reachedOrder && grade === p.grade }, titleOf(s)));
    reachedBox.hidden = !subjectGrades().has(grade);
  }
  const av = h('div', { class: 'avatar-pick' }, AVATARS.map((a) => h('button', { type: 'button', 'aria-pressed': String(a === avatar), onclick: (e) => {
    avatar = a; [...av.children].forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
  } }, a)));
  fillReached();
  dlg.append(h('h2', {}, isNew ? t('profile.new') : t('profile.edit')),
    h('div', { class: 'stack' },
      h('div', { class: 'md-field' }, h('label', { for: 'pname' }, t('profile.name')), name),
      h('div', { class: 'md-field' }, h('label', { id: 'pgrade' }, t('profile.grade')), gradeSel,
        maxGrade() < GRADES[GRADES.length - 1] ? h('p', { class: 'md-body-small muted' }, t('profile.grade.soon')) : null),
      reachedBox,
      h('div', { class: 'md-field' }, h('label', {}, t('profile.avatar')), av)),
    h('div', { class: 'actions' },
      !isNew ? h('button', { class: 'md-btn text', onclick: () => {
        if (!confirm(t('profile.delete.confirm', { name: p.name }))) return;
        ALL.profiles = ALL.profiles.filter((x) => x.id !== p.id);
        if (ALL.current === p.id) ALL.current = ALL.profiles[0]?.id || null;
        save(); dlg.close(); go('profiles');
      } }, t('profile.delete')) : null,
      h('span', { class: 'spacer' }),
      h('button', { class: 'md-btn text', onclick: () => dlg.close() }, t('cancel')),
      h('button', { class: 'md-btn filled', onclick: () => {
        if (!name.value.trim()) { name.focus(); return; }
        Object.assign(p, { name: name.value.trim(), grade, avatar });
        st.reachedOrder = Number(reached.value);
        if (isNew) ALL.profiles.push(p);
        ALL.current = p.id; save(); dlg.close(); go('home'); route();
      } }, t('save'))));
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

// --- the API an extra game gets ------------------------------------------------------------------
function api() {
  const p = child(), st = state(p);
  return {
    t, h, icon, clear, put, snackbar, renderItem, today: today(), now: now(),
    child: p, state: st, learner: learner(p), data: DATA, skills: SK, registry: S.registry,
    open: unlockedSkills(SK, learner(p), st.progress),
    daily: (st.daily[today()] ||= {}),
    save, go, shell, topBar,
    /** Play a list of items in the lesson player; kind is stored with the result. opts: {scored, registry, again}. */
    play: (items, kind, opts = {}) => viewPlay(kind, { ...opts, items }),
  };
}

// --- topics -------------------------------------------------------------------------------------
/** The skills a profile knows from school: earlier grades, and its grade up to "Докъде сте стигнали". */
const assumedFor = (L) => (s) => s.grade < L.grade || (s.grade === L.grade && s.order <= (L.reachedOrder || 0));

/** How far a child is in a topic: {status: locked | learning | assumed | mastered, mastered, total}. */
function topicInfo(tp, open, L, progress) {
  const ids = tp.skills.filter((id) => !SK.byId.get(id).blocked);
  const lv = (id) => progress.skills[id]?.level || 0;
  const mastered = ids.filter((id) => lv(id) >= MASTERED).length;
  const assumed = assumedFor(L);
  const status = ids.length && mastered === ids.length ? 'mastered' : !ids.some((id) => open.has(id)) ? 'locked'
    : ids.every((id) => assumed(SK.byId.get(id))) && !ids.some(lv) ? 'assumed' : 'learning';
  return { status, mastered, total: ids.length };
}

/** The topic the year has reached: the first of the child's grade that is open and not mastered yet. */
function currentTopic(L, open, progress) {
  return SK.topics.find((tp) => tp.grade === L.grade && topicInfo(tp, open, L, progress).status === 'learning')
    || SK.topics.find((tp) => tp.grade === L.grade && topicInfo(tp, open, L, progress).status === 'locked') || null;
}

/** The topic after this one in the programme (the next grade's first after the last). */
const nextTopic = (id) => { const i = SK.topics.findIndex((x) => x.id === id); return i >= 0 ? SK.topics[i + 1] || null : null; };

/** Practise a topic now: a parent's choice, so a locked topic is opened first. It becomes the topic on the home screen. */
function practiseTopic(tp) {
  const st = state();
  const open = unlockedSkills(SK, learner(), st.progress);
  if (!tp.skills.some((id) => open.has(id))) openSkills(st.progress, tp.skills);
  st.focus = tp.id;
  save();
  if (location.hash === `#/topic/${tp.id}`) viewPlay('topic', null, tp.id); else go('topic', tp.id);
}

/** Practise one skill of a topic (a lesson of the textbook): opened first if it is locked. */
function practiseSkill(sk) {
  const st = state();
  const open = unlockedSkills(SK, learner(), st.progress);
  if (!open.has(sk.id)) openSkills(st.progress, [sk.id]);
  st.focus = sk.topic;
  save();
  if (location.hash === `#/skill/${sk.id}`) viewPlay('topic', null, sk.topic, [sk.id]); else go('skill', sk.id);
}

// --- home ---------------------------------------------------------------------------------------
function viewHome() {
  const p = child(), st = state(p);
  const weeks = streakWeeks(st.progress, now());
  const playedToday = st.progress.sessions.some((s) => dayKey(s.at) === today() && s.kind === 'normal');
  const weeklyDone = (st.weekly || []).some((w) => now() - w.at < 6 * 86400000);
  const A = api();
  const tile = (ic, title, text, onclick, done) => h('button', { class: `md-card filled md-state tile${done ? ' done' : ''}`, onclick },
    icon(ic, true), h('h3', {}, title), h('p', {}, done ? t('home.done') : text));
  shell('home',
    topBar(t('home.hello', { name: p.name }), { actions: [
      draftChip(),
      h('span', { class: 'md-chip assist streak', title: t('home.streak', { n: weeks }) }, icon('local_fire_department', true), String(weeks)),
      allSubjects(),
      h('button', { class: 'md-icon-btn md-state', 'aria-label': t('profile.switch'), onclick: () => go('profiles') }, h('span', { class: 'avatar' }, p.avatar)),
    ] }),
    h('main', { class: 'screen' },
      h('section', { class: 'hero' },
        h('h2', {}, t('home.lesson')),
        h('p', {}, playedToday ? t('home.lesson.done') : t('home.lesson.text', { n: 11 })),
        h('button', { class: 'md-btn filled large', onclick: () => go('play', 'normal') }, icon('play_arrow', true), playedToday ? t('home.again') : t('home.start'))),
      topicCard(p, st),
      h('h2', { class: 'section-title' }, t('home.extras')),
      h('div', { class: 'grid-2' },
        (S.extras || []).filter((x) => !x.available || x.available(A)).map((x) => tile(x.icon, t(x.title), t(x.text), () => go('x', x.id), x.done?.(A))),
        tile('emoji_events', t('home.weekly'), t('home.weekly.text'), () => go('play', 'weekly'), weeklyDone))));
}

/** The topic on the home screen: the one a parent chose, else the one the year has reached. */
function topicCard(p, st) {
  if (!SK.topics.length) return null;
  const L = learner(p), open = unlockedSkills(SK, L, st.progress);
  const chosen = st.focus && SK.topicById.get(st.focus);
  const tp = chosen || currentTopic(L, open, st.progress);
  const info = tp && topicInfo(tp, open, L, st.progress);
  return h('section', { class: 'md-card outlined topic-card' },
    h('div', { class: 'md-label-large muted' }, chosen ? t('home.topic') : t('home.topic.year')),
    tp ? h('h3', { class: 'md-title-large', lang: S.lang }, titleOf(tp)) : h('p', {}, t('home.topic.none')),
    tp ? h('p', { class: 'md-body-medium muted' }, t('topics.grade', { g: tp.grade }), ' · ', t('topics.count', { m: info.mastered, n: info.total })) : null,
    h('div', { class: 'row' },
      tp ? h('button', { class: 'md-btn filled', onclick: () => practiseTopic(tp) }, icon('play_arrow', true), t('topics.practise')) : null,
      tp ? lessonButton(tp) : null,
      h('button', { class: 'md-btn text', onclick: () => go('topics') }, icon('menu_book'), t('home.topic.choose'))));
}

function viewExtra(id) {
  const x = (S.extras || []).find((e) => e.id === id);
  if (!x) return go('home');
  x.view(api());
}

// --- player -------------------------------------------------------------------------------------
function viewPlay(kind = 'normal', preset = null, topicId = null, only = null) {
  const p = child(), st = state(p);
  const rng = makeRng(now() & 0xffffffff);
  decay(st.progress, now());
  const tp = kind === 'topic' ? SK.topicById.get(topicId) : null;
  if (kind === 'topic' && !tp) return go('topics');
  const session = preset || composeSession({ skills: SK, registry: S.registry, data: DATA, progress: st.progress, profile: learner(p), rng, now: now(), kind,
    n: kind === 'topic' ? 10 : 11, focus: only || tp?.skills });
  const queue = session.items.slice();
  const total = queue.length;
  const results = [];
  const retried = new Set();
  const scored = kind === 'normal' || kind === 'weekly' || kind === 'topic' || !!preset?.scored;
  const reg = preset?.registry || S.registry;
  let shown = 0, skipped = 0, current = null;

  clear(root);
  root.className = 'app';
  const bar = h('span', { style: { width: '0%' } });
  const main = h('main', { class: 'player' });
  const card = h('div', { class: 'item' });
  main.append(h('header', { class: 'md-top-bar' },
    h('button', { class: 'md-icon-btn md-state', 'aria-label': t('player.quit'), onclick: () => { if (!results.length || confirm(t('player.quit.confirm'))) go('home'); } }, icon('close')),
    h('div', { class: 'md-linear-progress', role: 'progressbar' }, bar),
    h('button', { class: 'md-btn text skip', onclick: () => skip() }, icon('skip_next'), t('player.skip'))), card);
  const skipBtn = main.querySelector('.skip');
  // a skipped item is not scored, does not come back in this lesson, and shows no answer
  const skip = () => { if (!current) return; current = null; skipped++; next(); };
  const sheet = h('section', { class: 'md-sheet', role: 'status', 'aria-live': 'polite' });
  root.append(main, sheet);

  const next = () => {
    sheet.classList.remove('open');
    if (!queue.length) return finish();
    const item = queue.shift();
    current = item;
    skipBtn.disabled = false;
    shown++;
    bar.style.width = `${Math.min(100, (shown / (total + retried.size)) * 100)}%`;
    renderItem(item, card, (r) => {
      current = null;
      skipBtn.disabled = true;
      if (!item.retry && !item.boss) results.push({ skill: item.skill, game: item.game, key: item.key, correct: r.correct, fact: item.fact, words: item.words });
      if (!r.correct && !item.retry && !item.boss && scored) {
        // a wrong item brings back a fresh item of the same skill and game (or itself if none exists), before the boss
        let fresh = null;
        if (item.game && item.skill) {
          const avoid = new Set([...queue.map((q) => q.key), ...results.map((x) => x.key), item.key]);
          const usedW = new Set([...queue.flatMap((q) => q.words || []), ...results.flatMap((x) => x.words || [])]);
          for (let k = 0; k < 12; k++) {
            const cand = reg.generate(item.game, item.skill, {
              ...DATA, skills: SK, rng, recent: avoid, used: usedW, facts: st.progress.facts || {}, now: now(),
            });
            if (cand && cand.key !== item.key) { fresh = cand; break; }
          }
        }
        const base = fresh || item;
        const again = { ...base, retry: true, gameTitle: `${base.gameTitle} · ${t(fresh ? 'player.similar' : 'player.again')}` };
        const bossAt = queue.findIndex((q) => q.boss);
        bossAt >= 0 ? queue.splice(bossAt, 0, again) : queue.push(again);
        retried.add(again.key);
      }
      feedback(sheet, r, item, next);
    }, t);
  };

  function finish() {
    skipBtn.hidden = true;
    let changes = {};
    if (scored && results.length) changes = recordSession(st.progress, results, now(), kind);   // all skipped: not a lesson
    if (kind === 'weekly') (st.weekly ||= []).push({ at: now(), n: results.length, right: results.filter((r) => r.correct).length });
    if (!scored) (st.daily[today()] ||= {})[kind] = true;
    save();
    const right = results.filter((r) => r.correct).length;
    const asked = results.length + skipped;   // skipping does not raise the stars
    const stars = asked ? Math.max(1, Math.round((right / asked) * 3)) : 3;
    const ups = Object.entries(changes).filter(([, c]) => c.after > c.before);
    clear(card);
    put(card, h('h2', { class: 'md-headline-medium center' }, t('summary.title')),
      h('div', { class: 'stars', 'aria-label': `${stars}/3` }, '★'.repeat(stars) + '☆'.repeat(3 - stars)),
      results.length ? h('p', { class: 'md-title-medium center' }, t('summary.right', { r: right, n: results.length })) : null,
      skipped ? h('p', { class: 'md-body-large center muted' }, t('summary.skipped', { n: skipped })) : null,
      ups.length ? h('div', { class: 'md-card outlined' }, h('p', { class: 'md-title-small' }, t('summary.up')),
        h('ul', { class: 'md-list' }, ups.map(([id, c]) => h('li', { class: 'md-list-item' }, h('span', { class: 'text' }, titleOf(SK.byId.get(id))), dots(c.after))))) : null,
      h('div', { class: 'check-row', style: { justifyContent: 'center' } }, ...endButtons()));
    bar.style.width = '100%';
  }
  /** After a topic: again, or the next topic; after the lesson of the day: another one, or choose a topic. */
  function endButtons() {
    const home = h('button', { class: 'md-btn text large', onclick: () => go('home') }, icon('home'), t('summary.home'));
    if (kind === 'topic') {
      const nx = nextTopic(tp.id);
      return [home,
        h('button', { class: 'md-btn outlined large', onclick: () => viewPlay('topic', null, tp.id, only) }, icon('replay'), t('home.again')),
        nx ? h('button', { class: 'md-btn filled large', onclick: () => practiseTopic(nx) }, icon('skip_next'), t('summary.nextTopic')) : null].filter(Boolean);
    }
    if (kind === 'normal') return [home,
      h('button', { class: 'md-btn outlined large', onclick: () => go('topics') }, icon('menu_book'), t('home.topic.choose')),
      h('button', { class: 'md-btn filled large', onclick: () => viewPlay('normal') }, icon('replay'), t('home.again'))];
    if (preset?.again) return [home, h('button', { class: 'md-btn filled large', onclick: () => preset.again() }, icon('replay'), t('home.again'))];
    return [home];
  }
  if (kind === 'topic') card.before(h('p', { class: 'md-label-large muted topic-line', lang: S.lang }, icon('menu_book'), ' ',
    only?.length === 1 ? titleOf(SK.byId.get(only[0])) : titleOf(tp)));
  if (!queue.length) return finish();
  next();
}

function feedback(sheet, r, item, onNext) {
  clear(sheet);
  sheet.className = `md-sheet ${r.correct ? 'ok' : 'bad'}`;
  const btn = h('button', { class: 'md-btn filled large', onclick: onNext }, t('next'));
  put(sheet, h('h3', {}, icon(r.correct ? 'check_circle' : 'cancel', true), r.correct ? t('fb.right') : t('fb.wrong')),
    !r.correct && r.answer ? h('p', { class: 'answer', lang: S.lang }, `${t('fb.answer')} ${r.answer}`) : null,
    !r.correct && r.hint ? h('p', { class: 'hint', lang: S.lang }, icon('lightbulb'), ' ', r.hint) : null,
    item.explain && (!r.correct || item.kind === 'steps' || item.explainAlways) ? explainBox(item.explain) : null, btn);
  requestAnimationFrame(() => { sheet.classList.add('open'); btn.focus({ preventScroll: true }); });
}

/** The explanation under the feedback: one paragraph per line (a worked solution has several). */
const explainBox = (text) => {
  const lines = String(text).split('\n').filter((x) => x.trim());
  return lines.length > 1 ? h('div', { class: 'solution', lang: S.lang }, lines.map((x) => h('p', {}, x))) : h('p', { lang: S.lang }, text);
};

const dots = (lvl) => h('span', { class: 'level-dots', 'aria-label': `${lvl}/5` }, [1, 2, 3, 4, 5].map((i) => h('i', { class: i <= lvl ? 'on' : '' })));

// --- topics: the parent chooses what to practise ---------------------------------------------------
function viewTopics() {
  const p = child(), st = state(p), L = learner(p);
  const open = unlockedSkills(SK, L, st.progress);
  const assumed = assumedFor(L);
  const skillRow = (s) => {
    const lvl = st.progress.skills[s.id]?.level || 0;
    const kind = s.blocked ? 'blocked' : lvl >= MASTERED ? 'mastered' : open.has(s.id) ? (assumed(s) && !lvl ? 'assumed' : 'learning') : 'locked';
    const ic = { blocked: 'hourglass_empty', mastered: 'verified', learning: 'school', assumed: 'task_alt', locked: 'lock' }[kind];
    return h('div', { class: `skill-item ${kind === 'locked' || kind === 'blocked' ? 'locked' : 'open'} ${kind}` }, icon(ic, kind === 'mastered'),
      h('div', { class: 'text' }, h('div', { class: 'md-title-small', lang: S.lang }, titleOf(s)),
        h('div', { class: 'supporting' }, t(`skills.${kind}`), ' · ', S.registry.gamesFor(s.id).map((g) => S.registry.GAMES[g].title).join(', '))),
      kind !== 'locked' && kind !== 'blocked' ? dots(lvl) : null,
      kind !== 'blocked' && S.registry.gamesFor(s.id).length ? h('button', { class: 'md-icon-btn md-state', 'aria-label': t('topics.practiseSkill', { s: titleOf(s) }),
        title: t('topics.practiseSkill', { s: titleOf(s) }), onclick: () => practiseSkill(s) }, icon('play_arrow')) : null);
  };
  const ic = { locked: 'lock', learning: 'school', assumed: 'task_alt', mastered: 'verified' };
  const topicCardOf = (tp) => {
    const info = topicInfo(tp, open, L, st.progress), focus = st.focus === tp.id;
    return h('section', { class: `md-card outlined topic ${info.status}${focus ? ' focus' : ''}` },
      h('div', { class: 'topic-head' }, icon(ic[info.status], info.status === 'mastered'),
        h('div', { class: 'text' }, h('h3', { class: 'md-title-medium', lang: S.lang }, titleOf(tp)),
          h('div', { class: 'supporting' }, t(`topics.${info.status}`), ' · ', t('topics.count', { m: info.mastered, n: info.total }))),
        focus ? h('span', { class: 'md-chip assist' }, t('topics.chosen')) : null),
      h('div', { class: 'meter wide' }, h('span', { style: { width: `${info.total ? (info.mastered / info.total) * 100 : 0}%` } })),
      h('div', { class: 'row' },
        h('button', { class: `md-btn ${info.status === 'locked' ? 'outlined' : 'filled'}`, onclick: () => practiseTopic(tp) },
          icon(info.status === 'locked' ? 'lock_open' : 'play_arrow'), t(info.status === 'locked' ? 'topics.openPractise' : 'topics.practise')),
        lessonButton(tp)),
      h('details', { class: 'topic-skills' }, h('summary', { class: 'md-label-large' }, t('topics.skills', { n: tp.skills.length })),
        tp.skills.map((id) => skillRow(SK.byId.get(id)))));
  };
  const grades = [...new Set(SK.topics.map((x) => x.grade))].filter((g) => g <= L.grade).sort();
  // the child's grade first: that is what a parent looks for; earlier grades below, for revision
  const sections = [L.grade, ...grades.filter((g) => g !== L.grade).reverse()].filter((g) => grades.includes(g)).map((g) =>
    [h('h2', { class: 'section-title' }, t('skills.grade', { g })), ...SK.topics.filter((x) => x.grade === g).map(topicCardOf)]);
  shell('topics', topBar(t('topics.title')), h('main', { class: 'screen stack' }, h('p', { class: 'md-body-medium muted' }, t('topics.hint')), sections));
}

// --- topic lessons: the theory of a topic, read before practising --------------------------------------
const lessonButton = (tp) => (tp.lesson && S.base ? h('button', { class: 'md-btn tonal', onclick: () => go('lesson', tp.id) }, icon('auto_stories'), t('lesson.read')) : null);
const lessonCache = new Map();
async function viewLesson(id) {
  const tp = SK.topicById.get(id);
  if (!tp?.lesson || !S.base) return go('topics');
  const host = h('div', { class: 'guide-host' }, h('p', { class: 'muted' }, '…'));
  shell('topics', topBar(t('lesson.title'), { back: () => history.length > 1 ? history.back() : go('topics'),
    actions: [h('button', { class: 'md-icon-btn md-state', 'aria-label': t('lesson.print'), onclick: () => window.print() }, icon('print'))] }),
    h('main', { class: 'screen stack lesson' }, host,
      h('div', { class: 'row lesson-end' },
        h('button', { class: 'md-btn filled large', onclick: () => practiseTopic(tp) }, icon('play_arrow', true), t('lesson.practise')))));
  try {
    if (!lessonCache.has(id)) {
      const res = await fetch(new URL(tp.lesson, S.base));
      if (!res.ok) throw new Error(`${res.status}`);
      lessonCache.set(id, await res.text());
    }
    clear(host);
    host.append(renderMarkdown(lessonCache.get(id)));
  } catch {
    clear(host);
    host.append(h('p', { class: 'muted' }, t('lesson.error')));
  }
}

// --- parent view --------------------------------------------------------------------------------
function viewParent() {
  const p = child(), st = state(p), pr = st.progress;
  const weak = Object.entries(pr.skills).filter(([, s]) => s.seen >= 3 && s.wrong / s.seen > 0.3)
    .sort((a, b) => b[1].wrong / b[1].seen - a[1].wrong / a[1].seen).slice(0, 8);
  const byGame = {};
  for (const s of Object.values(pr.skills)) for (const [g, c] of Object.entries(s.byGame || {})) {
    const x = (byGame[g] ||= { right: 0, wrong: 0 }); x.right += c.right; x.wrong += c.wrong;
  }
  const pct = (c) => Math.round((c.wrong / (c.right + c.wrong)) * 100);
  const games = Object.entries(byGame).filter(([, c]) => c.right + c.wrong >= 3).sort((a, b) => pct(b[1]) - pct(a[1])).slice(0, 5);
  const W = 7 * 86400000;
  const weeks = [3, 2, 1, 0].map((k) => pr.sessions.filter((s) => now() - s.at >= k * W && now() - s.at < (k + 1) * W));
  const maxN = Math.max(1, ...weeks.map((w) => w.reduce((a, s) => a + s.n, 0)));
  const G = S.registry.GAMES;
  const themeSeg = modeChoice({ auto: t('parent.theme.auto'), light: t('parent.theme.light'), dark: t('parent.theme.dark') });
  const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: async () => {
    try { ALL = importJson(await file.files[0].text()); save(); snackbar(t('parent.imported')); route(); }
    catch { snackbar(t('parent.import.bad')); }
  } });
  shell('parent', topBar(t('parent.title'), { actions: [h('button', { class: 'md-icon-btn md-state', 'aria-label': t('profile.edit'), onclick: () => editProfile(p) }, icon('edit'))] }),
    h('main', { class: 'screen' },
      h('div', { class: 'md-card outlined profile-card' }, h('span', { class: 'avatar large' }, p.avatar),
        h('div', {}, h('div', { class: 'md-title-large' }, p.name), h('div', { class: 'muted' }, t('profiles.grade', { g: p.grade }), ' · ', t('subject.title')))),
      SK.topics.length ? [h('h2', { class: 'section-title' }, t('parent.topics')),
        h('div', { class: 'md-card filled stack' }, h('p', { class: 'md-body-medium' }, t('parent.topics.text')),
          h('div', { class: 'row' }, h('button', { class: 'md-btn filled', onclick: () => go('topics') }, icon('menu_book'), t('home.topic.choose'))))] : null,
      h('h2', { class: 'section-title' }, t('parent.activity')),
      h('div', { class: 'md-card filled' }, h('div', { class: 'bars' }, weeks.map((w, i) => {
        const n = w.reduce((a, s) => a + s.n, 0);
        return h('div', { class: 'bar' }, h('div', { class: 'col' }, h('span', { style: { height: `${(n / maxN) * 100}%` } })), `${n}`, h('br'), ['−3', '−2', '−1', t('parent.thisweek')][i]);
      }))),
      h('h2', { class: 'section-title' }, t('parent.weak')),
      weak.length ? h('div', { class: 'stack' },
        h('div', { class: 'md-card outlined' }, h('ul', { class: 'md-list' }, weak.map(([id, s]) => h('li', { class: 'md-list-item' },
          h('span', { class: 'text' }, SK.byId.get(id) ? titleOf(SK.byId.get(id)) : id, h('div', { class: 'supporting' }, `${s.right}/${s.seen}`)),
          h('div', { class: 'meter' }, h('span', { style: { width: `${pct(s)}%` } })))))),
        S.weakSheetHref ? h('div', { class: 'row' },
          h('a', { class: 'md-btn tonal', href: S.weakSheetHref(weak.map(([id]) => id), p) }, icon('print'), t('parent.weak.print'))) : null)
        : h('p', { class: 'muted' }, t('parent.weak.none')),
      S.guide ? [h('h2', { class: 'section-title' }, t('parent.guide')),
        h('div', { class: 'md-card filled stack' },
          h('div', { class: 'md-title-medium' }, t(S.guide.title)),
          h('p', { class: 'md-body-medium', style: { margin: '0' } }, t(S.guide.text)),
          h('div', { class: 'row' },
            h('button', { class: 'md-btn filled', onclick: () => go('guide') }, icon('auto_stories'), t('parent.guide.read')),
            h('button', { class: 'md-btn outlined', onclick: () => go('guide', 'tips') }, icon('lightbulb'), t('parent.guide.tips'))))] : null,
      games.length ? [h('h2', { class: 'section-title' }, t('parent.games')), h('div', { class: 'md-card outlined' }, h('ul', { class: 'md-list' },
        games.map(([g, c]) => h('li', { class: 'md-list-item' }, icon(G[g]?.icon || 'school'), h('span', { class: 'text' }, G[g]?.title || g),
          h('div', { class: 'meter' }, h('span', { style: { width: `${pct(c)}%` } })), `${pct(c)}%`))))] : null,
      h('h2', { class: 'section-title' }, t('parent.weekly')),
      (st.weekly || []).length ? h('div', { class: 'md-card outlined' }, h('ul', { class: 'md-list' }, st.weekly.slice(-4).reverse().map((w) =>
        h('li', { class: 'md-list-item' }, h('span', { class: 'text' }, new Date(w.at).toLocaleDateString(S.lang)), `${w.right} / ${w.n}`))))
        : h('p', { class: 'muted' }, t('parent.weekly.none')),
      h('h2', { class: 'section-title' }, t('parent.theme')), themeSeg,
      h('h2', { class: 'section-title' }, t('parent.data')),
      h('div', { class: 'row' },
        h('button', { class: 'md-btn tonal', onclick: () => {
          const a = h('a', { href: URL.createObjectURL(new Blob([exportJson(ALL)], { type: 'application/json' })), download: `teachme-progress-${today()}.json` });
          a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        } }, icon('download'), t('parent.export')),
        h('button', { class: 'md-btn outlined', onclick: () => file.click() }, icon('upload'), t('parent.import')), file),
      h('p', { class: 'md-body-medium muted', style: { marginTop: '24px' } }, t('subject.about'), ' ',
        (CUR.curriculum.grades || []).map((g, i) => [i ? ', ' : '', h('a', { href: g.source, target: '_blank', rel: 'noopener' }, t('profiles.grade', { g: g.grade }))]))));
}

// --- parent guide / essay reader ----------------------------------------------------------------
let guideCache = null;
async function viewGuide(mode) {
  if (!S.guide) return go(child() ? 'parent' : 'profiles');
  let onlyTips = mode === 'tips';
  const host = h('div', { class: 'guide-host' }, h('p', { class: 'muted' }, '…'));
  const seg = h('div', { class: 'md-segmented', role: 'radiogroup' },
    [['full', t('parent.guide.full')], ['tips', t('parent.guide.tipsOnly')]].map(([m, label]) =>
      h('button', { type: 'button', 'aria-pressed': String((m === 'tips') === onlyTips), onclick: () => {
        onlyTips = m === 'tips';
        [...seg.children].forEach((b, idx) => b.setAttribute('aria-pressed', String((idx === 1) === onlyTips)));
        draw();
      } }, label)));
  const backTo = () => go(child() ? 'parent' : 'profiles');
  const page = [topBar(t(S.guide.title), { back: backTo }),
    h('main', { class: 'screen stack' }, h('div', { class: 'row', style: { justifyContent: 'center' } }, seg), host)];
  if (child()) shell('parent', ...page);
  else { clear(root); root.className = 'app'; put(root, ...page); }
  function draw() {
    if (!guideCache) return;
    clear(host);
    host.append(renderMarkdown(guideCache, { onlyTips }));
  }
  try {
    if (!guideCache) {
      const res = await fetch(S.guide.url);
      if (!res.ok) throw new Error(`${res.status}`);
      guideCache = await res.text();
    }
    draw();
  } catch {
    clear(host);
    host.append(h('p', { class: 'muted' }, t('parent.guide.error')));
  }
}

// --- start --------------------------------------------------------------------------------------
export async function loadStrings(lang) {
  return fetch(new URL(`i18n/${lang}/app.json`, SHARED)).then((r) => r.json());
}

export async function startApp(subject, mount = document.getElementById('app')) {
  S = subject; root = mount;
  applyTheme();
  try {
    const [cur, shared] = await Promise.all([S.load(), loadStrings(S.lang)]);
    CUR = cur; DATA = cur.data; UI = { ...shared, ...cur.strings }; SK = S.makeSkills(cur.curriculum);
  } catch (e) {
    root.textContent = `${e.message}`;
    return;
  }
  ALL = loadAll();
  document.title = t('subject.title');
  window.addEventListener('hashchange', route);
  route();
  window.__teachme = { get data() { return DATA; }, get skills() { return SK; }, get all() { return ALL; } };
}
