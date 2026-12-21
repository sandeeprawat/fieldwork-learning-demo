import { state, maxMarks, totalOf, releasedResults, pctOf, staffMember, assessment, subOf } from './store.js';
import { esc, badge, fmt, table, bar, plural } from './ui.js';

export function questionPaper(a, { keys = true } = {}) {
  return `<section class="card panel"><header class="split"><h2>Question paper</h2>${badge(`${plural(a.questions.length, 'question')} · ${maxMarks(a)} marks`)}</header>
    ${a.instructions ? `<p class="muted">${esc(a.instructions)}</p>` : ''}
    ${a.paperFile ? `<p class="muted">Attached paper: ${esc(a.paperFile.name)} (not stored in demo)</p>` : ''}
    <ol class="paper-list">${a.questions.map((q) => `<li><div class="split"><strong>${esc(q.prompt)}</strong>${badge(`${q.marks} marks`)}</div><p class="muted">${esc(q.concept)}</p>${keys ? `<p><b>Answer key:</b> ${esc(q.answer || '—')}</p><p><b>Criteria:</b> ${esc(q.criterion || '—')}</p>` : ''}</li>`).join('')}</ol></section>`;
}

export function resultCard(a, s, sub, viewer) {
  const requests = state.requests.filter((r) => r.aid === a.id && r.sid === s.id);
  const canRequest = viewer !== 'teacher' && state.settings.allowRechecks;
  return `<section class="card panel result"><header class="split"><div><p class="eyebrow">${esc(a.subject.toUpperCase())} · ${esc(a.type.toUpperCase())} · ${fmt(a.due)}</p><h2>${esc(a.title)}</h2><p class="muted">Approved by ${esc(staffMember(a.teacher)?.name)}</p></div><div class="score-pill" aria-label="Score">${totalOf(sub)}/${maxMarks(a)}</div></header>
    <div class="summary-box"><h3>Teacher's summary</h3><p>${esc(sub.summary)}</p></div>
    <div class="result-list">${a.questions.map((q, i) => {
      const item = sub.items[i];
      const open = requests.find((r) => r.q === i && r.status === 'open');
      const latest = requests.filter((r) => r.q === i).at(-1);
      return `<article class="result-q"><div class="split"><h3>Q${i + 1}. ${esc(q.prompt)}</h3>${badge(`${item.score}/${q.marks}`, item.score === q.marks ? 'good' : 'warn')}</div>
        <p class="muted">${esc(q.concept)}</p><p>${esc(item.feedback)}</p>
        ${latest ? `<p class="inline-note">Re-check ${latest.status === 'open' ? 'requested — waiting for the teacher' : latest.status}${latest.response ? `: ${esc(latest.response)}` : ''}</p>` : ''}
        ${canRequest && !open ? `<details class="recheck"><summary>Request a re-check of Q${i + 1}</summary><form data-form="recheck" data-aid="${a.id}" data-sid="${s.id}" data-q="${i}" data-from="${viewer}"><label>What should the teacher look at again?<textarea name="reason" rows="2" maxlength="400" required></textarea></label><button class="button" type="submit">Send re-check request</button></form></details>` : ''}
      </article>`;
    }).join('')}</div></section>`;
}

export function progressView(s) {
  const results = releasedResults(s.id);
  const concepts = new Map();
  for (const { a, sub } of results) a.questions.forEach((q, i) => concepts.set(`${a.subject} · ${q.concept}`, { score: sub.items[i].score, marks: q.marks, when: a.due }));
  return `<div class="two-col"><section class="card panel"><h2>Results over time</h2>${table(['Date', 'Assessment', 'Score'], results.map(({ a, sub }) => [fmt(a.due), `${esc(a.title)}<br><small class="muted">${esc(a.subject)}</small>`, bar(pctOf(a, sub))]))}</section>
    <section class="card panel"><h2>Concepts</h2><p class="muted">Latest released evidence for each concept.</p>${table(['Concept', 'Latest'], [...concepts].map(([name, c]) => [esc(name), `${badge(`${c.score}/${c.marks}`, c.score === c.marks ? 'good' : 'warn')}`]))}</section></div>`;
}

export function practiceFor(sid) {
  return state.practice.filter((p) => p.sids.includes(sid) && assessment(p.aid) && subOf(assessment(p.aid), sid).released);
}
