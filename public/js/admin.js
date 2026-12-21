import { state, student, rosterOf, subOf, log, now, newId, releasedResults, maxMarks, totalOf } from './store.js';
import { ui, commit, notify, text } from './core.js';
import { esc, badge, btn, head, table, fmtTime, select, downloadCsv, icon } from './ui.js';

const ROLE = 'admin';
export const nav = [['home', 'School & policies', 'settings'], ['staff', 'Staff & roles', 'users'], ['students', 'Students & guardians', 'list'], ['integrations', 'Integrations', 'plug'], ['privacy', 'Data & privacy', 'shield'], ['audit', 'Audit log', 'book']];
export const badges = () => ({ students: state.students.filter((s) => !s.guardian.consent).length });
export const todoCount = () => badges().students;

function home() {
  const st = state.settings;
  return head('ADMINISTRATION', 'School & policies', 'Settings that apply to every teacher, student and family.')
    + `<div class="two-col"><form class="card panel" data-form="a-school"><h2>School profile</h2><label>School name<input name="name" value="${esc(state.school.name)}" maxlength="80" required></label><label>City<input name="city" value="${esc(state.school.city)}" maxlength="60"></label><label>Academic year<input name="year" value="${esc(state.school.year)}" maxlength="20"></label><button class="button primary" type="submit">Save profile</button></form>
      <form class="card panel" data-form="a-policy"><h2>AI review policy</h2>
        <label>Flag readings below this confidence<select name="threshold" id="threshold">${[0.6, 0.7, 0.8, 0.9, 0.95].map((v) => `<option value="${v}"${v === st.flagThreshold ? ' selected' : ''}>${Math.round(v * 100)}%</option>`).join('')}</select></label>
        <label class="check"><input type="checkbox" checked disabled> Teachers must confirm every question before approval <small class="muted">(always on)</small></label>
        <label class="check"><input type="checkbox" checked disabled> Only the assessing teacher can release results and send family updates <small class="muted">(always on)</small></label>
        <label class="check"><input type="checkbox" name="rechecks" value="yes"${st.allowRechecks ? ' checked' : ''}> Allow students and parents to request re-checks</label>
        <button class="button primary" type="submit" id="save-policy">Save policy</button></form></div>`;
}

function staff() {
  return head('STAFF', 'Staff & roles', 'Who can create assessments, review scripts and see school-wide data.')
    + `<div class="two-col"><section class="card panel">${table(['Name', 'Role', 'Subjects', 'Sections'], state.staff.map((t) => [esc(t.name), badge(t.role), esc(t.subjects.join(', ') || '—'), esc(t.sections.join(', ') || 'All')]))}</section>
      <form class="card panel" data-form="a-staff"><h2>Add staff member</h2><label>Full name<input name="name" maxlength="60" required></label>
        <label>Role<select name="role"><option>Teacher</option><option>Coordinator</option><option>Principal</option><option>School admin</option></select></label>
        <label>Subjects (comma separated)<input name="subjects" maxlength="120" placeholder="Mathematics, Science"></label>
        <fieldset class="checks"><legend>Sections</legend>${state.sections.map((s) => `<label class="check"><input type="checkbox" name="sections" value="${s}"> ${s}</label>`).join('')}</fieldset>
        <button class="button primary" type="submit">Add staff member</button></form></div>`;
}

function students() {
  return head('STUDENTS', 'Students & guardians', 'Roster and guardian contact preferences. Phone numbers are not stored in this demo.')
    + `<section class="card panel">${table(['Roll', 'Student', 'Section', 'Guardian', 'Channel', 'Language', 'Consent', ''], state.students.map((s) => [s.roll, esc(s.name), s.section, `${esc(s.guardian.name)} (${esc(s.guardian.relation)})`, esc(s.guardian.channel), esc(s.guardian.language), s.guardian.consent ? badge('Given', 'good') : badge('Not recorded', 'warn'),
      btn(s.guardian.consent ? 'Record withdrawal' : 'Record paper consent', 'a-consent', { data: { sid: s.id } })]))}</section>
    <div class="two-col below"><form class="card panel" data-form="a-student"><h2>Add student</h2><div class="grid-3"><label>Student name<input name="name" maxlength="60" required></label><label>Section<select name="section">${state.sections.map((s) => `<option>${s}</option>`).join('')}</select></label><label>Roll number<input name="roll" maxlength="4" required></label></div>
      <div class="grid-3"><label>Guardian name<input name="guardian" maxlength="60" required></label><label>Relation<input name="relation" maxlength="30" value="Parent"></label><label>Channel<select name="channel"><option>WhatsApp</option><option>SMS</option><option>Email</option><option>App only</option></select></label></div>
      <label class="check"><input type="checkbox" name="consent" value="yes"> Signed consent form received</label><button class="button primary" type="submit">Add student</button></form>
      <section class="card panel"><h2>Bulk roster import</h2><p>Upload a CSV exported from your student information system.</p><label class="button file-btn">${icon('upload')} Choose CSV<input type="file" accept=".csv,text/csv" data-change="a-import"></label></section></div>`;
}

const INTEGRATIONS = [
  ['WhatsApp Business', 'Send teacher-approved updates using approved message templates.'], ['SMS gateway', 'Fallback delivery for families without WhatsApp.'], ['Email', 'Deliver updates and monthly reports by email.'],
  ['Mobile scanner app', 'Teachers photograph a class stack from a phone.'], ['Student information system', 'Keep rosters, sections and guardians in sync.'], ['Single sign-on', 'Google Workspace or Microsoft accounts for staff.'],
];
const integrations = () => head('INTEGRATIONS', 'Integrations', 'Connections require production credentials and are not active in this demo.')
  + `<div class="use-cases">${INTEGRATIONS.map(([name, about]) => `<article class="card panel"><header class="split"><h2>${name}</h2>${badge('Not connected')}</header><p>${about}</p>${btn('Connect', 'a-connect', { data: { name } })}</article>`).join('')}</div>`;

function privacy() {
  const consented = state.students.filter((s) => s.guardian.consent).length;
  return head('DATA & PRIVACY', 'Data & privacy', 'Student work is sensitive. These controls show how a school would govern it.')
    + `<div class="two-col"><form class="card panel" data-form="a-privacy"><h2>Retention &amp; processing</h2>
        <label>Keep answer-sheet scans for<select name="retention">${[90, 180, 365, 730].map((d) => `<option value="${d}"${d === state.settings.retentionDays ? ' selected' : ''}>${d} days</option>`).join('')}</select></label>
        <label class="check"><input type="checkbox" name="pseudonymise" value="yes"${state.settings.pseudonymise ? ' checked' : ''}> Replace student names with IDs before AI processing</label>
        <p class="muted">Guardian consent: ${consented} of ${state.students.length} recorded.</p><button class="button primary" type="submit">Save</button></form>
      <section class="card panel"><h2>Data requests</h2>${select('Student', 'privacy-student', ui.privacySid || state.students[0].id, state.students.map((s) => [s.id, `${s.name} · ${s.section}`]), 'a-privacy-student')}
        <div class="actions">${btn(`${icon('download')} Export student's data`, 'a-export-student', { id: 'export-student' })}${btn('Request deletion', 'a-delete', { tone: 'danger' })}</div></section></div>`;
}

function audit() {
  const actors = [...new Set(state.audit.map((x) => x.actor))];
  const list = state.audit.filter((x) => ui.auditActor === 'all' || x.actor === ui.auditActor);
  return head('AUDIT', 'Audit log', 'Every consequential action, newest first.', `${select('Actor', 'audit-actor', ui.auditActor, [['all', 'Everyone'], ...actors.map((x) => [x, x])], 'a-audit-actor')}${btn(`${icon('download')} Export`, 'a-export-audit')}`)
    + `<section class="card panel">${table(['When', 'Who', 'Action', 'Detail'], list.map((x) => [fmtTime(x.at), esc(x.actor), esc(x.action), esc(x.detail)]))}</section>`;
}

export const pages = { home, staff, students, integrations, privacy, audit };

export const actions = {
  'a-consent': (d) => {
    const s = student(d.sid);
    s.guardian.consent = !s.guardian.consent;
    log(ROLE, s.guardian.consent ? 'Paper consent recorded' : 'Consent withdrawal recorded', s.name);
    commit(`Consent ${s.guardian.consent ? 'recorded' : 'withdrawn'} for ${s.guardian.name}.`);
  },
  'a-connect': (d) => notify(`${d.name} needs production credentials and is not available in this demo.`),
  'a-export-student': () => {
    const s = student(ui.privacySid || state.students[0].id);
    downloadCsv(`${s.name.replace(/\W+/g, '-').toLowerCase()}-data.csv`, [['Student', 'Section', 'Assessment', 'Score', 'Max', 'Summary'], ...releasedResults(s.id).map(({ a, sub }) => [s.name, s.section, a.title, totalOf(sub), maxMarks(a), sub.summary])]);
    log(ROLE, 'Student data exported', s.name);
    commit(`Exported ${s.name}'s released results.`);
  },
  'a-delete': () => notify('Deletion requires a verified guardian request and a retention check. It is not available in this demo.'),
  'a-export-audit': () => { downloadCsv('audit-log.csv', [['When', 'Who', 'Action', 'Detail'], ...state.audit.map((x) => [x.at, x.actor, x.action, x.detail])]); notify('Audit log exported.'); },
};

export const forms = {
  'a-school': (fd) => { Object.assign(state.school, { name: text(fd, 'name') || state.school.name, city: text(fd, 'city'), year: text(fd, 'year') }); log(ROLE, 'School profile updated', state.school.name); commit('School profile saved.'); },
  'a-policy': (fd) => {
    state.settings.flagThreshold = Number(text(fd, 'threshold'));
    state.settings.allowRechecks = fd.get('rechecks') === 'yes';
    log(ROLE, 'AI review policy updated', `Flag below ${Math.round(state.settings.flagThreshold * 100)}% · re-checks ${state.settings.allowRechecks ? 'on' : 'off'}`);
    commit('Policy saved. Reading flags update immediately in every review queue.', 'save-policy');
  },
  'a-staff': (fd) => {
    const name = text(fd, 'name');
    if (!name) return;
    state.staff.push({ id: newId('st'), name, role: text(fd, 'role'), subjects: text(fd, 'subjects').split(',').map((x) => x.trim()).filter(Boolean), sections: fd.getAll('sections').map(String) });
    log(ROLE, 'Staff member added', `${name} · ${text(fd, 'role')}`);
    commit(`${name} added.`);
  },
  'a-student': (fd) => {
    const [name, section, roll, guardianName] = ['name', 'section', 'roll', 'guardian'].map((k) => text(fd, k));
    if (!name || !roll || !guardianName) { notify('Enter the student name, roll number and guardian.'); return; }
    if (state.students.some((s) => s.section === section && s.roll === roll)) { notify(`Roll ${roll} already exists in ${section}.`); return; }
    state.students.push({ id: newId('s'), name, section, roll, guardian: { name: guardianName, relation: text(fd, 'relation') || 'Parent', channel: text(fd, 'channel'), language: 'English', consent: fd.get('consent') === 'yes' } });
    log(ROLE, 'Student added', `${name} · ${section}`);
    commit(`${name} added to ${section}. They now appear in every published assessment for that section.`);
  },
  'a-privacy': (fd) => {
    state.settings.retentionDays = Number(text(fd, 'retention'));
    state.settings.pseudonymise = fd.get('pseudonymise') === 'yes';
    log(ROLE, 'Privacy settings updated', `Retention ${state.settings.retentionDays} days`);
    commit('Privacy settings saved.');
  },
};

export const changes = {
  'a-import': (el) => { el.value = ''; notify('Roster import is not processed in this demo. Use "Add student" instead.'); },
  'a-privacy-student': (el) => { ui.privacySid = el.value; },
  'a-audit-actor': (el) => { ui.auditActor = el.value; commit('', 'audit-actor'); },
};
