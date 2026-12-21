import { state, student, staffMember, subOf, log, now, newId, releasedResults, pctOf } from './store.js';
import { ui, commit, text } from './core.js';
import { esc, icon, badge, btn, linkBtn, head, empty, table, fmt, fmtTime, bar, select, kpi } from './ui.js';
import { resultCard, progressView, practiceFor } from './components.js';

const ROLE = 'parent';
const child = () => student(state.session.childId);
const inbox = () => state.assessments.flatMap((a) => (subOf(a, child().id).sent ?? []).map((m, i) => ({ a, m, i }))).sort((x, y) => y.m.at.localeCompare(x.m.at));
const childTeachers = () => state.staff.filter((t) => t.role === 'Teacher' && t.sections.includes(child().section));
const unacked = () => inbox().filter(({ m }) => !m.ack);
const replies = () => state.threads.filter((t) => t.sid === child().id && t.messages.at(-1)?.from === 'teacher' && !t.parentRead);

export const nav = [['home', 'Overview', 'home'], ['updates', 'Updates', 'family'], ['results', 'Results', 'review'], ['progress', 'Progress', 'trend'], ['messages', 'Message a teacher', 'chat'], ['settings', 'Preferences & consent', 'shield']];
export const badges = () => ({ updates: unacked().length, messages: replies().length });
export const todoCount = () => Object.values(badges()).reduce((a, b) => a + b, 0);

function home() {
  const s = child();
  const latest = releasedResults(s.id).at(-1);
  const pending = state.assessments.filter((a) => a.status === 'published' && a.sections.includes(s.section) && a.mode === 'student-upload' && subOf(a, s.id).status === 'missing');
  const tasks = practiceFor(s.id).filter((p) => !p.done.includes(s.id));
  return head('PARENT PORTAL', `Namaste, ${esc(s.guardian.name)}`, `${esc(s.name)} · Class ${s.section} · ${esc(state.school.name)}`)
    + (!s.guardian.consent ? `<p class="inline-note">You haven't given consent for teacher updates yet, so they can't be delivered to you. ${linkBtn('Review consent', '#/parent/settings')}</p>` : '')
    + `<div class="kpis">${kpi(unacked().length, 'Updates to acknowledge')}${kpi(pending.length, 'Homework not yet submitted')}${kpi(tasks.length, 'Practice tasks open')}${kpi(latest ? `${pctOf(latest.a, latest.sub)}%` : '—', 'Latest result', latest ? esc(latest.a.title) : '')}</div>`
    + `<div class="two-col below"><section class="card panel"><h2>Latest from school</h2>${inbox().length ? inbox().slice(0, 2).map(({ a, m, i }) => messageCard(a, m, i)).join('') : '<p class="muted">No updates yet.</p>'}</section>
      <section class="card panel"><h2>How you can help this week</h2>${tasks.length ? tasks.map((p) => `<p><b>${esc(p.concept)}:</b> ${esc(p.activity)} <small class="muted">Due ${fmt(p.due)}</small></p>`).join('') : '<p class="muted">No open practice.</p>'}
        ${pending.length ? `<h3 class="below">Homework due</h3>${pending.map((a) => `<p>${esc(a.title)} — due ${fmt(a.due)}</p>`).join('')}` : ''}</section></div>`;
}

function messageCard(a, m, i) {
  return `<article class="update"><header class="split"><div><b>${esc(a.title)}</b><small class="muted"> · ${esc(m.channel)} · ${fmtTime(m.at)}</small></div>${m.ack ? badge('Acknowledged', 'good') : badge('New', 'warn')}</header><p class="message-copy">${esc(m.text)}</p>
    <div class="actions">${m.ack ? '' : btn(`${icon('check')} Acknowledge`, 'p-ack', { data: { aid: a.id, i }, tone: 'primary' })}${linkBtn('Full result', `#/parent/result/${a.id}`)}${linkBtn('Ask the teacher', `#/parent/messages?teacher=${a.teacher}`)}</div></article>`;
}

const updates = () => head('UPDATES', 'Updates from teachers', 'Every update here was approved by the teacher before it was sent.') + (inbox().length ? `<div class="stack">${inbox().map(({ a, m, i }) => `<section class="card panel">${messageCard(a, m, i)}</section>`).join('')}</div>` : empty('No updates yet', 'Teachers send updates after results are approved and released.'));

const results = () => head('RESULTS', `${esc(child().name)}'s results`, 'Teacher-approved, released results only.')
  + `<section class="card panel">${table(['Assessment', 'Subject', 'Date', 'Score', ''], releasedResults(child().id).reverse().map(({ a, sub }) => [esc(a.title), esc(a.subject), fmt(a.due), bar(pctOf(a, sub)), linkBtn('Open', `#/parent/result/${a.id}`)]))}</section>`;

function result(route) {
  const a = state.assessments.find((x) => x.id === route.id);
  const sub = a && subOf(a, child().id);
  if (!sub?.released) return empty('Result not available', 'Results appear after the teacher approves and releases them.', linkBtn('Results', '#/parent/results'));
  return `<p class="crumbs"><a href="#/parent/results">Results</a> / ${esc(a.title)}</p>` + resultCard(a, child(), sub, ROLE);
}

const progress = () => head('PROGRESS', `${esc(child().name)}'s progress`, '') + progressView(child());

function messages(route) {
  const teachers = childTeachers();
  if (!teachers.some((t) => t.id === ui.parentTeacher)) ui.parentTeacher = teachers[0]?.id ?? '';
  const t = state.threads.find((x) => x.sid === child().id && x.teacher === ui.parentTeacher);
  if (t?.messages.at(-1)?.from === 'teacher' && !t.parentRead) t.parentRead = true;
  return head('MESSAGES', 'Message a teacher', 'Messages go to the teacher, not to a group. Delivery is simulated.', select('Teacher', 'parent-teacher', ui.parentTeacher, teachers.map((x) => [x.id, `${x.name} · ${x.subjects.join(', ')}`]), 'p-teacher'))
    + `<section class="card panel thread">${t?.messages.length ? `<ol class="bubbles">${t.messages.map((m) => `<li class="${m.from === 'parent' ? 'teacher' : 'parent'}"><p>${esc(m.text)}</p><small>${m.from === 'parent' ? 'You' : esc(staffMember(t.teacher).name)} · ${fmtTime(m.at)}</small></li>`).join('')}</ol>` : '<p class="muted">No messages yet.</p>'}
      <form data-form="p-send"><label>Your message<textarea id="parent-text" name="text" rows="3" maxlength="600" required></textarea></label><p class="muted">Please don't share medical or other sensitive details here.</p><button class="button primary" type="submit">Send</button></form></section>`;
}

function settings() {
  const g = child().guardian;
  return head('PREFERENCES', 'Preferences & consent', 'Choose how you hear from school. You can change this at any time.')
    + `<form class="card panel narrow" data-form="p-settings"><fieldset class="checks"><legend>Preferred channel</legend>${['WhatsApp', 'SMS', 'Email', 'App only'].map((c) => `<label class="check"><input type="radio" name="channel" value="${c}"${g.channel === c ? ' checked' : ''}> ${c}</label>`).join('')}</fieldset>
      <label>Language for updates<select name="language">${['English', 'Telugu', 'Hindi'].map((l) => `<option${g.language === l ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" name="consent" value="yes"${g.consent ? ' checked' : ''}> I consent to receiving teacher-approved updates about ${esc(child().name)} on this channel.</label>
      <p class="muted">Your phone number and email are managed by the school office and are not stored in this demo.</p>
      <button class="button primary" type="submit" id="save-preferences">Save preferences</button></form>`;
}

export const pages = { home, updates, results, result, progress, messages, settings };

export const actions = {
  'p-ack': (d) => {
    const a = state.assessments.find((x) => x.id === d.aid);
    const m = subOf(a, child().id).sent[Number(d.i)];
    if (m.ack) return;
    Object.assign(m, { ack: true, ackAt: now() });
    log(ROLE, 'Update acknowledged', `${child().name} · ${a.title}`);
    commit('Thank you — the teacher can see you have read this update.');
  },
};

export const forms = {
  'p-send': (fd) => {
    if (!text(fd, 'text') || !ui.parentTeacher) return;
    let t = state.threads.find((x) => x.sid === child().id && x.teacher === ui.parentTeacher);
    if (!t) { t = { id: newId('th'), sid: child().id, teacher: ui.parentTeacher, messages: [] }; state.threads.push(t); }
    t.messages.push({ from: 'parent', text: text(fd, 'text'), at: now() });
    t.parentRead = false;
    log(ROLE, 'Message sent to teacher', staffMember(ui.parentTeacher).name);
    commit('Message sent to the teacher (simulated).', 'parent-text');
  },
  'p-settings': (fd) => {
    const g = child().guardian;
    const consent = fd.get('consent') === 'yes';
    if (consent !== g.consent) log(ROLE, consent ? 'Consent given' : 'Consent withdrawn', child().name);
    Object.assign(g, { channel: text(fd, 'channel') || g.channel, language: text(fd, 'language'), consent });
    commit(consent ? 'Preferences saved.' : 'Preferences saved. Updates will not be delivered until you give consent.', 'save-preferences');
  },
};

export function onRoute(route) {
  const wanted = route.query.get('teacher');
  if (route.page === 'messages' && wanted) ui.parentTeacher = wanted;
}

export const changes = { 'p-teacher': (el) => { ui.parentTeacher = el.value; commit('', 'parent-teacher'); } };
export const actorOptions = () => state.students.map((s) => [s.id, `${s.guardian.name} (${s.name}'s ${s.guardian.relation.toLowerCase()})`]);
export const actorValue = () => state.session.childId;
export const setActor = (id) => { state.session.childId = id; ui.parentTeacher = ''; };
