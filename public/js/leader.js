import { state, rosterOf, subOf, maxMarks, stage, STAGES, staffMember, pctOf, releasedResults } from './store.js';
import { practiceFor } from './components.js';
import { ui, commit, notify } from './core.js';
import { esc, badge, linkBtn, head, empty, table, fmt, pct, pctText, kpi, bar, heat, select, downloadCsv, btn, icon, plural } from './ui.js';

const published = () => state.assessments.filter((a) => a.status === 'published');
const releasedList = () => published().filter((a) => rosterOf(a).some((s) => subOf(a, s.id).released));
const approvedRows = (a) => rosterOf(a).map((s) => ({ s, sub: subOf(a, s.id) })).filter(({ sub }) => sub.status === 'approved');
const avg = (xs) => (xs.length ? Math.round(xs.reduce((n, x) => n + x, 0) / xs.length) : null);
const days = (from, to) => (new Date(to) - new Date(`${from}T12:00:00+05:30`)) / 864e5;

function metrics(list = published()) {
  const subs = list.flatMap((a) => rosterOf(a).map((s) => subOf(a, s.id)));
  const reviewed = list.flatMap((a) => rosterOf(a).flatMap((s) => (subOf(a, s.id).items ?? []).filter((it) => it.reviewed && it.suggestion !== null)));
  const agree = reviewed.filter((it) => it.score === it.suggestion).length;
  const sent = subs.flatMap((x) => x.sent ?? []);
  const turn = list.filter((a) => a.releasedAt).map((a) => days(a.due, a.releasedAt));
  return {
    evaluated: subs.filter((x) => x.items).length, approved: subs.filter((x) => x.status === 'approved').length, pendingReview: subs.filter((x) => ['review', 'parked'].includes(x.status)).length,
    agreement: pct(agree, reviewed.length), overrides: reviewed.length - agree, reviewedItems: reviewed.length, sent: sent.length, acked: sent.filter((m) => m.ack).length,
    turnaround: turn.length ? (turn.reduce((n, x) => n + x, 0) / turn.length).toFixed(1) : null,
  };
}

function support() {
  return state.students.map((s) => {
    const res = releasedResults(s.id);
    const score = avg(res.map(({ a, sub }) => pctOf(a, sub)));
    const gaps = res.flatMap(({ a, sub }) => a.questions.filter((q, i) => sub.items[i].score < q.marks / 2).map((q) => q.concept));
    const open = practiceFor(s.id).filter((p) => !p.done.includes(s.id)).length;
    return { s, score, gaps: [...new Set(gaps)], open, n: res.length };
  });
}

export const nav = [['home', 'Overview', 'home'], ['sections', 'Sections & subjects', 'users'], ['concepts', 'Concept mastery', 'target'], ['support', 'Students needing support', 'heart'], ['teachers', 'Teachers & workload', 'list'], ['reports', 'Reports', 'download']];
export const badges = () => ({ support: support().filter((x) => x.score !== null && x.score < ui.supportBelow).length });
export const todoCount = () => badges().support;

function home() {
  const m = metrics();
  const at = support().filter((x) => x.score !== null && x.score < ui.supportBelow);
  return head('SCHOOL OVERVIEW', 'Learning at a glance', `${esc(state.school.name)} · ${esc(state.school.year)} · approved results only`)
    + `<div class="kpis">${kpi(published().length, 'Published assessments', `${releasedList().length} with released results`)}${kpi(m.evaluated, 'Scripts AI-evaluated')}${kpi(m.pendingReview, 'Awaiting teacher review')}${kpi(m.turnaround ? `${m.turnaround} d` : '—', 'Avg. due → release')}</div>
      <div class="kpis below">${kpi(m.agreement === null ? '—' : `${m.agreement}%`, 'Teacher–AI agreement', `${m.overrides} of ${m.reviewedItems} marks changed by teachers`)}${kpi(m.sent, 'Family updates sent', 'simulated delivery')}${kpi(pctText(m.acked, m.sent), 'Parent acknowledgement')}${kpi(at.length, 'Students needing support', `average below ${ui.supportBelow}%`)}</div>
      <div class="two-col below"><section class="card panel"><h2>Assessment pipeline</h2>${table(['Assessment', 'Teacher', 'Stage', 'Approved'], published().map((a) => [esc(a.title), esc(staffMember(a.teacher).name), badge(STAGES[stage(a)].label, STAGES[stage(a)].tone), `${approvedRows(a).length}/${rosterOf(a).length}`]))}</section>
      <section class="card panel"><h2>Needs attention</h2>${at.length ? `<ul class="plain">${at.map(({ s, score, gaps }) => `<li><b>${esc(s.name)}</b> (${s.section}) · ${score}% · ${esc(gaps.slice(0, 2).join(', ') || 'no single concept')}</li>`).join('')}</ul>${linkBtn('See all', '#/leader/support')}` : '<p class="muted">No students below the threshold.</p>'}</section></div>`;
}

function sections() {
  const subjects = [...new Set(published().map((a) => a.subject))];
  return head('SECTIONS', 'Sections & subjects', 'Average of approved, released results. Coverage shows how much evidence sits behind each number.')
    + `<section class="card panel">${table(['Subject', ...state.sections.map((x) => `Section ${x}`)], subjects.map((subject) => [esc(subject), ...state.sections.map((sec) => {
      const list = releasedList().filter((a) => a.subject === subject && a.sections.includes(sec));
      const rows = list.flatMap((a) => rosterOf(a).filter((s) => s.section === sec).map((s) => ({ a, sub: subOf(a, s.id) })));
      const ev = rows.filter(({ sub }) => sub.released);
      return ev.length ? `${bar(avg(ev.map(({ a, sub }) => pctOf(a, sub))))}<br><small class="muted">${ev.length}/${rows.length} results · ${plural(list.length, 'assessment')}</small>` : '<span class="muted">No released results</span>';
    })]))}</section>`;
}

function concepts() {
  const rows = releasedList().flatMap((a) => a.questions.map((q, i) => ({ a, q, i })));
  return head('CONCEPTS', 'Concept mastery', 'Share of learners at full credit on each concept, from released results.')
    + `<section class="card panel"><div class="legend"><span class="heat-high">75%+</span><span class="heat-mid">50–74%</span><span class="heat-low">&lt;50%</span></div>${table(['Concept', 'Assessment', ...state.sections.map((x) => `Section ${x}`)], rows.map(({ a, q, i }) => [esc(q.concept), `${esc(a.title)}<br><small class="muted">${esc(a.subject)}</small>`, ...state.sections.map((sec) => {
      const ev = rosterOf(a).filter((s) => s.section === sec).map((s) => subOf(a, s.id)).filter((x) => x.released);
      const v = ev.length ? pct(ev.filter((x) => x.items[i].score === q.marks).length, ev.length) : null;
      return `<span class="heat ${heat(v)}">${v === null ? '—' : `${v}%`}</span>`;
    })]))}</section>`;
}

function supportPage() {
  const list = support().filter((x) => x.n).sort((a, b) => a.score - b.score);
  return head('SUPPORT', 'Students needing support', 'Flag learners early so teachers can step in before the next exam.', select('Flag below', 'support-below', ui.supportBelow, [[50, '50%'], [60, '60%'], [70, '70%']], 'l-support'))
    + `<section class="card panel">${table(['Student', 'Section', 'Average', 'Concepts below half marks', 'Open practice', 'Status'], list.map(({ s, score, gaps, open }) => [esc(s.name), s.section, bar(score), esc(gaps.join(', ') || '—'), open, score < ui.supportBelow ? badge('Needs support', 'warn') : badge('On track', 'good')]))}</section>`;
}

function teachersPage() {
  return head('TEACHERS', 'Teachers & workload', 'Where review time is going and how often teachers change AI suggestions.')
    + `<section class="card panel">${table(['Teacher', 'Subjects', 'Assessments', 'Awaiting review', 'Approved', 'AI agreement', 'Avg. due → release'], state.staff.filter((t) => t.role === 'Teacher').map((t) => {
      const list = published().filter((a) => a.teacher === t.id);
      const m = metrics(list);
      return [esc(t.name), esc(t.subjects.join(', ')), list.length, m.pendingReview, m.approved, m.agreement === null ? '—' : `${m.agreement}%`, m.turnaround ? `${m.turnaround} days` : '—'];
    }))}</section>`;
}

function reports() {
  const r = (title, about, action) => `<article class="card panel"><h2>${title}</h2><p>${about}</p>${btn(`${icon('download')} Download CSV`, action, { id: action })}</article>`;
  return head('REPORTS', 'Reports', 'Exports generated in your browser from approved data.')
    + `<div class="use-cases">${r('Results register', 'Every released result with per-question marks.', 'l-export-results')}${r('Concept mastery', 'Full-credit rate by concept and section.', 'l-export-concepts')}${r('Family communication', 'Updates sent and acknowledged, per learner.', 'l-export-updates')}
      <article class="card panel"><h2>Scheduled board report</h2><p>Monthly PDF for the management committee.</p>${btn('Schedule monthly report', 'l-schedule')}</article></div>`;
}

export const pages = { home, sections, concepts, support: supportPage, teachers: teachersPage, reports };

export const actions = {
  'l-export-results': () => {
    downloadCsv('results-register.csv', [['Assessment', 'Subject', 'Student', 'Section', 'Score', 'Max', 'Released'], ...releasedList().flatMap((a) => rosterOf(a).filter((s) => subOf(a, s.id).released).map((s) => [a.title, a.subject, s.name, s.section, subOf(a, s.id).items.reduce((n, it) => n + it.score, 0), maxMarks(a), fmt(subOf(a, s.id).releasedAt)]))]);
    notify('Results register downloaded.');
  },
  'l-export-concepts': () => {
    downloadCsv('concept-mastery.csv', [['Assessment', 'Concept', 'Section', 'Learners', 'At full credit'], ...releasedList().flatMap((a) => a.questions.flatMap((q, i) => state.sections.filter((sec) => a.sections.includes(sec)).map((sec) => {
      const ev = rosterOf(a).filter((s) => s.section === sec).map((s) => subOf(a, s.id)).filter((x) => x.released);
      return [a.title, q.concept, sec, ev.length, ev.filter((x) => x.items[i].score === q.marks).length];
    })))]);
    notify('Concept mastery downloaded.');
  },
  'l-export-updates': () => {
    downloadCsv('family-updates.csv', [['Assessment', 'Student', 'Guardian', 'Channel', 'Sent', 'Acknowledged'], ...published().flatMap((a) => rosterOf(a).flatMap((s) => (subOf(a, s.id).sent ?? []).map((m) => [a.title, s.name, s.guardian.name, m.channel, m.at, m.ack ? m.ackAt : ''])))]);
    notify('Family communication report downloaded.');
  },
  'l-schedule': () => notify('Scheduled reports need email delivery, which is not available in this demo.'),
};

export const forms = {};
export const changes = { 'l-support': (el) => { ui.supportBelow = Number(el.value); commit('', 'support-below'); } };
