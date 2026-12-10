/*! TeachMe — shared · app shell for any subject: profiles, home, lessons, skill map, parent view · PolyForm Noncommercial 1.0.0 */
// A subject page calls startApp(subject). The subject module provides:
//   id, lang                         e.g. 'bel', 'bg'
//   load()                           → {curriculum, data, draft, strings}   (data goes to the item generators)
//   makeSkills(curriculum)           → the skill graph (shared/js/core/skills.js)
//   registry                         → shared/js/core/registry.js
//   extras                           → optional extra games on the home screen:
//        [{id, icon, title, text, available(api), done(api), view(api)}]   (title/text are string keys)
// Children (profiles) are shared by all subjects; per-subject state lives in profile.subjects[id].
import { makeRng } from '../core/rng.js';
import { unlockedSkills } from '../core/skills.js';
import { composeSession } from '../core/session.js';
import { newProgress, recordSession, decay, loadAll, saveAll, exportJson, importJson, streakWeeks, dayKey, MASTERED } from '../core/progress.js';
import { renderItem } from '../ui/items.js';
import { h, icon, clear, put, snackbar } from '../ui/dom.js';
import { applyTheme, themeControls, modeChoice } from './theme.js';

const AVATARS = ['🦊', '🐻', '🐰', '🦉', '🐢', '🐬', '🦄', '🐝', '🦁', '🐧', '🐸', '🐼'];
const GRADES = [1, 2, 3, 4, 5, 6, 7];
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

/** The subject's part of a child's profile, created on first use. */
function state(p = child()) {
  const st = ((p.subjects ||= {})[S.id] ||= { reachedOrder: 0, progress: newProgress(), daily: {}, weekly: [] });
  return st;
}
/** What the engine needs: the child's grade (capped to the subject's grades) and how far the school is. */
const learner = (p = child()) => ({ grade: Math.min(p.grade, maxGrade()), reachedOrder: p.grade > maxGrade() ? 999 : state(p).reachedOrder });

export { applyTheme };

// --- routing ------------------------------------------------------------------------------------
const ROUTES = { profiles: viewProfiles, home: viewHome, skills: viewSkills, parent: viewParent, play: viewPlay, x: viewExtra };
function go(route, arg) { location.hash = arg ? `#/${route}/${arg}` : `#/${route}`; }
function route() {
  const [, name = '', arg] = location.hash.split('/');
  if (!child() && name !== 'profiles') return go('profiles');
  (ROUTES[name] || viewHome)(arg);
  window.scrollTo(0, 0);
}

function shell(active, ...content) {
  clear(root);
  root.className = 'app has-nav';
  const nav = h('nav', { class: 'md-nav-bar', 'aria-label': t('nav.label') },
    [['home', 'home', t('nav.home')], ['skills', 'route', t('nav.skills')], ['parent', 'family_restroom', t('nav.parent')]].map(([r, ic, label]) =>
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
  p = p || { id: `p${Date.now().toString(36)}`, name: '', grade: 2, avatar: AVATARS[0], subjects: {} };
  const st = state(p);
  const dlg = h('dialog', { class: 'md-dialog' });
  const name = h('input', { value: p.name, maxlength: 20, required: true, autocomplete: 'off', id: 'pname' });
  let grade = p.grade, avatar = p.avatar;
  // grades the subject has no exercises for yet are shown but cannot be chosen (unless the child is already there)
  const gradeSel = h('div', { class: 'md-segmented grade-pick', role: 'radiogroup', 'aria-labelledby': 'pgrade' },
    GRADES.map((g) => {
      const ready = g <= maxGrade();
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
    reachedBox.hidden = grade > maxGrade();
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
    /** Play a list of items in the lesson player; kind is stored with the result. */
    play: (items, kind) => viewPlay(kind, { items }),
  };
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
      h('h2', { class: 'section-title' }, t('home.extras')),
      h('div', { class: 'grid-2' },
        (S.extras || []).filter((x) => !x.available || x.available(A)).map((x) => tile(x.icon, t(x.title), t(x.text), () => go('x', x.id), x.done?.(A))),
        tile('emoji_events', t('home.weekly'), t('home.weekly.text'), () => go('play', 'weekly'), weeklyDone))));
}

function viewExtra(id) {
  const x = (S.extras || []).find((e) => e.id === id);
  if (!x) return go('home');
  x.view(api());
}

// --- player -------------------------------------------------------------------------------------
function viewPlay(kind = 'normal', preset = null) {
  const p = child(), st = state(p);
  const rng = makeRng(now() & 0xffffffff);
  decay(st.progress, now());
  const session = preset || composeSession({ skills: SK, registry: S.registry, data: DATA, progress: st.progress, profile: learner(p), rng, now: now(), kind });
  const queue = session.items.slice();
  const total = queue.length;
  const results = [];
  const retried = new Set();
  const scored = kind === 'normal' || kind === 'weekly';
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
      if (!item.retry && !item.boss) results.push({ skill: item.skill, game: item.game, key: item.key, correct: r.correct, fact: item.fact });
      if (!r.correct && !item.retry && !item.boss && scored) {
        // the wrong item comes back once, before the boss item
        const again = { ...item, retry: true, gameTitle: `${item.gameTitle} · ${t('player.again')}` };
        const bossAt = queue.findIndex((q) => q.boss);
        bossAt >= 0 ? queue.splice(bossAt, 0, again) : queue.push(again);
        retried.add(item.key);
      }
      feedback(sheet, r, item, next);
    }, t);
  };

  function finish() {
    skipBtn.hidden = true;
    let changes = {};
    if (scored) changes = recordSession(st.progress, results, now(), kind);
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
      h('div', { class: 'check-row', style: { justifyContent: 'center' } }, h('button', { class: 'md-btn filled large', onclick: () => go('home') }, icon('home'), t('summary.home'))));
    bar.style.width = '100%';
  }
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
    item.explain && (!r.correct || item.kind === 'steps') ? h('p', { lang: S.lang }, item.explain) : null, btn);
  requestAnimationFrame(() => { sheet.classList.add('open'); btn.focus({ preventScroll: true }); });
}

const dots = (lvl) => h('span', { class: 'level-dots', 'aria-label': `${lvl}/5` }, [1, 2, 3, 4, 5].map((i) => h('i', { class: i <= lvl ? 'on' : '' })));

// --- skill map ----------------------------------------------------------------------------------
function viewSkills() {
  const p = child(), st = state(p), L = learner(p);
  const open = unlockedSkills(SK, L, st.progress);
  const assumed = (s) => s.grade < L.grade || (s.grade === L.grade && s.order <= (L.reachedOrder || 0));
  const grades = [...new Set(SK.list.map((s) => s.grade))].filter((g) => g <= L.grade).sort();
  const sections = grades.map((g) => {
    const items = SK.list.filter((s) => s.grade === g).map((s) => {
      const lvl = st.progress.skills[s.id]?.level || 0;
      const kind = s.blocked ? 'blocked' : lvl >= MASTERED ? 'mastered' : open.has(s.id) ? (assumed(s) && !lvl ? 'assumed' : 'learning') : 'locked';
      const ic = { blocked: 'hourglass_empty', mastered: 'verified', learning: 'school', assumed: 'task_alt', locked: 'lock' }[kind];
      return h('div', { class: `skill-item ${kind === 'locked' || kind === 'blocked' ? 'locked' : 'open'} ${kind}` }, icon(ic, kind === 'mastered'),
        h('div', { class: 'text' }, h('div', { class: 'md-title-small', lang: S.lang }, titleOf(s)),
          h('div', { class: 'supporting' }, t(`skills.${kind}`), ' · ', S.registry.gamesFor(s.id).map((g) => S.registry.GAMES[g].title).join(', '))),
        kind !== 'locked' && kind !== 'blocked' ? dots(lvl) : null);
    });
    return [h('h2', { class: 'section-title' }, t('skills.grade', { g })), ...items];
  });
  shell('skills', topBar(t('skills.title')), h('main', { class: 'screen' }, sections));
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
      h('h2', { class: 'section-title' }, t('parent.activity')),
      h('div', { class: 'md-card filled' }, h('div', { class: 'bars' }, weeks.map((w, i) => {
        const n = w.reduce((a, s) => a + s.n, 0);
        return h('div', { class: 'bar' }, h('div', { class: 'col' }, h('span', { style: { height: `${(n / maxN) * 100}%` } })), `${n}`, h('br'), ['−3', '−2', '−1', t('parent.thisweek')][i]);
      }))),
      h('h2', { class: 'section-title' }, t('parent.weak')),
      weak.length ? h('div', { class: 'md-card outlined' }, h('ul', { class: 'md-list' }, weak.map(([id, s]) => h('li', { class: 'md-list-item' },
        h('span', { class: 'text' }, SK.byId.get(id) ? titleOf(SK.byId.get(id)) : id, h('div', { class: 'supporting' }, `${s.right}/${s.seen}`)),
        h('div', { class: 'meter' }, h('span', { style: { width: `${pct(s)}%` } }))))))
        : h('p', { class: 'muted' }, t('parent.weak.none')),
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
