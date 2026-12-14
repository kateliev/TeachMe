/*! TeachMe — shared · safe markdown reader for parent essays and home tips · PolyForm Noncommercial 1.0.0 */
import { h, icon } from './dom.js';

/** Parse inline **bold**, *italic*, `code` and [label](https://…) into safe DOM nodes. */
function inlineNodes(text) {
  const out = [];
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1] != null) out.push(h('strong', {}, ...inlineNodes(m[1])));
    else if (m[2] != null) out.push(h('em', {}, ...inlineNodes(m[2])));
    else if (m[3] != null) out.push(h('code', {}, m[3]));
    else if (m[4] != null) out.push(h('a', { href: m[5], target: '_blank', rel: 'noopener' }, m[4]));
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const TIP_PREFIX = '**За масата вкъщи.**';

/**
 * Render an essay markdown document into a `<article class="essay">` element.
 * When `onlyTips` is true, shows each chapter heading paired only with its "За масата вкъщи" advice card.
 */
export function renderMarkdown(src, { onlyTips = false } = {}) {
  const clean = src.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n*/, '');
  const lines = clean.split('\n');
  const blocks = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (line.startsWith('```')) {
      const code = [];
      i++;
      while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
      i++;
      blocks.push({ type: 'code', text: code.join('\n') });
    } else if (/^#{1,3}\s+/.test(line)) {
      const lvl = /^#+/.exec(line)[0].length;
      blocks.push({ type: 'h', level: lvl, text: line.replace(/^#{1,3}\s+/, '').trim() });
      i++;
    } else if (/^---+\s*$/.test(line)) {
      blocks.push({ type: 'hr' });
      i++;
    } else if (line.startsWith('> ')) {
      const q = [];
      while (i < lines.length && lines[i].startsWith('>')) q.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push({ type: 'quote', text: q.join(' ') });
    } else if (line.startsWith('|')) {
      // a simple table: | a | b |, the second line | --- | --- | marks the header
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) rows.push(lines[i++]);
      const cells = (r) => r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const head = rows.length > 1 && /^\|[\s:|-]+\|?\s*$/.test(rows[1]) ? cells(rows[0]) : null;
      blocks.push({ type: 'table', head, rows: rows.slice(head ? 2 : 0).map(cells) });
    } else if (line.startsWith('- ')) {
      const items = [];
      while (i < lines.length && lines[i].startsWith('- ')) items.push(lines[i++].slice(2).trim());
      blocks.push({ type: 'ul', items });
    } else if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) items.push(lines[i++].replace(/^\d+\.\s+/, '').trim());
      blocks.push({ type: 'ol', items });
    } else {
      const p = [];
      while (i < lines.length && lines[i].trim() && !lines[i].startsWith('#') && !lines[i].startsWith('```')
        && !lines[i].startsWith('> ') && !lines[i].startsWith('- ') && !lines[i].startsWith('|') && !/^\d+\.\s+/.test(lines[i]) && !/^---+\s*$/.test(lines[i])) {
        p.push(lines[i++].trim());
      }
      const text = p.join(' ');
      blocks.push({ type: text.startsWith(TIP_PREFIX) ? 'tip' : 'p', text });
    }
  }

  const art = h('article', { class: 'essay', lang: 'bg' });
  if (onlyTips) {
    let pendingH2 = null;
    for (const b of blocks) {
      if (b.type === 'h' && b.level === 1) art.append(h('h1', {}, ...inlineNodes(b.text)));
      else if (b.type === 'h' && b.level === 2) pendingH2 = b.text;
      else if (b.type === 'tip') {
        if (pendingH2) { art.append(h('h2', {}, ...inlineNodes(pendingH2))); pendingH2 = null; }
        art.append(tipCard(b.text));
      }
    }
    return art;
  }

  for (const b of blocks) {
    switch (b.type) {
      case 'h': art.append(h(`h${b.level}`, {}, ...inlineNodes(b.text))); break;
      case 'hr': art.append(h('hr')); break;
      case 'code': art.append(h('pre', { class: 'essay-code' }, h('code', {}, b.text))); break;
      case 'quote': art.append(h('blockquote', { class: 'essay-quote' }, ...inlineNodes(b.text))); break;
      case 'ul': art.append(h('ul', {}, b.items.map((it) => h('li', {}, ...inlineNodes(it))))); break;
      case 'ol': art.append(h('ol', {}, b.items.map((it) => h('li', {}, ...inlineNodes(it))))); break;
      case 'tip': art.append(tipCard(b.text)); break;
      case 'table': art.append(h('div', { class: 'essay-table' }, h('table', {},
        b.head ? h('thead', {}, h('tr', {}, b.head.map((c) => h('th', {}, ...inlineNodes(c))))) : null,
        h('tbody', {}, b.rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, ...inlineNodes(c))))))))); break;
      case 'p': art.append(h('p', {}, ...inlineNodes(b.text))); break;
      default: break;
    }
  }
  return art;
}

function tipCard(text) {
  const rest = text.slice(TIP_PREFIX.length).trim();
  return h('aside', { class: 'md-card filled essay-tip' },
    h('div', { class: 'essay-tip-head' }, icon('lightbulb', true), 'За масата вкъщи'),
    h('p', {}, ...inlineNodes(rest)));
}
