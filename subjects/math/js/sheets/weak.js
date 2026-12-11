/*! TeachMe — Математика · printable A4 sheet tailored to a child's weak skills · PolyForm Noncommercial 1.0.0 */
import { operands, fmt, calc, num } from '../arith.js';
import { makeProblem } from '../problems.js';
import { MODEL } from '../games/words.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ansSpan = (v) => `<span class="ans">${esc(v)}</span>`;
const adapt = (r) => ({
  int: (n) => r.int(0, Math.max(0, n - 1)),
  pick: r.pick,
  chance: r.chance,
  shuffle: (a) => r.shuffle(a),
  sample: (a, k) => r.shuffle(a).slice(0, k),
  next: r.f,
});

function scaleFig(markup) {
  if (!markup) return '';
  return `<div class="weak-fig">${markup}</div>`;
}

function sectionForSkill(skill, { skills, content, registry }) {
  const sid = skill.id, p = skill.params || {};
  const ctxOf = (r) => ({ content, skills, rng: adapt(r), recent: new Set(), used: new Set(), facts: {}, now: 0 });

  // 1. Word-problem modelling skills
  if (MODEL.includes(sid) && p.kinds?.length) {
    return {
      id: sid, label: skill.title_bg, title: `${skill.title_bg} — запиши сметката и отговора.`,
      cols: 1, rowH: 19, weight: 0.75,
      make(r) {
        const pr = makeProblem(skill, content, adapt(r));
        if (!pr) return null;
        const sol = `${fmt(pr.tokens)} = ${num(pr.value)}; ${pr.answerText}`;
        return {
          key: `${pr.template.id}:${Object.values(pr.v).join(',')}`,
          html: `<div class="weak-prob"><div class="wp-text">${esc(pr.text)} ${esc(pr.ask)}</div>` +
            `<div class="wp-line"><span class="line-fill">${ansSpan(sol)}</span></div></div>`,
        };
      },
    };
  }

  // 2. Unknown component / split skills (□ + 5 = 12)
  if (sid.includes('unknown_') || ['g1.num.addends', 'g1.num.subtraction_parts', 'g1.num.split_10', 'g1.num.compare_expr', 'g2.num.compare_expr'].includes(sid)) {
    return {
      id: sid, label: skill.title_bg, title: `${skill.title_bg} — попълни празното място.`,
      cols: 3, rowH: 11, weight: 1, cls: 'small',
      make(r) {
        const it = registry.generate('hidden', sid, ctxOf(r));
        if (!it || !it.display) return null;
        const html = esc(it.display).replace('_', `<span class="blank s">${ansSpan(it.answer)}</span>`);
        return { key: it.key, html: `<div class="task compact"><span class="ex">${html}</span></div>` };
      },
    };
  }

  // 3. Multi-operation expressions (brackets, order of operations, properties, distributive)
  if (['g2.num.brackets', 'g2.num.order_ops', 'g3.num.order_ops', 'g2.num.add_properties', 'g2.num.mul_properties', 'g3.num.mul_sum', 'g3.num.div_sum'].includes(sid)) {
    return {
      id: sid, label: skill.title_bg, title: `${skill.title_bg} — пресметни.`,
      cols: 2, rowH: 11, weight: 1, cls: 'small',
      make(r) {
        for (let k = 0; k < 8; k++) {
          const it = registry.generate('orderops', sid, ctxOf(r)) || registry.generate('hidden', sid, ctxOf(r));
          if (!it || it.kind !== 'number' || !it.display) continue;
          const html = esc(it.display).replace('_', `<span class="blank s">${ansSpan(it.answer)}</span>`);
          return { key: it.key, html: `<div class="task compact"><span class="ex">${html}</span></div>` };
        }
        return null;
      },
    };
  }

  // 4. Direct arithmetic (+, −, ·, :)
  if (p.ops?.length) {
    return {
      id: sid, label: skill.title_bg, title: `${skill.title_bg} — пресметни.`,
      cols: p.max >= 1000 ? 3 : 4, rowH: 10.5, weight: 1.2, cls: 'short',
      make(r) {
        const e = operands({ ...skill, facts: false }, adapt(r));
        const ans = calc(e);
        return {
          key: fmt(e),
          html: `<div class="task compact"><span class="ex">${esc(fmt(e))}</span><span class="eqs">=</span><span class="blank fill">${ansSpan(num(ans))}</span></div>`,
        };
      },
    };
  }

  // 5. Comparing numbers (<, >, =)
  if (sid.includes('compare')) {
    return {
      id: sid, label: skill.title_bg, title: `${skill.title_bg} — постави <, > или =.`,
      cols: 3, rowH: 10.5, weight: 1,
      make(r) {
        const it = registry.generate('compare', sid, ctxOf(r));
        if (!it || !it.display) return null;
        const ans = it.options[it.answer];
        const html = esc(it.display).replace('_', `<span class="blank s">${ansSpan(ans)}</span>`);
        return { key: it.key, html: `<div class="task compact"><span class="ex">${html}</span></div>` };
      },
    };
  }

  // 6. General fallback for any measurement, geometry, place-value, fraction, or table skill
  const preferred = ['perimeter', 'units', 'ruler', 'clock', 'money', 'fractions', 'table', 'hidden', 'numline', 'shapes', 'build', 'truefalse'];
  const games = preferred.filter((g) => registry.gamesFor(sid).includes(g)).concat(registry.gamesFor(sid));
  return {
    id: sid, label: skill.title_bg, title: skill.title_bg,
    cols: 2, rowH: 24, weight: 0.85,
    make(r) {
      const c = ctxOf(r);
      for (const g of games) {
        const it = registry.generate(g, sid, c);
        if (!it) continue;
        if (it.kind === 'number') {
          const disp = it.display ? esc(it.display).replace('_', `<span class="blank s">${ansSpan(it.answer)}</span>`)
            : `<span class="blank">${ansSpan(`${it.answer}${it.unit ? ` ${it.unit}` : ''}`)}</span>`;
          return {
            key: it.key,
            html: `<div class="weak-cell">${scaleFig(it.figure)}<div class="wc-q">${esc(it.question)} ${disp}</div></div>`,
          };
        }
        if (it.kind === 'choice' && !it.optionFigures) {
          const opts = it.options.map((o, idx) => `<span class="${idx === it.answer ? 'ok' : ''}">${esc(o)}</span>`).join(' · ');
          const disp = it.display ? ` <b>${esc(it.display)}</b>` : '';
          return {
            key: it.key,
            html: `<div class="weak-cell">${scaleFig(it.figure)}<div class="wc-q">${esc(it.question)}${disp}</div><div class="opts inline-opts">${opts}</div></div>`,
          };
        }
      }
      return null;
    },
  };
}

/** Build a printable sheet definition (`startSheet`) for up to 6 chosen or weak skill ids. */
export function makeWeakSheet({ skills, content, registry, skillIds }) {
  const chosen = skillIds.map((id) => skills.byId.get(id)).filter((s) => s && !s.blocked).slice(0, 6);
  const list = chosen.length ? chosen : skills.list.filter((s) => !s.blocked).slice(0, 4);
  const sections = list.map((s) => sectionForSkill(s, { skills, content, registry }));
  return {
    id: 'weak',
    defaults: sections.map((s) => s.id),
    extra: [1, Math.max(1, sections.length)],
    sections,
  };
}
