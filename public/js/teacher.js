import {
  state, assessment, student, staffMember, rosterOf, subOf, ensureSub, maxMarks, totalOf, isFlagged, subFlagged, stage, STAGES, log,
  startProcessing, PROCESS_MS, describe, familyText, newId, now, AGENTS, pctOf, releasedResults,
} from './store.js';
import { ui, commit, notify, go, text } from './core.js';
import { esc, icon, badge, btn, linkBtn, head, empty, select, table, fmt, fmtTime, pct, pctText, kpi, bar, tabs, stepper, downloadCsv, fileOk, plural } from './ui.js';
import { questionPaper } from './components.js';

const me = () => staffMember(state.session.teacherId);
const mine = () => state.assessments.filter((a) => a.teacher === state.session.teacherId);
const subsOf = (a) => rosterOf(a).map((s) => ({ s, sub: subOf(a, s.id) }));
const count = (fn) => mine().reduce((n, a) => n + subsOf(a).filter(fn).length, 0);
const myRequests = () => state.requests.filter((r) => assessment(r.aid)?.teacher === state.session.teacherId);
const myThreads = () => state.threads.filter((t) => t.teacher === state.session.teacherId);
const unread = () => myThreads().filter((t) => t.messages.at(-1)?.from === 'parent');
const ROLE = 'teacher';

const STATUS = {
  missing: ['Not submitted', ''], submitted: ['Submitted · awaiting AI', 'warn'], processing: ['AI evaluating', 'warn'],
  review: ['In review', 'warn'], parked: ['Set aside', 'warn'], approved: ['Approved', 'good'], absent: ['Absent', ''],
};
const statusBadge = (sub) => (sub.released ? badge('Released', 'good') : badge(...STATUS[sub.status]));
const firstHref = (pred, tab) => {
  const a = mine().find((x) => subsOf(x).some(pred));
  return a ? `#/teacher/assessment/${a.id}/${tab}` : '#/teacher/assessments';
};

export const nav = [
  ['home', 'Home', 'home'], ['assessments', 'Assessments', 'book'], ['review', 'Review queue', 'review'], ['insights', 'Insights', 'insights'],
  ['updates', 'Family updates', 'family'], ['requests', 'Re-check requests', 'inbox'], ['messages', 'Parent messages', 'chat'], ['classes', 'Classes', 'users'],
];
export const badges = () => ({
  review: count(({ sub }) => ['review', 'parked'].includes(sub.status)),
  requests: myRequests().filter((r) => r.status === 'open').length,
  messages: unread().length,
});
export const todoCount = () => Object.values(badges()).reduce((a, b) => a + b, 0);

function home() {
  const toEval = count(({ sub }) => sub.status === 'submitted');
  const toReview = badges().review;
  const flags = count(({ sub }) => subFlagged(sub));
  const toRelease = count(({ sub }) => sub.status === 'approved' && !sub.released);
  const drafts = count(({ sub }) => sub.message);
  const notDrafted = count(({ sub }) => sub.released && !sub.message && !sub.sent?.length);
  const openReq = badges().requests;
  const todo = [
    [toEval, `${plural(toEval, 'submission')} ready for AI evaluation`, firstHref(({ sub }) => sub.status === 'submitted', 'evaluate'), 'spark'],
    [toReview, `${plural(toReview, 'script')} waiting for your review${flags ? ` (${flags} with reading flags)` : ''}`, '#/teacher/review', 'review'],
    [toRelease, `approved ${plural(toRelease, 'result')} ready to release`, firstHref(({ sub }) => sub.status === 'approved' && !sub.released, 'results'), 'upload'],
    [notDrafted, `released ${plural(notDrafted, 'result')} without a family update`, firstHref(({ sub }) => sub.released && !sub.message && !sub.sent?.length, 'updates'), 'family'],
    [drafts, `family ${plural(drafts, 'update')} drafted but not sent`, firstHref(({ sub }) => sub.message, 'updates'), 'family'],
    [openReq, `open re-check ${plural(openReq, 'request')}`, '#/teacher/requests', 'inbox'],
    [unread().length, `parent ${plural(unread().length, 'message')} awaiting reply`, '#/teacher/messages', 'chat'],
  ].filter(([n]) => n > 0);
  const recent = [...mine()].sort((x, y) => (y.due || '').localeCompare(x.due || '')).slice(0, 5);
  return head('TEACHER WORKSPACE', `Good day, ${esc(me().name)}`, `${esc(me().subjects.join(', '))} · Sections ${esc(me().sections.join(', '))}`, linkBtn(`${icon('plus')} New assessment`, '#/teacher/assessments?new=1', 'primary'))
    + `<div class="kpis">${kpi(mine().filter((a) => a.status === 'published').length, 'Published assessments')}${kpi(toReview, 'Scripts to review')}${kpi(toRelease, 'Ready to release')}${kpi(openReq + unread().length, 'Requests & messages')}</div>`
    + `<div class="two-col below"><section class="card panel"><h2>Your next actions</h2>${todo.length ? `<ul class="todo">${todo.map(([n, label, href, ic]) => `<li><a href="${href}">${icon(ic)}<span><b>${n}</b> ${label}</span>${icon('arrow')}</a></li>`).join('')}</ul>` : '<p class="muted">You are all caught up.</p>'}</section>
      <section class="card panel"><h2>How an assessment moves</h2><ol class="flow"><li><b>Create</b> questions, answer key and marking criteria, then publish.</li><li><b>Collect</b> work: students upload photos, or you scan the class batch.</li><li><b>Run AI evaluation</b>: six simulated agents read and draft marks.</li><li><b>Review</b> every script: fix readings, adjust marks, confirm each question, approve.</li><li><b>Release</b> approved results to students and parents.</li><li><b>Send family updates</b> you have approved.</li></ol></section></div>`
    + `<section class="card panel below"><header class="split"><h2>Recent assessments</h2>${linkBtn('All assessments', '#/teacher/assessments')}</header>${assessmentTable(recent)}</section>`;
}

function assessmentTable(list) {
  return table(['Assessment', 'Sections', 'Due', 'Stage', 'Submitted', 'Approved', ''], list.map((a) => {
    const rows = subsOf(a);
    const st = stage(a);
    return [`<a href="#/teacher/assessment/${a.id}">${esc(a.title)}</a><br><small class="muted">${esc(a.subject)} · ${esc(a.type)}</small>`, esc(a.sections.join(', ')), fmt(a.due), badge(STAGES[st].label, STAGES[st].tone),
      a.status === 'draft' ? '—' : `${rows.filter(({ sub }) => !['missing', 'absent'].includes(sub.status)).length}/${rows.length}`,
      a.status === 'draft' ? '—' : `${rows.filter(({ sub }) => sub.status === 'approved').length}/${rows.length}`,
      `<span class="row-actions">${linkBtn('Open', `#/teacher/assessment/${a.id}`)}${btn('Duplicate', 't-duplicate', { data: { aid: a.id } })}</span>`];
  }));
}

function assessments() {
  const list = mine().filter((a) => ui.assessFilter === 'all' || stage(a) === ui.assessFilter);
  return head('ASSESSMENTS', 'Assessments', 'Create, publish and track every test, quiz and homework.', btn(`${icon('plus')} New assessment`, 't-new', { tone: 'primary', id: 'new-assessment' }))
    + `<section class="card panel">${select('Filter by stage', 'assess-filter', ui.assessFilter, [['all', 'All stages'], ...Object.entries(STAGES).map(([k, s]) => [k, s.label])], 't-assess-filter')}${assessmentTable(list)}</section>`;
}

function setupTab(a) {
  const t = me();
  return `<form class="card panel" data-form="t-setup" data-aid="${a.id}" novalidate>
    <h2>Assessment details</h2>
    <div class="grid-3"><label>Title<input name="title" value="${esc(a.title)}" maxlength="80" required></label>
      <label>Subject<select name="subject">${t.subjects.map((s) => `<option${s === a.subject ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      <label>Type<select name="type">${['Unit test', 'Quiz', 'Homework', 'Term exam', 'Worksheet'].map((s) => `<option${s === a.type ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
      <label>Due date<input name="due" type="date" value="${esc(a.due)}" required></label>
      <label>Answer language<select name="language">${['English', 'Telugu', 'Hindi'].map((s) => `<option${s === a.language ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
      <label>Question paper (optional)<input name="paper" type="file" accept="application/pdf,image/*"></label></div>
    ${a.paperFile ? `<p class="muted">Attached: ${esc(a.paperFile.name)} — only the file name is kept in this demo.</p>` : ''}
    <fieldset class="checks"><legend>Sections</legend>${t.sections.map((s) => `<label class="check"><input type="checkbox" name="sections" value="${s}"${a.sections.includes(s) ? ' checked' : ''}> ${s}</label>`).join('')}</fieldset>
    <fieldset class="checks"><legend>How will work be collected?</legend>
      <label class="check"><input type="radio" name="mode" value="scan"${a.mode === 'scan' ? ' checked' : ''}> Students write on paper; I scan the class batch</label>
      <label class="check"><input type="radio" name="mode" value="student-upload"${a.mode === 'student-upload' ? ' checked' : ''}> Students photograph and submit their own pages</label></fieldset>
    <label>Instructions for students<textarea name="instructions" rows="2" maxlength="400">${esc(a.instructions)}</textarea></label>
    <h2 class="below">Questions, answer key and marking criteria</h2>
    ${a.questions.map((q, i) => `<fieldset class="question-edit"><legend>Question ${i + 1}</legend>
      <label>Question<textarea name="prompt-${i}" rows="2" maxlength="400">${esc(q.prompt)}</textarea></label>
      <div class="grid-3"><label>Concept / skill<input name="concept-${i}" value="${esc(q.concept)}" maxlength="80"></label><label>Marks<input name="marks-${i}" type="number" min="1" max="20" value="${q.marks}"></label><label>Answer key<input name="answer-${i}" value="${esc(q.answer)}" maxlength="200"></label></div>
      <label>Marking criteria (partial credit)<textarea name="criterion-${i}" rows="2" maxlength="400">${esc(q.criterion)}</textarea></label>
      <label>Suggested practice if not secure<input name="practice-${i}" value="${esc(q.practice)}" maxlength="250"></label>
      ${btn('Remove question', '', { type: 'submit', name: 'intent', value: `remove-${i}`, disabled: a.questions.length === 1 })}</fieldset>`).join('')}
    <div class="actions sticky-actions">${btn(`${icon('plus')} Add question`, '', { type: 'submit', name: 'intent', value: 'add', id: 'add-question' })}${btn('Save draft', '', { type: 'submit', name: 'intent', value: 'save', id: 'save-draft' })}${btn(`${icon('upload')} Publish to students`, '', { type: 'submit', name: 'intent', value: 'publish', tone: 'primary', id: 'publish' })}${btn('Delete draft', 't-delete-draft', { data: { aid: a.id }, tone: 'danger' })}</div>
  </form>`;
}

function overviewTab(a) {
  const rows = subsOf(a);
  const n = (st) => rows.filter(({ sub }) => sub.status === st).length;
  const st = stage(a);
  const next = {
    collecting: n('submitted') ? [`${plural(n('submitted'), 'submission is', 'submissions are')} ready for AI evaluation.`, 'evaluate', 'Run AI evaluation'] : [`Waiting for work: ${rows.length - n('missing') - n('absent')} of ${rows.length} collected.`, 'submissions', 'Manage submissions'],
    processing: ['The AI agents are reading and drafting marks.', 'evaluate', 'Watch progress'],
    review: [`${plural(n('review') + n('parked'), 'script')} need your review.`, 'review', 'Open review desk'],
    release: [`${plural(rows.filter(({ sub }) => sub.status === 'approved' && !sub.released).length, 'approved result')} can be released.`, 'results', 'Release results'],
    released: ['Results are released. Send approved family updates.', 'updates', 'Family updates'],
  }[st];
  return `<div class="next-step">${icon('compass')}<div><h2>Next step</h2><p>${next[0]}</p></div>${linkBtn(`${next[2]} ${icon('arrow')}`, `#/teacher/assessment/${a.id}/${next[1]}`, 'primary')}</div>
    <div class="kpis below">${kpi(rows.length, 'Learners')}${kpi(rows.length - n('missing') - n('absent'), 'Collected')}${kpi(n('review') + n('parked'), 'In review')}${kpi(n('approved'), 'Approved')}${kpi(rows.filter(({ sub }) => sub.released).length, 'Released')}</div>
    <div class="two-col below">${questionPaper(a)}<section class="card panel"><h2>Details</h2><dl class="facts"><dt>Collection</dt><dd>${a.mode === 'scan' ? 'Teacher scans paper' : 'Students upload photos'}</dd><dt>Sections</dt><dd>${esc(a.sections.join(', '))}</dd><dt>Due</dt><dd>${fmt(a.due)}</dd><dt>Language</dt><dd>${esc(a.language)}</dd><dt>Published</dt><dd>${fmt(a.publishedAt)}</dd></dl>
      <div class="actions">${btn('Duplicate as new draft', 't-duplicate', { data: { aid: a.id } })}</div></section></div>`;
}

function submissionsTab(a) {
  const rows = subsOf(a);
  const missing = rows.filter(({ sub }) => sub.status === 'missing').length;
  const locked = Boolean(a.processing);
  return `<section class="card panel"><header class="split"><div><h2>Collect work</h2><p class="muted">${a.mode === 'scan' ? 'Students wrote on paper. Scan the stack and upload it; sheets are matched to students by the roll number on each page (simulated).' : 'Students upload photos from the Student portal. You can still upload a scan for anyone who handed in paper.'}</p></div></header>
    <div class="actions">
      <label class="button primary file-btn">${icon('upload')} Upload scanned batch<input type="file" multiple accept="image/*,application/pdf" data-change="t-upload-batch" data-aid="${a.id}" ${locked || !missing ? 'disabled' : ''}></label>
      ${btn(`Send reminder to ${missing} missing`, 't-remind', { data: { aid: a.id }, disabled: !missing })}
      ${linkBtn(`${icon('spark')} Go to AI evaluation`, `#/teacher/assessment/${a.id}/evaluate`)}
    </div>
    ${table(['Student', 'Section', 'Status', 'Pages', 'Submitted', 'Actions'], rows.map(({ s, sub }) => [
      `${esc(s.name)}<br><small class="muted">Roll ${s.roll}</small>`, s.section, statusBadge(sub),
      sub.pages?.length ? `<details><summary>${plural(sub.pages.length, 'page')}</summary><ul class="plain">${sub.pages.map((p) => `<li>${esc(p.name)}</li>`).join('')}</ul></details>` : '—',
      sub.submittedAt ? `${fmtTime(sub.submittedAt)}<br><small class="muted">by ${sub.by === 'student' ? 'student' : 'teacher scan'}</small>` : '—',
      `<span class="row-actions">${sub.status === 'missing' ? `<label class="button file-btn">Upload scan<input type="file" accept="image/*,application/pdf" data-change="t-upload-one" data-aid="${a.id}" data-sid="${s.id}" aria-label="Upload scan for ${esc(s.name)}"></label>${btn('Mark absent', 't-absent', { data: { aid: a.id, sid: s.id } })}` : ''}${sub.status === 'absent' ? btn('Undo absent', 't-unabsent', { data: { aid: a.id, sid: s.id } }) : ''}${sub.status === 'submitted' && !locked ? btn('Return for resubmission', 't-return', { data: { aid: a.id, sid: s.id } }) : ''}</span>`,
    ]))}</section>`;
}

function evaluateTab(a) {
  const ready = subsOf(a).filter(({ sub }) => sub.status === 'submitted').length;
  const evaluated = subsOf(a).filter(({ sub }) => sub.items);
  const items = evaluated.flatMap(({ sub }) => sub.items).filter((it) => it.confidence !== null);
  let body;
  if (a.processing) {
    const elapsed = Date.now() - a.processing.startedAt;
    const step = Math.min(AGENTS.length - 1, Math.floor(elapsed / (PROCESS_MS / AGENTS.length)));
    body = `<div class="processing" role="status"><h2>Evaluating ${plural(a.processing.sids.length, 'script')}…</h2><progress max="100" value="${Math.min(100, Math.round((elapsed / PROCESS_MS) * 100))}"></progress>
      <ol class="agents">${AGENTS.map(([name, about], i) => `<li class="${i < step ? 'done' : i === step ? 'now' : ''}"><span>${i < step ? icon('check') : i + 1}</span><div><b>${name}</b><small>${about}</small></div><em>${i < step ? 'Done' : i === step ? 'Working' : 'Waiting'}</em></li>`).join('')}</ol></div>`;
  } else {
    body = `<ol class="agents">${AGENTS.map(([name, about], i) => `<li><span>${i + 1}</span><div><b>${name}</b><small>${about}</small></div></li>`).join('')}</ol>
      <div class="actions">${btn(`${icon('spark')} Run AI evaluation on ${plural(ready, 'script')}`, 't-run-ai', { data: { aid: a.id }, tone: 'primary', disabled: !ready, id: 'run-ai' })}${ready ? '' : '<span class="muted">No new submissions to evaluate.</span>'}</div>`;
  }
  return `<div class="two-col"><section class="card panel"><h2>AI evaluation pipeline</h2><p class="muted">Simulated in this demo: no image is read and no model is called. Fixture answers stand in for handwriting; custom questions get no suggestion and must be marked by you.</p>${body}</section>
    <section class="card panel"><h2>Evaluation summary</h2><div class="kpis compact">${kpi(evaluated.length, 'Scripts evaluated')}${kpi(subsOf(a).filter(({ sub }) => subFlagged(sub)).length, 'With reading flags')}${kpi(items.length ? `${Math.round((items.reduce((s, it) => s + it.confidence, 0) / items.length) * 100)}%` : '—', 'Avg. reading confidence')}</div>
      <p class="muted">Readings below ${Math.round(state.settings.flagThreshold * 100)}% confidence are flagged (set by the school admin). Nothing is final until you approve it.</p>
      ${evaluated.length ? linkBtn(`Open review desk ${icon('arrow')}`, `#/teacher/assessment/${a.id}/review`, 'primary') : ''}</section></div>`;
}

function reviewTab(a) {
  if (ui.aid !== a.id) Object.assign(ui, { aid: a.id, sid: ui.sid && subOf(a, ui.sid).items ? ui.sid : '', filter: 'all' });
  const rows = subsOf(a).filter(({ sub }) => sub.items && ['review', 'parked', 'approved'].includes(sub.status));
  if (!rows.length) return empty('Nothing to review yet', 'Run AI evaluation on collected work first.', linkBtn('Go to AI evaluation', `#/teacher/assessment/${a.id}/evaluate`, 'primary'));
  const visible = rows.filter(({ sub }) => ui.filter === 'all' || (ui.filter === 'flagged' ? subFlagged(sub) : sub.status === ui.filter));
  if (!visible.some(({ s }) => s.id === ui.sid)) pickStudent(a, visible[0]?.s.id ?? '');
  return `<div class="desk"><section class="card queue" aria-labelledby="queue-title"><header><h2 id="queue-title">Scripts</h2>${badge(String(visible.length))}</header>
      ${select('Filter scripts', 'review-filter', ui.filter, [['all', 'All scripts'], ['review', 'Needs review'], ['flagged', 'Reading flags'], ['parked', 'Set aside'], ['approved', 'Approved']], 't-review-filter')}
      <div class="queue-list">${visible.map(({ s, sub }) => `<button type="button" class="student-row" data-action="t-select" data-sid="${s.id}" aria-pressed="${s.id === ui.sid}"><span class="avatar" aria-hidden="true">${s.name.split(' ').map((p) => p[0]).join('')}</span><span><strong>${esc(s.name)}</strong><small>${s.section} · Roll ${s.roll}</small></span><span class="row-status ${subFlagged(sub) ? 'warn-text' : ''}">${sub.status === 'approved' ? 'Approved' : sub.status === 'parked' ? 'Set aside' : subFlagged(sub) ? 'Reading flag' : 'Needs review'}</span></button>`).join('') || '<p class="muted">No scripts match this filter.</p>'}</div>
    </section>${ui.sid ? grading(a, student(ui.sid), subOf(a, ui.sid)) : empty('No matching scripts', 'Choose another filter.')}</div>`;
}

function pickStudent(a, sid) {
  ui.sid = sid;
  const items = sid ? subOf(a, sid).items ?? [] : [];
  const flagged = items.findIndex(isFlagged);
  const open = items.findIndex((it) => !it.reviewed);
  ui.q = flagged >= 0 ? flagged : open >= 0 ? open : 0;
}

function grading(a, s, sub) {
  const fixed = sub.status === 'approved';
  const parked = sub.status === 'parked';
  const i = Math.min(ui.q, a.questions.length - 1);
  const item = sub.items[i];
  const q = a.questions[i];
  const pending = sub.items.filter((it) => !it.reviewed).length;
  return `<section class="card grading" aria-labelledby="student-title">
    <header class="grading-head"><div><p class="eyebrow">${esc(a.title.toUpperCase())} · SECTION ${s.section} · ROLL ${s.roll}</p><h2 id="student-title" tabindex="-1">${esc(s.name)}</h2></div>
      ${fixed ? badge('Teacher approved', 'good') : btn(parked ? 'Resume review' : 'Set aside', 't-park', { id: 'park', data: { aid: a.id } })}</header>
    ${parked ? '<p class="inline-note">This script is set aside. Resume it to make changes or approve it.</p>' : ''}
    <div class="grading-columns">
      <section class="paper-panel" aria-label="Original answer sheet"><div class="panel-label"><span>${icon('review')} Source sheet</span>${badge(sub.pages?.[0]?.name ?? 'scan')}</div>
        <div class="paper"><div class="paper-top"><span>${esc(state.school.name.toUpperCase())}</span><span>${plural(sub.pages?.length ?? 1, 'page')}</span></div><h3>${esc(a.title)}</h3><div class="paper-meta">${esc(s.name)} <span>Class ${s.section} · Roll ${s.roll}</span></div>
          ${a.questions.map((qq, k) => `<button class="paper-answer" type="button" data-action="t-question" data-index="${k}" aria-pressed="${k === i}" aria-label="Source question ${k + 1}"><b>${k + 1}. ${esc(qq.prompt)}</b><span>${esc(sub.items[k].paper || '[Illustration unavailable for custom questions]')}</span></button>`).join('')}
        </div><p class="paper-caption">Illustrated fictional sheet. Select an answer to compare it.</p></section>
      <section class="evaluation" aria-label="Question evaluation">
        <div class="question-switch" role="group" aria-label="Question selection">${sub.items.map((it, k) => `<button type="button" id="question-${k}" data-action="t-question" data-index="${k}" aria-pressed="${k === i}">Q${k + 1}${it.reviewed ? icon('check') : isFlagged(it) ? icon('alert') : ''}</button>`).join('')}</div>
        <h3>${esc(q.concept)}</h3><p class="question-prompt">${esc(q.prompt)}</p>
        ${isFlagged(item) ? `<p class="inline-note">${icon('alert')} Low reading confidence (${Math.round(item.confidence * 100)}%). Compare the extracted answer with the sheet.</p>` : ''}
        <details class="criteria"><summary>Answer key &amp; marking criteria</summary><p><b>Key:</b> ${esc(q.answer || '—')}</p><p><b>Criteria:</b> ${esc(q.criterion)}</p></details>
        <form id="question-form" data-form="t-question" data-aid="${a.id}" data-sid="${s.id}" data-q="${i}">
          <fieldset ${fixed || parked ? 'disabled' : ''}>
            <label>Extracted answer <span class="sub-label">Simulated OCR${item.confidence !== null ? ` · ${Math.round(item.confidence * 100)}% confidence` : ''}</span><textarea name="text" rows="2" maxlength="350">${esc(item.text)}</textarea></label>
            <div class="draft"><strong>${item.suggestion === null ? 'Manual marking required' : `AI suggestion · ${item.suggestion}/${q.marks}`}</strong><p>${esc(item.rationale)}</p></div>
            <div class="score-row"><label>Teacher marks<input name="score" type="number" min="0" max="${q.marks}" step="1" value="${item.score ?? ''}" required></label><span>out of ${q.marks}</span></div>
            <label>Feedback to student<textarea name="feedback" rows="3" maxlength="500" required>${esc(item.feedback)}</textarea></label>
            ${fixed || parked ? '' : `<button class="button primary" id="confirm-question" type="submit">${icon('check')} ${item.reviewed ? 'Update confirmed question' : 'Confirm question'}</button>`}
          </fieldset>
        </form>
      </section>
    </div>
    <div class="approval"><div><p class="eyebrow">ASSESSMENT RESULT</p><h3>${fixed ? 'Final' : 'Working'} score <strong>${totalOf(sub)}/${maxMarks(a)}</strong></h3><p>${fixed ? `Approved ${fmtTime(sub.approvedAt)}. ${sub.released ? 'Released to student and family.' : 'Not yet released.'}` : `${sub.items.length - pending} of ${sub.items.length} questions confirmed.`}</p></div>
      ${fixed ? `<div><h3>Approved learning summary</h3><p>${esc(sub.summary)}</p></div>` :
        `<form id="approval-form" data-form="t-approve" data-aid="${a.id}" data-sid="${s.id}"><label>Learning summary <span class="sub-label">Shown to student and family after release</span><textarea id="summary" name="summary" rows="3" maxlength="650" required ${pending || parked ? 'disabled' : ''}>${pending ? '' : esc(sub.summary || describe(a, sub.items))}</textarea></label><p class="muted" id="unconfirmed-edit" hidden>Confirm the edited question before approving.</p>
          <button class="button primary" id="approve-assessment" type="submit" ${pending || parked ? 'disabled' : ''}>${icon('check')} Approve assessment</button>${pending ? `<p class="muted">Confirm all ${sub.items.length} questions to unlock approval.</p>` : ''}</form>`}
    </div></section>`;
}

function resultsTab(a) {
  const rows = subsOf(a);
  const ready = rows.filter(({ sub }) => sub.status === 'approved' && !sub.released).length;
  const waiting = rows.filter(({ sub }) => ['missing', 'submitted', 'processing', 'review', 'parked'].includes(sub.status)).length;
  return `<section class="card panel"><header class="split"><div><h2>Results &amp; release</h2><p class="muted">Releasing shares approved results with students and parents and unlocks family updates. Unapproved scripts stay hidden.</p></div>
      <div class="actions">${btn(`${icon('upload')} Release ${plural(ready, 'approved result')}`, 't-release', { data: { aid: a.id }, tone: 'primary', disabled: !ready, id: 'release' })}${btn(`${icon('download')} Export CSV`, 't-export', { data: { aid: a.id } })}</div></header>
    ${waiting ? `<p class="inline-note">${plural(waiting, 'learner')} still ${waiting === 1 ? 'has' : 'have'} work not yet approved; you can release approved results now and the rest later.</p>` : ''}
    ${table(['Student', 'Section', 'Score', ...a.questions.map((q, i) => `Q${i + 1}<br><small>${esc(q.concept)}</small>`), 'Status'], rows.map(({ s, sub }) => [esc(s.name), s.section,
      sub.status === 'approved' ? bar(pctOf(a, sub)) : '—', ...a.questions.map((q, i) => (sub.status === 'approved' ? `${sub.items[i].score}/${q.marks}` : '—')), statusBadge(sub)]))}</section>`;
}

function updatesTab(a) {
  const rows = subsOf(a).filter(({ sub }) => sub.released);
  if (!rows.length) return empty('Release results first', 'Family updates can only be drafted from released, teacher-approved results.', linkBtn('Results & release', `#/teacher/assessment/${a.id}/results`, 'primary'));
  if (!rows.some(({ s }) => s.id === ui.familySid)) ui.familySid = rows[0].s.id;
  const s = student(ui.familySid);
  const sub = subOf(a, s.id);
  const msg = sub.message;
  const canDraft = rows.filter(({ sub: x }) => !x.message && !x.sent?.length).length;
  const canSend = rows.filter(({ s: x, sub: y }) => y.message?.status === 'approved' && x.guardian.consent).length;
  const statusOf = (x) => (x.message?.status === 'draft' ? badge('Draft', 'warn') : x.message?.status === 'approved' ? badge('Approved · not sent', 'warn') : x.sent?.length ? badge(`Sent${x.sent.at(-1).ack ? ' · acknowledged' : ''}`, 'good') : badge('Not drafted'));
  return `<div class="actions">${btn(`Draft ${plural(canDraft, 'update')}`, 't-draft-all', { data: { aid: a.id }, disabled: !canDraft, id: 'draft-all' })}${btn(`${icon('family')} Send ${plural(canSend, 'approved update')}`, 't-send-all', { data: { aid: a.id }, tone: 'primary', disabled: !canSend, id: 'send-all' })}<span class="muted">Each update must be approved individually. Delivery is simulated.</span></div>
    <div class="two-col below"><section class="card panel"><h2>Families</h2>${table(['Student', 'Guardian', 'Channel', 'Status', ''], rows.map(({ s: x, sub: y }) => [esc(x.name), `${esc(x.guardian.name)}<br><small class="muted">${esc(x.guardian.relation)}</small>`, x.guardian.consent ? esc(x.guardian.channel) : badge('No consent', 'warn'), statusOf(y), btn(x.id === ui.familySid ? 'Selected' : 'Open', 't-family-select', { data: { sid: x.id }, disabled: x.id === ui.familySid })]))}</section>
    <section class="card panel"><header class="split"><h2>${esc(s.guardian.name)} · ${esc(s.guardian.channel)}</h2>${statusOf(sub)}</header>
      <p class="muted">About ${esc(s.name)} · ${totalOf(sub)}/${maxMarks(a)}</p>
      ${!s.guardian.consent ? '<p class="inline-note">No consent recorded for this guardian. You can draft, but delivery is blocked until consent is given.</p>' : ''}
      ${s.guardian.language !== 'English' ? `<p class="inline-note">${esc(s.guardian.name)} prefers ${esc(s.guardian.language)}. The demo drafts English only; a teacher-verified translation is required in production.</p>` : ''}
      ${!msg ? btn(sub.sent?.length ? 'Draft follow-up update' : 'Generate draft', 't-draft-one', { data: { aid: a.id, sid: s.id }, id: 'create-message', tone: 'primary' }) :
        msg.status === 'draft' ? `${msg.stale ? `<p class="inline-note">The mark changed after this draft was written. Check the score in the text, or ${btn('regenerate from the latest result', 't-regenerate', { data: { aid: a.id, sid: s.id } })}.</p>` : ''}<form data-form="t-message" data-aid="${a.id}" data-sid="${s.id}"><label>Message<textarea id="message-text" name="text" rows="9" maxlength="1200" required>${esc(msg.text)}</textarea></label>
          <div class="actions"><button type="submit" class="button" name="intent" value="save">Save draft</button><button type="submit" class="button primary" name="intent" value="approve">${icon('check')} Approve message</button></div></form>` :
        `<p class="message-copy">${esc(msg.text)}</p><div class="actions">${btn('Edit (clears approval)', 't-edit-message', { data: { aid: a.id, sid: s.id }, id: 'edit-message' })}${btn(`Send via ${esc(s.guardian.channel)} (simulated)`, 't-send-one', { data: { aid: a.id, sid: s.id }, tone: 'primary', id: 'send-message', disabled: !s.guardian.consent })}</div>`}
      ${sub.sent?.length ? `<h3 class="below">Sent history</h3><ul class="plain history">${sub.sent.map((m) => `<li>${fmtTime(m.at)} · ${esc(m.channel)} · ${m.ack ? `acknowledged ${fmtTime(m.ackAt)}` : 'not acknowledged'}</li>`).join('')}</ul>` : ''}
    </section></div>`;
}

function assessmentPage(route) {
  const a = assessment(route.id);
  if (!a || a.teacher !== state.session.teacherId) return empty('Assessment not found', 'It may belong to another teacher.', linkBtn('Back to assessments', '#/teacher/assessments'));
  const st = stage(a);
  const list = a.status === 'draft' ? [['setup', 'Setup']] : [['overview', 'Overview'], ['submissions', 'Submissions'], ['evaluate', 'AI evaluation'], ['review', 'Review'], ['results', 'Results & release'], ['updates', 'Family updates']];
  const tab = list.some(([k]) => k === route.sub) ? route.sub : list[0][0];
  const views = { setup: setupTab, overview: overviewTab, submissions: submissionsTab, evaluate: evaluateTab, review: reviewTab, results: resultsTab, updates: updatesTab };
  return `<p class="crumbs"><a href="#/teacher/assessments">Assessments</a> / ${esc(a.title)}</p>`
    + head(`${esc(a.subject.toUpperCase())} · ${esc(a.type.toUpperCase())} · ${esc(a.sections.join(', '))}`, esc(a.title), `${plural(a.questions.length, 'question')} · ${maxMarks(a)} marks · Due ${fmt(a.due)}`, badge(STAGES[st].label, STAGES[st].tone))
    + stepper(STAGES[st].step) + tabs(list.map(([k, label]) => [`#/teacher/assessment/${a.id}/${k}`, label, k]), tab) + `<div class="tab-body">${views[tab](a)}</div>`;
}

function reviewQueue() {
  const rows = mine().flatMap((a) => subsOf(a).filter(({ sub }) => ['review', 'parked'].includes(sub.status)).map(({ s, sub }) => ({ a, s, sub })));
  return head('REVIEW QUEUE', 'Review queue', 'Every script across your assessments that still needs a teacher decision.')
    + `<section class="card panel">${table(['Assessment', 'Student', 'Status', 'Confirmed', ''], rows.map(({ a, s, sub }) => [esc(a.title), `${esc(s.name)} · ${s.section}`,
      subFlagged(sub) ? badge('Reading flag', 'warn') : badge(STATUS[sub.status][0], 'warn'), `${sub.items.filter((it) => it.reviewed).length}/${sub.items.length}`,
      linkBtn('Review', `#/teacher/assessment/${a.id}/review?sid=${s.id}`)]))}</section>`;
}

function insights() {
  const options = mine().filter((a) => subsOf(a).some(({ sub }) => sub.status === 'approved'));
  if (!options.length) return head('LEARNING INSIGHTS', 'Insights', '') + empty('No approved results yet', 'Approve at least one script to see insights.');
  if (!options.some((a) => a.id === ui.insightsAid)) ui.insightsAid = options[0].id;
  const a = assessment(ui.insightsAid);
  const approvedRows = subsOf(a).filter(({ sub }) => sub.status === 'approved');
  const group = approvedRows.filter(({ s }) => ui.section === 'all' || s.section === ui.section);
  if (!group.some(({ s }) => s.id === ui.profile)) ui.profile = group[0]?.s.id ?? '';
  const learner = ui.profile && student(ui.profile);
  return head('LEARNING INSIGHTS', 'Insights', 'Approved results only. Drafts never count.', `${select('Assessment', 'insights-aid', a.id, options.map((x) => [x.id, x.title]), 't-insights-aid')}${select('Section', 'insights-section', ui.section, [['all', 'All sections'], ...a.sections.map((x) => [x, `Section ${x}`])], 't-insights-section')}`)
    + `<section class="card panel"><h2>Section outlook</h2><div class="section-grid">${a.sections.map((sec) => {
      const cohort = subsOf(a).filter(({ s }) => s.section === sec);
      const ev = cohort.filter(({ sub }) => sub.status === 'approved');
      return `<div><h3>Section ${sec}</h3><strong>${ev.length ? `${Math.round(ev.reduce((n, { sub }) => n + pctOf(a, sub), 0) / ev.length)}%` : '—'}</strong><p>${ev.length} of ${cohort.length} approved</p></div>`;
    }).join('')}</div></section>
    <div class="two-col below"><section class="card panel"><h2>Concepts &amp; practice groups</h2>${group.length ? a.questions.map((q, i) => {
      const gaps = group.filter(({ sub }) => sub.items[i].score < q.marks);
      const batches = state.practice.filter((p) => p.aid === a.id && p.q === i);
      const assignedIds = batches.flatMap((p) => p.sids);
      const assigned = batches.length ? { sids: assignedIds, done: batches.flatMap((p) => p.done) } : null;
      const eligible = gaps.filter(({ s, sub }) => sub.released && !assignedIds.includes(s.id)).length;
      const unreleased = gaps.filter(({ sub }) => !sub.released).length;
      return `<div class="concept"><div class="split"><h3>${esc(q.concept)}</h3>${badge(`${group.length - gaps.length} of ${group.length} secure`, gaps.length ? 'warn' : 'good')}</div>${bar(pct(group.length - gaps.length, group.length))}
        ${gaps.length ? `<p>${esc(q.practice || 'Plan a re-teach for this concept.')}</p><p class="muted">Practice group: ${gaps.map(({ s }) => esc(s.name)).join(', ')}</p><div class="actions">${assigned ? badge(`Practice assigned · ${assigned.done.length}/${assigned.sids.length} done`, 'good') : ''}${eligible ? btn(`Assign practice to ${eligible}`, 't-assign', { data: { aid: a.id, q: i, section: ui.section } }) : ''}${unreleased ? `<small class="muted">${unreleased} not yet released — release results before assigning practice.</small>` : ''}</div>` : '<p class="muted">Everyone in scope is secure.</p>'}</div>`;
    }).join('') : '<p>No approved results in this scope.</p>'}</section>
    <section class="card panel"><h2>Learner profile</h2>${learner ? `${select('Learner', 'insights-profile', ui.profile, group.map(({ s }) => [s.id, s.name]), 't-insights-profile')}
      <h3>${esc(learner.name)} · ${totalOf(subOf(a, learner.id))}/${maxMarks(a)}</h3><p>${esc(subOf(a, learner.id).summary)}</p>
      <dl class="profile-results">${a.questions.map((q, i) => `<dt>${esc(q.concept)} · ${subOf(a, learner.id).items[i].score}/${q.marks}</dt><dd>${esc(subOf(a, learner.id).items[i].feedback)}</dd>`).join('')}</dl>
      <h3 class="below">Across your released assessments</h3>${table(['Assessment', 'Score'], releasedResults(learner.id).filter(({ a: x }) => x.teacher === state.session.teacherId).map(({ a: x, sub }) => [esc(x.title), bar(pctOf(x, sub))]))}` : '<p>No approved learner in this scope.</p>'}</section></div>`;
}

function updates() {
  const list = mine().filter((a) => a.status === 'published');
  return head('FAMILY COMMUNICATION', 'Family updates', 'Teacher-approved updates only. Pick an assessment to draft, approve and send.')
    + `<section class="card panel">${table(['Assessment', 'Released', 'Drafts', 'Approved, unsent', 'Sent', ''], list.map((a) => {
      const rows = subsOf(a);
      return [esc(a.title), `${rows.filter(({ sub }) => sub.released).length}/${rows.length}`, rows.filter(({ sub }) => sub.message?.status === 'draft').length, rows.filter(({ sub }) => sub.message?.status === 'approved').length, rows.filter(({ sub }) => sub.sent?.length).length, linkBtn('Open', `#/teacher/assessment/${a.id}/updates`)];
    }))}</section>`;
}

function requests() {
  const list = myRequests().filter((r) => ui.requestFilter === 'all' || r.status === ui.requestFilter).sort((x, y) => y.at.localeCompare(x.at));
  return head('RE-CHECKS', 'Re-check requests', 'Students and parents can ask you to look again at a released mark.', select('Show', 'request-filter', ui.requestFilter, [['open', 'Open'], ['all', 'All']], 't-request-filter'))
    + (list.length ? list.map((r) => {
      const a = assessment(r.aid);
      const s = student(r.sid);
      const q = a.questions[r.q];
      const item = subOf(a, s.id).items[r.q];
      return `<article class="card panel request"><header class="split"><div><p class="eyebrow">${esc(a.title.toUpperCase())} · Q${r.q + 1}</p><h2>${esc(s.name)} · ${s.section}</h2><p class="muted">From ${r.from === 'parent' ? `parent (${esc(s.guardian.name)})` : 'student'} · ${fmtTime(r.at)}</p></div>${badge(r.status === 'open' ? 'Open' : r.status === 'accepted' ? 'Accepted' : 'Declined', r.status === 'open' ? 'warn' : 'good')}</header>
        <blockquote>${esc(r.reason)}</blockquote><p><b>${esc(q.prompt)}</b> — current mark ${item.score}/${q.marks}</p><p class="muted">Extracted answer: ${esc(item.text)} · Key: ${esc(q.answer)}</p>
        ${r.status === 'open' ? `<form data-form="t-resolve" data-rid="${r.id}"><div class="grid-3"><label>Revised mark<select name="score">${Array.from({ length: q.marks + 1 }, (_, k) => `<option${k === item.score ? ' selected' : ''}>${k}</option>`).join('')}</select></label></div><label>Response to ${r.from}<textarea name="response" rows="2" maxlength="400" required></textarea></label>
          <div class="actions"><button class="button primary" type="submit" name="intent" value="accept">Accept &amp; update mark</button><button class="button" type="submit" name="intent" value="decline">Decline with reason</button></div></form>` : `<p class="inline-note">${esc(r.response)}</p>`}</article>`;
    }).join('') : empty('No requests', 'Nothing to show for this filter.'));
}

function messages() {
  const threads = myThreads();
  if (!threads.some((t) => t.id === ui.thread)) ui.thread = threads[0]?.id ?? '';
  const t = threads.find((x) => x.id === ui.thread);
  const myStudents = state.students.filter((s) => me().sections.includes(s.section));
  return head('PARENT MESSAGES', 'Parent messages', 'Two-way conversations with guardians. Delivery is simulated.')
    + `<div class="desk"><section class="card queue"><header><h2>Conversations</h2>${badge(String(threads.length))}</header><div class="queue-list">${threads.map((x) => {
      const s = student(x.sid);
      return `<button type="button" class="student-row" data-action="t-thread" data-id="${x.id}" aria-pressed="${x.id === ui.thread}"><span class="avatar" aria-hidden="true">${s.guardian.name[0]}</span><span><strong>${esc(s.guardian.name)}</strong><small>${esc(s.name)}'s ${esc(s.guardian.relation.toLowerCase())}</small></span><span class="row-status ${x.messages.at(-1).from === 'parent' ? 'warn-text' : ''}">${x.messages.at(-1).from === 'parent' ? 'Awaiting reply' : 'Replied'}</span></button>`;
    }).join('') || '<p class="muted">No conversations yet.</p>'}</div>
      <form class="new-thread" data-form="t-new-thread"><h3>Start a conversation</h3><label>Guardian of<select name="sid">${myStudents.map((s) => `<option value="${s.id}"${s.guardian.consent ? '' : ' disabled'}>${esc(s.name)} (${s.section})${s.guardian.consent ? '' : ' — no consent'}</option>`).join('')}</select></label><label>Message<textarea name="text" rows="2" maxlength="600" required></textarea></label><button class="button" type="submit">Send</button></form></section>
    ${t ? `<section class="card panel thread"><h2>${esc(student(t.sid).guardian.name)} · about ${esc(student(t.sid).name)}</h2><ol class="bubbles">${t.messages.map((m) => `<li class="${m.from}"><p>${esc(m.text)}</p><small>${m.from === 'parent' ? 'Parent' : esc(me().name)} · ${fmtTime(m.at)}</small></li>`).join('')}</ol>
      ${student(t.sid).guardian.consent ? '' : '<p class="inline-note">Consent is not recorded for this guardian, so replies are blocked.</p>'}<form data-form="t-reply" data-id="${t.id}"><label>Reply<textarea id="reply-text" name="text" rows="3" maxlength="600" required></textarea></label><button class="button primary" type="submit">Send reply</button></form></section>` : empty('No conversation selected', 'Start one from the left.')}</div>`;
}

function classes() {
  return head('CLASSES', 'Classes', 'Your sections, learners and guardian contact preferences.')
    + me().sections.map((sec) => `<section class="card panel below"><h2>Section ${sec}</h2>${table(['Roll', 'Student', 'Guardian', 'Channel', 'Language', 'Consent', 'Average (released)'], state.students.filter((s) => s.section === sec).map((s) => {
      const res = releasedResults(s.id).filter(({ a }) => a.teacher === state.session.teacherId);
      return [s.roll, esc(s.name), `${esc(s.guardian.name)} (${esc(s.guardian.relation)})`, esc(s.guardian.channel), esc(s.guardian.language), s.guardian.consent ? badge('Given', 'good') : badge('Not recorded', 'warn'), res.length ? bar(Math.round(res.reduce((n, { a, sub }) => n + pctOf(a, sub), 0) / res.length)) : '—'];
    }))}</section>`).join('');
}

export const pages = { home, assessments, assessment: assessmentPage, review: reviewQueue, insights, updates, requests, messages, classes };

export function onRoute(route) {
  if (route.page === 'assessment' && route.query.get('sid')) {
    const a = assessment(route.id);
    if (a) { ui.aid = a.id; ui.filter = 'all'; pickStudent(a, route.query.get('sid')); }
  }
}

function createDraft() {
  const t = me();
  const a = {
    id: newId('as'), title: 'Untitled assessment', subject: t.subjects[0] ?? 'General', teacher: t.id, type: 'Unit test', sections: [t.sections[0]].filter(Boolean),
    due: '', mode: 'scan', language: 'English', instructions: '', status: 'draft', createdAt: now(), publishedAt: null, releasedAt: null, processing: null, paperFile: null,
    questions: [{ id: newId('q'), prompt: '', concept: '', marks: 2, answer: '', criterion: '', practice: '' }],
  };
  state.assessments.push(a);
  log(ROLE, 'Assessment drafted', a.title);
  commit('Draft created. Add questions and marking criteria, then publish.');
  go(`#/teacher/assessment/${a.id}/setup`);
}
export const onRouteNew = (route) => { if (route.page === 'assessments' && route.query.get('new')) { history.replaceState(null, '', '#/teacher/assessments'); createDraft(); return true; } return false; };

const sub = (d) => ensureSub(assessment(d.aid), d.sid);
export const actions = {
  't-new': createDraft,
  't-duplicate': (d) => {
    const src = assessment(d.aid);
    const copy = { ...structuredClone(src), id: newId('as'), title: `${src.title} (copy)`, status: 'draft', teacher: state.session.teacherId, createdAt: now(), publishedAt: null, releasedAt: null, processing: null, questions: src.questions.map((q) => ({ ...q, id: newId('q') })) };
    state.assessments.push(copy);
    log(ROLE, 'Assessment duplicated', src.title);
    commit('Copy created as a draft.');
    go(`#/teacher/assessment/${copy.id}/setup`);
  },
  't-delete-draft': (d) => {
    const a = assessment(d.aid);
    if (a?.status !== 'draft' || !window.confirm(`Delete the draft "${a.title}"?`)) return;
    state.assessments = state.assessments.filter((x) => x.id !== a.id);
    log(ROLE, 'Draft deleted', a.title);
    commit('Draft deleted.');
    go('#/teacher/assessments');
  },
  't-absent': (d) => { Object.assign(sub(d), { status: 'absent' }); log(ROLE, 'Marked absent', `${student(d.sid).name} · ${assessment(d.aid).title}`); commit(`${student(d.sid).name} marked absent.`); },
  't-unabsent': (d) => { Object.assign(sub(d), { status: 'missing' }); commit('Absence removed.'); },
  't-return': (d) => {
    if (!window.confirm('Return this submission so the student can upload again?')) return;
    Object.assign(sub(d), { status: 'missing', pages: [], submittedAt: null });
    log(ROLE, 'Submission returned', `${student(d.sid).name} · ${assessment(d.aid).title}`);
    commit('Submission returned to the student.');
  },
  't-remind': (d) => {
    const a = assessment(d.aid);
    const n = subsOf(a).filter(({ sub: x }) => x.status === 'missing').length;
    log(ROLE, 'Reminder sent', `${a.title} · ${n} learners (simulated)`);
    commit(`Reminder queued for ${plural(n, 'learner')} (simulated — nothing was sent).`);
  },
  't-run-ai': (d) => {
    const a = assessment(d.aid);
    if (a.processing) return;
    const n = startProcessing(a);
    if (!n) return;
    log(ROLE, 'AI evaluation started', `${a.title} · ${n} scripts`);
    commit(`AI evaluation started for ${plural(n, 'script')}.`);
  },
  't-select': (d) => { if (!discardEdits()) return; pickStudent(assessment(ui.aid), d.sid); commit('', 'student-title'); },
  't-question': (d) => { if (Number(d.index) === ui.q || !discardEdits()) return; ui.q = Number(d.index); commit('', `question-${d.index}`); },
  't-park': (d) => {
    if (!discardEdits()) return;
    const x = ensureSub(assessment(d.aid), ui.sid);
    if (x.status === 'approved') return;
    x.status = x.status === 'parked' ? 'review' : 'parked';
    commit(x.status === 'parked' ? 'Script set aside.' : 'Review resumed.', 'park');
  },
  't-release': (d) => {
    const a = assessment(d.aid);
    const ready = subsOf(a).filter(({ sub: x }) => x.status === 'approved' && !x.released);
    if (!ready.length || !window.confirm(`Release ${plural(ready.length, 'approved result')} to students and families?`)) return;
    for (const { sub: x } of ready) Object.assign(x, { released: true, releasedAt: now(), sent: x.sent ?? [], message: x.message ?? null });
    if (stage(a) === 'released') a.releasedAt = now();
    log(ROLE, 'Results released', `${a.title} · ${ready.length} results`);
    commit(`${plural(ready.length, 'result')} released. Students and parents can now see them.`);
  },
  't-export': (d) => {
    const a = assessment(d.aid);
    downloadCsv(`${a.title.replace(/\W+/g, '-').toLowerCase()}-results.csv`, [['Student', 'Section', 'Roll', 'Status', 'Score', 'Max', ...a.questions.map((q, i) => `Q${i + 1} ${q.concept}`)],
      ...subsOf(a).map(({ s, sub: x }) => [s.name, s.section, s.roll, x.released ? 'released' : x.status, x.status === 'approved' ? totalOf(x) : '', maxMarks(a), ...a.questions.map((q, i) => (x.status === 'approved' ? x.items[i].score : ''))])]);
    notify('Results exported as CSV.');
  },
  't-family-select': (d) => { ui.familySid = d.sid; commit(''); },
  't-draft-one': (d) => {
    const a = assessment(d.aid);
    const x = sub(d);
    if (!x.released || x.message) return;
    x.message = { status: 'draft', text: familyText(a, student(d.sid), x, me().name) };
    commit('Draft created. Review and approve it before sending.', 'message-text');
  },
  't-draft-all': (d) => {
    const a = assessment(d.aid);
    const rows = subsOf(a).filter(({ sub: x }) => x.released && !x.message && !x.sent?.length);
    for (const { s, sub: x } of rows) x.message = { status: 'draft', text: familyText(a, s, x, me().name) };
    commit(`${plural(rows.length, 'draft')} created. Approve each one before sending.`);
  },
  't-regenerate': (d) => {
    const x = sub(d);
    if (x.message?.status !== 'draft') return;
    x.message = { status: 'draft', text: familyText(assessment(d.aid), student(d.sid), x, me().name) };
    commit('Draft regenerated from the latest approved result.', 'message-text');
  },
  't-edit-message': (d) => { const x = sub(d); if (x.message?.status !== 'approved') return; x.message.status = 'draft'; commit('Approval cleared. Re-approve after editing.', 'message-text'); },
  't-send-one': (d) => {
    const s = student(d.sid);
    const x = sub(d);
    if (x.message?.status !== 'approved' || !s.guardian.consent) return;
    x.sent = [...(x.sent ?? []), { text: x.message.text, at: now(), channel: s.guardian.channel, ack: false, ackAt: null }];
    x.message = null;
    log(ROLE, 'Family update sent', `${s.name} · ${assessment(d.aid).title} · ${s.guardian.channel} (simulated)`);
    commit(`Delivered to ${s.guardian.name} via ${s.guardian.channel} (simulated — nothing left this browser).`);
  },
  't-send-all': (d) => {
    const a = assessment(d.aid);
    const rows = subsOf(a).filter(({ s, sub: x }) => x.message?.status === 'approved' && s.guardian.consent);
    for (const { s, sub: x } of rows) { x.sent = [...(x.sent ?? []), { text: x.message.text, at: now(), channel: s.guardian.channel, ack: false, ackAt: null }]; x.message = null; }
    log(ROLE, 'Family updates sent', `${a.title} · ${rows.length} (simulated)`);
    commit(`${plural(rows.length, 'update')} delivered (simulated).`);
  },
  't-assign': (d) => {
    const a = assessment(d.aid);
    const i = Number(d.q);
    const q = a.questions[i];
    if (a.teacher !== state.session.teacherId) return;
    const assignedIds = state.practice.filter((p) => p.aid === a.id && p.q === i).flatMap((p) => p.sids);
    const sids = subsOf(a).filter(({ s, sub: x }) => (d.section === 'all' || s.section === d.section) && x.released && x.items[i].score < q.marks && !assignedIds.includes(s.id)).map(({ s }) => s.id);
    if (!sids.length) return;
    const due = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    state.practice.push({ id: newId('p'), aid: a.id, q: i, concept: q.concept, activity: q.practice || `Revisit ${q.concept} with your teacher.`, sids, done: [], due, assignedAt: now() });
    log(ROLE, 'Practice assigned', `${q.concept} · ${sids.length} learners`);
    commit(`Practice assigned to ${plural(sids.length, 'learner')}. It now appears in their Student portal.`);
  },
  't-thread': (d) => { ui.thread = d.id; commit('', 'reply-text'); },
};

export const forms = {
  't-setup': (fd, form, submitter) => {
    const a = assessment(form.dataset.aid);
    if (!a || a.status !== 'draft') return;
    const intent = submitter?.value ?? 'save';
    const questions = a.questions.map((q, i) => ({ ...q, prompt: text(fd, `prompt-${i}`), concept: text(fd, `concept-${i}`), marks: Number(text(fd, `marks-${i}`)), answer: text(fd, `answer-${i}`), criterion: text(fd, `criterion-${i}`), practice: text(fd, `practice-${i}`) }));
    if (questions.some((q) => !Number.isInteger(q.marks) || q.marks < 1 || q.marks > 20)) { notify('Marks must be a whole number from 1 to 20.'); return; }
    const file = fd.get('paper');
    Object.assign(a, { title: text(fd, 'title') || 'Untitled assessment', subject: text(fd, 'subject'), type: text(fd, 'type'), due: text(fd, 'due'), language: text(fd, 'language'), instructions: text(fd, 'instructions'), mode: text(fd, 'mode') || 'scan', sections: fd.getAll('sections').map(String), questions });
    if (file?.name) {
      if (!fileOk(file)) { notify('Attach a PDF or image up to 20 MB.'); return; }
      a.paperFile = { name: file.name };
    }
    if (intent === 'add') { a.questions.push({ id: newId('q'), prompt: '', concept: '', marks: 2, answer: '', criterion: '', practice: '' }); commit('Question added.'); return; }
    if (intent.startsWith('remove-')) { if (a.questions.length > 1) a.questions.splice(Number(intent.slice(7)), 1); commit('Question removed.'); return; }
    if (intent === 'publish') {
      const problems = [];
      if (!a.sections.length) problems.push('choose at least one section');
      if (!a.due) problems.push('set a due date');
      if (a.questions.some((q) => !q.prompt || !q.concept || !q.criterion)) problems.push('give every question a prompt, concept and marking criteria');
      if (problems.length) { commit(`Saved, but cannot publish yet: ${problems.join('; ')}.`); return; }
      Object.assign(a, { status: 'published', publishedAt: now() });
      log(ROLE, 'Assessment published', `${a.title} · ${a.sections.join(', ')}`);
      commit(a.mode === 'scan' ? 'Published. Collect the paper and upload scans from Submissions.' : 'Published. Students can now submit photos from the Student portal.');
      go(`#/teacher/assessment/${a.id}/submissions`);
      return;
    }
    commit('Draft saved.', 'save-draft');
  },
  't-question': (fd, form) => {
    const a = assessment(form.dataset.aid);
    const x = ensureSub(a, form.dataset.sid);
    const i = Number(form.dataset.q);
    if (x.status !== 'review') return;
    const score = Number(text(fd, 'score'));
    if (text(fd, 'score') === '' || !Number.isInteger(score) || score < 0 || score > a.questions[i].marks || !text(fd, 'feedback')) { notify(`Enter whole-number marks from 0 to ${a.questions[i].marks} and feedback.`); return; }
    Object.assign(x.items[i], { text: text(fd, 'text'), score, feedback: text(fd, 'feedback'), reviewed: true });
    ui.dirty = false;
    const next = x.items.findIndex((it) => !it.reviewed);
    if (next >= 0) ui.q = next;
    commit(next >= 0 ? `Q${i + 1} confirmed. Moved to Q${next + 1}.` : 'All questions confirmed. Review the summary and approve.', next >= 0 ? `question-${next}` : 'summary');
  },
  't-approve': (fd, form) => {
    const a = assessment(form.dataset.aid);
    const x = ensureSub(a, form.dataset.sid);
    if (x.status !== 'review' || ui.dirty || x.items.some((it) => !it.reviewed)) { if (ui.dirty) notify('Confirm or discard your edited question before approving.'); return; }
    if (!text(fd, 'summary')) { notify('Enter a learning summary before approving.'); return; }
    Object.assign(x, { summary: text(fd, 'summary'), status: 'approved', approvedAt: now() });
    log(ROLE, 'Assessment approved', `${student(form.dataset.sid).name} · ${a.title} · ${totalOf(x)}/${maxMarks(a)}`);
    const next = subsOf(a).find(({ sub: y }) => y.status === 'review');
    if (next) pickStudent(a, next.s.id);
    commit(next ? `Approved. Next up: ${next.s.name}.` : 'Approved. All scripts reviewed — release results when ready.', 'student-title');
  },
  't-message': (fd, form, submitter) => {
    const x = ensureSub(assessment(form.dataset.aid), form.dataset.sid);
    if (x.message?.status !== 'draft') return;
    if (!text(fd, 'text')) { notify('Enter the message first.'); return; }
    x.message.text = text(fd, 'text');
    const approve = submitter?.value === 'approve';
    if (approve) { x.message.status = 'approved'; x.message.stale = false; log(ROLE, 'Family update approved', `${student(form.dataset.sid).name} · ${assessment(form.dataset.aid).title}`); }
    commit(approve ? 'Message approved. You can now send it.' : 'Draft saved.', approve ? 'send-message' : 'message-text');
  },
  't-resolve': (fd, form, submitter) => {
    const r = state.requests.find((x) => x.id === form.dataset.rid);
    if (r?.status !== 'open') return;
    if (!text(fd, 'response')) { notify('Write a response first.'); return; }
    const a = assessment(r.aid);
    const x = ensureSub(a, r.sid);
    const accept = submitter?.value === 'accept';
    r.status = accept ? 'accepted' : 'declined';
    r.response = text(fd, 'response');
    r.resolvedAt = now();
    if (accept) {
      const before = x.items[r.q].score;
      x.items[r.q].score = Number(text(fd, 'score'));
      x.items[r.q].feedback = `${x.items[r.q].feedback} Re-check: ${r.response}`;
      if (x.message) Object.assign(x.message, { status: 'draft', stale: true });
      log(ROLE, 'Re-check accepted', `${student(r.sid).name} · ${a.title} Q${r.q + 1}: ${before} → ${x.items[r.q].score}`);
    } else log(ROLE, 'Re-check declined', `${student(r.sid).name} · ${a.title} Q${r.q + 1}`);
    commit(accept ? `Mark updated.${x.message ? ' The unsent family update now needs re-approval: its score is out of date.' : x.sent?.length ? ' A family update was already sent — draft a follow-up from Family updates.' : ''}` : 'Request declined with your reason.');
  },
  't-reply': (fd, form) => {
    const t = state.threads.find((x) => x.id === form.dataset.id);
    if (!text(fd, 'text') || t.teacher !== state.session.teacherId) return;
    if (!student(t.sid).guardian.consent) { notify('This guardian has not given consent to be contacted. Ask the school office to record consent first.'); return; }
    t.messages.push({ from: 'teacher', text: text(fd, 'text'), at: now() });
    log(ROLE, 'Parent message replied', student(t.sid).guardian.name);
    commit('Reply sent (simulated).', 'reply-text');
  },
  't-new-thread': (fd) => {
    if (!text(fd, 'text')) return;
    const sid = text(fd, 'sid');
    if (!student(sid)?.guardian.consent) { notify('This guardian has not given consent to be contacted. Ask the school office to record consent first.'); return; }
    let t = state.threads.find((x) => x.sid === sid && x.teacher === state.session.teacherId);
    if (!t) { t = { id: newId('th'), sid, teacher: state.session.teacherId, messages: [] }; state.threads.push(t); }
    t.messages.push({ from: 'teacher', text: text(fd, 'text'), at: now() });
    ui.thread = t.id;
    commit('Message sent (simulated).');
  },
};

// Every teacher mutation that names an assessment must target one the current teacher owns.
const owns = (aid) => !aid || assessment(aid)?.teacher === state.session.teacherId;
for (const [key, fn] of Object.entries(actions)) actions[key] = (d, ...rest) => (owns(d.aid) ? fn(d, ...rest) : undefined);
for (const [key, fn] of Object.entries(forms)) forms[key] = (fd, form, ...rest) => (owns(form.dataset.aid) && (key !== 't-resolve' || owns(state.requests.find((r) => r.id === form.dataset.rid)?.aid)) ? fn(fd, form, ...rest) : undefined);

function uploadTo(a, s, files, role = ROLE) {
  Object.assign(ensureSub(a, s.id), { status: 'submitted', by: role === 'student' ? 'student' : 'teacher', pages: files.map((f) => ({ name: f.name })), submittedAt: now() });
}

export const changes = {
  't-assess-filter': (el) => { ui.assessFilter = el.value; commit('', 'assess-filter'); },
  't-review-filter': (el) => { if (!discardEdits()) { el.value = ui.filter; return; } ui.filter = el.value; commit('', 'review-filter'); },
  't-insights-aid': (el) => { ui.insightsAid = el.value; ui.profile = ''; commit('', 'insights-aid'); },
  't-insights-section': (el) => { ui.section = el.value; commit('', 'insights-section'); },
  't-insights-profile': (el) => { ui.profile = el.value; commit('', 'insights-profile'); },
  't-request-filter': (el) => { ui.requestFilter = el.value; commit('', 'request-filter'); },
  't-upload-one': (el) => {
    const a = assessment(el.dataset.aid);
    if (a?.teacher !== state.session.teacherId) return;
    const files = [...el.files];
    if (!files.length) return;
    if (!files.every(fileOk)) { notify('Upload images or PDFs up to 20 MB.'); el.value = ''; return; }
    uploadTo(a, student(el.dataset.sid), files);
    log(ROLE, 'Scan uploaded', `${student(el.dataset.sid).name} · ${a.title}`);
    commit(`Scan attached for ${student(el.dataset.sid).name}. Only the file name is kept in this demo.`);
  },
  't-upload-batch': (el) => {
    const a = assessment(el.dataset.aid);
    if (a?.teacher !== state.session.teacherId || a.processing) return;
    const files = [...el.files].sort((x, y) => x.name.localeCompare(y.name));
    if (!files.length) return;
    if (!files.every(fileOk)) { notify('Upload images or PDFs up to 20 MB.'); el.value = ''; return; }
    const missing = subsOf(a).filter(({ sub: x }) => x.status === 'missing').map(({ s }) => s);
    const n = Math.min(files.length, missing.length);
    missing.slice(0, n).forEach((s, i) => uploadTo(a, s, [files[i]]));
    log(ROLE, 'Scanned batch uploaded', `${a.title} · ${n} scripts`);
    commit(`Matched ${plural(n, 'scan')} to students by roll number (simulated).${files.length > n ? ` ${files.length - n} unmatched file(s) ignored.` : ''}`);
  },
};

export function discardEdits() {
  if (!ui.dirty) return true;
  if (!window.confirm('Discard your unconfirmed changes to this question?')) return false;
  ui.dirty = false;
  return true;
}

export const input = (target) => {
  if (target.closest('#question-form')) ui.dirty = true;
  if (target.closest('#question-form') && document.getElementById('approve-assessment')) {
    document.getElementById('approve-assessment').disabled = true;
    document.getElementById('unconfirmed-edit').hidden = false;
  }
};

export const actorOptions = () => state.staff.filter((t) => t.role === 'Teacher').map((t) => [t.id, `${t.name} · ${t.subjects.join(', ')}`]);
export const actorValue = () => state.session.teacherId;
export const setActor = (id) => { state.session.teacherId = id; ui.dirty = false; };
export { uploadTo };
