import { state, load, save, resetData, finishDueProcessing, assessment, subOf, log, now, newId, actorName, KEY, currentRev } from './js/store.js';
import { ui, onRender, render, notify, commit, text } from './js/core.js';
import { esc, icon } from './js/ui.js';
import { startPage, ROLES } from './js/start.js';
import * as teacher from './js/teacher.js';
import * as studentRole from './js/student.js';
import * as parent from './js/parent.js';
import * as leader from './js/leader.js';
import * as admin from './js/admin.js';

const modules = { teacher, student: studentRole, parent, leader, admin };
const el = (id) => document.getElementById(id);

function parse() {
  const [path, query = ''] = location.hash.replace(/^#/, '').split('?');
  const [role = '', page = 'home', id = '', sub = ''] = path.split('/').filter(Boolean);
  return { role, page, id, sub, query: new URLSearchParams(query) };
}

function shell(route, mod) {
  const pageKey = mod && mod.pages[route.page] ? route.page : 'home';
  const html = mod ? mod.pages[pageKey](route) : startPage();
  const counts = mod?.badges?.() ?? {};
  const activeNav = { assessment: 'assessments', submit: 'work', result: route.role === 'parent' ? 'results' : 'results' }[pageKey] ?? pageKey;
  el('nav').innerHTML = `<a href="#/"${mod ? '' : ' aria-current="page"'}>${icon('compass')} Start here</a>`
    + (mod ? `<p class="rail-label">${esc(ROLES[route.role][0].toUpperCase())}</p>${mod.nav.map(([key, label, ic]) => `<a href="#/${route.role}${key === 'home' ? '' : `/${key}`}"${key === activeNav ? ' aria-current="page"' : ''}>${icon(ic)} <span>${label}</span>${counts[key] ? `<em class="count" aria-label="${counts[key]} pending">${counts[key]}</em>` : ''}</a>`).join('')}`
      : `<p class="rail-label">ROLES</p>${Object.entries(ROLES).map(([key, [label, , ic]]) => `<a href="#/${key}">${icon(ic)} <span>${label}</span></a>`).join('')}`);
  el('school-name').textContent = state.school.name;
  const roleOptions = [['', 'Start here'], ...Object.entries(ROLES).map(([key, [label]]) => [key, label])];
  const actor = mod?.actorOptions ? `<label class="switch">${route.role === 'parent' ? 'Guardian' : route.role === 'student' ? 'Student' : 'Teacher'}<select id="actor-switch">${mod.actorOptions().map(([v, t]) => `<option value="${esc(v)}"${v === mod.actorValue() ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` : mod ? `<span class="actor">${esc(actorName(route.role))}</span>` : '';
  const todo = mod?.todoCount?.() ?? 0;
  el('topbar-controls').innerHTML = `<label class="switch">Viewing as<select id="role-switch">${roleOptions.map(([v, t]) => `<option value="${v}"${v === route.role ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${actor}${mod ? `<a class="todo-link" href="#/${route.role}">${icon('inbox')} ${todo} to do</a>` : ''}<span class="sandbox"><i></i> Fictional data</span>`;
  el('view').innerHTML = html;
  document.title = `${mod ? `${ROLES[route.role][0]} · ` : ''}Fieldwork`;
}

function draw() {
  const route = parse();
  if (route.role && !modules[route.role]) { location.replace('#/'); return; }
  shell(route, modules[route.role]);
  ui.renderedRev = currentRev();
  formDirty = false;
}
let formDirty = false;
onRender(draw);

const actions = { ...teacher.actions, ...studentRole.actions, ...parent.actions, ...leader.actions, ...admin.actions,
  'reset-demo': () => {
    if (!window.confirm('Reset all demo data in this browser?')) return;
    resetData();
    Object.assign(ui, { aid: '', sid: '', q: 0, filter: 'all', familySid: '', insightsAid: '', profile: '', thread: '', pages: { aid: '', list: [] } });
    commit('Demo data reset.', 'reset-demo');
  },
};
const forms = { ...teacher.forms, ...studentRole.forms, ...parent.forms, ...leader.forms, ...admin.forms,
  recheck: (fd, form) => {
    const a = assessment(form.dataset.aid);
    const sid = form.dataset.sid;
    const q = Number(form.dataset.q);
    if (!a || !subOf(a, sid).released || !state.settings.allowRechecks) return;
    if (state.requests.some((r) => r.aid === a.id && r.sid === sid && r.q === q && r.status === 'open')) return;
    if (!text(fd, 'reason')) { notify('Tell the teacher what to look at again.'); return; }
    state.requests.push({ id: newId('r'), aid: a.id, sid, q, from: form.dataset.from, reason: text(fd, 'reason'), status: 'open', response: '', at: now() });
    log(form.dataset.from, 'Re-check requested', `${a.title} Q${q + 1}`);
    commit('Re-check request sent. The teacher will reply here.');
  },
};
const changes = { ...teacher.changes, ...studentRole.changes, ...parent.changes, ...leader.changes, ...admin.changes };

document.addEventListener('click', (event) => {
  const control = event.target.closest('button[data-action]');
  if (!control || control.disabled || !actions[control.dataset.action]) return;
  actions[control.dataset.action]({ ...control.dataset }, control, parse());
});

document.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-form]');
  if (!form || !forms[form.dataset.form]) return;
  event.preventDefault();
  forms[form.dataset.form](new FormData(form), form, event.submitter, parse());
});

document.addEventListener('change', (event) => {
  const target = event.target;
  if ((target.id === 'role-switch' || target.id === 'actor-switch') && !teacher.discardEdits()) {
    const route = parse();
    target.value = target.id === 'role-switch' ? route.role : modules[route.role].actorValue();
    return;
  }
  if (target.id === 'role-switch') { location.hash = target.value ? `#/${target.value}` : '#/'; return; }
  if (target.id === 'actor-switch') {
    modules[parse().role].setActor(target.value);
    Object.assign(ui, { sid: '', aid: '', familySid: '', profile: '', thread: '' });
    commit(`Now viewing as ${target.selectedOptions[0].textContent}.`, 'actor-switch');
    return;
  }
  const name = target.dataset.change;
  if (name && changes[name]) changes[name](target, parse());
});

document.addEventListener('input', (event) => {
  if (event.target.closest('form')) formDirty = true;
  teacher.input(event.target);
});

window.addEventListener('storage', (event) => {
  if (event.key !== KEY) return;
  load();
  if (formDirty || ui.dirty) { notify('Data changed in another tab. Finish or discard your edit; saving will check for conflicts.'); return; }
  draw();
  notify('Data changed in another tab, so this view was refreshed to the latest version.');
});

// Leaving an unconfirmed review edit by link asks first.
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (link && ui.dirty && !teacher.discardEdits()) event.preventDefault();
}, true);

window.addEventListener('hashchange', (event) => {
  if (ui.dirty && !teacher.discardEdits()) {
    history.replaceState(null, '', event.oldURL);
    return;
  }
  const route = parse();
  if (route.role === 'teacher' && teacher.onRouteNew(route)) return;
  if (route.role === 'teacher') teacher.onRoute(route);
  if (route.role === 'parent') parent.onRoute(route);
  ui.dirty = false;
  draw();
  el('workspace').focus({ preventScroll: true });
  window.scrollTo(0, 0);
});

setInterval(() => {
  if (!state.assessments.some((a) => a.processing)) return;
  const finished = finishDueProcessing();
  const route = parse();
  const watching = route.role === 'teacher' && route.page === 'assessment' && route.sub === 'evaluate';
  if (finished.length) {
    // Processing only touches scripts that no open form can edit, so this tab's own save keeps forms current.
    if (save()) ui.renderedRev = currentRev();
    notify(`AI evaluation finished for ${finished.map((a) => a.title).join(', ')}. Scripts are ready for teacher review.`);
    if (watching || !formDirty) draw();
  } else if (watching) draw();
}, 400);

load();
if (finishDueProcessing().length) save();
const first = parse();
if (!(first.role === 'teacher' && teacher.onRouteNew(first))) {
  if (first.role === 'teacher') teacher.onRoute(first);
  if (first.role === 'parent') parent.onRoute(first);
  render();
}
