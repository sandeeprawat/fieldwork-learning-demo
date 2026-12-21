const paths = {
  home: 'M3 11 12 4l9 7 M5 10v10h14V10 M10 20v-6h4v6',
  review: 'M6 3h10l4 4v14H6z M16 3v5h4 M9 13h8m-8 4h6',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 19V5 M8 7h7',
  insights: 'M4 20h16 M6 16v-4m6 4V8m6 8V4',
  family: 'M4 5h16v12H9l-5 4z M8 9h8m-8 4h6',
  inbox: 'M3 13h5l2 3h4l2-3h5 M5 5h14l2 8v6H3v-6z',
  chat: 'M21 12a8 8 0 0 1-12 7l-5 1 1-4a8 8 0 1 1 16-4z',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21a7 7 0 0 1 14 0 M17 4a4 4 0 0 1 0 7 M22 21a6 6 0 0 0-4-6',
  upload: 'M12 16V4 M7 9l5-5 5 5 M4 20h16',
  spark: 'M12 3v4m0 10v4M3 12h4m10 0h4 M6 6l2.5 2.5m7 7L18 18M18 6l-2.5 2.5m-7 7L6 18',
  check: 'm5 12 4 4L19 6',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  alert: 'M12 3 2 20h20z M12 9v4m0 3v.1',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  shield: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z M9 12l2 2 4-4',
  plug: 'M9 7V3m6 4V3 M6 7h12v4a6 6 0 0 1-12 0z M12 17v4',
  list: 'M8 6h12M8 12h12M8 18h12 M4 6h.1M4 12h.1M4 18h.1',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  download: 'M12 4v12 M7 11l5 5 5-5 M4 20h16',
  plus: 'M12 5v14M5 12h14',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z m3.5-12.5-2 5-5 2 2-5z',
  trend: 'M3 17l6-6 4 4 8-8 M15 7h6v6',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
};

export const icon = (name) => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name] ?? paths.arrow}"/></svg>`;
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const badge = (text, tone = '') => `<span class="badge ${tone}">${esc(text)}</span>`;
export const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

export function btn(label, action, opts = {}) {
  const { id, data = {}, tone = '', disabled = false, type = 'button', name, value } = opts;
  const attrs = Object.entries(data).map(([k, val]) => ` data-${k}="${esc(val)}"`).join('');
  return `<button type="${type}" class="button ${tone}"${action ? ` data-action="${action}"` : ''}${id ? ` id="${id}"` : ''}${attrs}${name ? ` name="${name}" value="${esc(value)}"` : ''}${disabled ? ' disabled' : ''}>${label}</button>`;
}
export const linkBtn = (label, href, tone = '') => `<a class="button ${tone}" href="${href}">${label}</a>`;
export const head = (kicker, title, copy, extra = '') => `<div class="heading"><div><p class="eyebrow">${kicker}</p><h1>${title}</h1>${copy ? `<p>${copy}</p>` : ''}</div>${extra ? `<div class="actions">${extra}</div>` : ''}</div>`;
export const empty = (title, body, action = '') => `<div class="empty"><h2>${title}</h2><p>${body}</p>${action}</div>`;
export const select = (label, id, value, options, change = id) => `<label class="picker">${label}<select id="${id}" data-change="${change}">${options.map(([key, text]) => `<option value="${esc(key)}"${String(key) === String(value) ? ' selected' : ''}>${esc(text)}</option>`).join('')}</select></label>`;
export const table = (headers, rows, caption = '') => `<div class="table-wrap"><table>${caption ? `<caption>${caption}</caption>` : ''}<thead><tr>${headers.map((x) => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${rows.length ? rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${headers.length}" class="muted">Nothing to show yet.</td></tr>`}</tbody></table></div>`;
export const fmt = (iso) => (iso ? new Date(iso.length === 10 ? `${iso}T12:00:00+05:30` : iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const fmtTime = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
export const pct = (n, d) => (d ? Math.round((n / d) * 100) : null);
export const pctText = (n, d) => (d ? `${pct(n, d)}%` : '—');
export const kpi = (value, label, note = '') => `<div class="kpi"><b>${value}</b><span>${label}</span>${note ? `<small>${note}</small>` : ''}</div>`;
export const bar = (value) => (value === null ? '<span class="muted">—</span>' : `<span class="bar-cell"><progress class="bar" max="100" value="${value}" aria-hidden="true"></progress> ${value}%</span>`);
export const heat = (value) => (value === null ? 'heat-none' : value >= 75 ? 'heat-high' : value >= 50 ? 'heat-mid' : 'heat-low');
export const tabs = (items, current) => `<nav class="tabs" aria-label="Sections">${items.map(([href, label, key]) => `<a href="${href}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;

const STEPS = ['Create', 'Collect work', 'AI evaluate', 'Teacher review', 'Release', 'Family updates'];
export const stepper = (index) => `<ol class="stepper" aria-label="Assessment lifecycle">${STEPS.map((label, i) => `<li class="${i < index ? 'done' : i === index ? 'now' : ''}"${i === index ? ' aria-current="step"' : ''}><span>${i < index ? icon('check') : i + 1}</span>${label}</li>`).join('')}</ol>`;

export function downloadCsv(name, rows) {
  const csv = rows.map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const fileOk = (file) => (file.type.startsWith('image/') || file.type === 'application/pdf') && file.size <= 20 * 1024 * 1024;
