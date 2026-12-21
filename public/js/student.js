import { state, student, staffMember, subOf, ensureSub, maxMarks, totalOf, log, now, releasedResults, pctOf, save } from './store.js';
import { ui, commit, notify, go, text } from './core.js';
import { esc, icon, badge, btn, linkBtn, head, empty, table, fmt, fmtTime, bar, fileOk, plural } from './ui.js';
import { questionPaper, resultCard, progressView, practiceFor } from './components.js';

const ROLE = 'student';
const me = () => student(state.session.studentId);
const mine = () => state.assessments.filter((a) => a.status === 'published' && a.sections.includes(me().section)).sort((x, y) => y.due.localeCompare(x.due));

function statusFor(a) {
  const sub = subOf(a, me().id);
  if (sub.released) return ['Results ready', 'good', `#/student/result/${a.id}`, 'View result'];
  if (sub.status === 'missing') return a.mode === 'student-upload' ? ['To submit', 'warn', `#/student/submit/${a.id}`, 'Submit work'] : ['Hand in on paper', '', `#/student/submit/${a.id}`, 'Details'];
  if (sub.status === 'submitted') return ['Submitted', 'good', `#/student/submit/${a.id}`, a.mode === 'student-upload' ? 'View / replace' : 'Details'];
  if (sub.status === 'absent') return ['Marked absent', '', `#/student/submit/${a.id}`, 'Details'];
  return ['Being checked by teacher', 'warn', `#/student/submit/${a.id}`, 'Details'];
}

export const nav = [['home', 'Home', 'home'], ['work', 'My assignments', 'book'], ['results', 'My results', 'review'], ['practice', 'Practice', 'target'], ['progress', 'Progress', 'trend']];
const toSubmit = () => mine().filter((a) => a.mode === 'student-upload' && subOf(a, me().id).status === 'missing');
const newResults = () => mine().filter((a) => subOf(a, me().id).released && !subOf(a, me().id).seenByStudent);
const openPractice = () => practiceFor(me().id).filter((p) => !p.done.includes(me().id));
export const badges = () => ({ work: toSubmit().length, results: newResults().length, practice: openPractice().length });
export const todoCount = () => Object.values(badges()).reduce((a, b) => a + b, 0);

function home() {
  const s = me();
  const todo = [
    ...toSubmit().map((a) => [`Submit ${esc(a.title)}`, `Due ${fmt(a.due)}`, `#/student/submit/${a.id}`, 'upload']),
    ...newResults().map((a) => [`New result: ${esc(a.title)}`, `${totalOf(subOf(a, s.id))}/${maxMarks(a)}`, `#/student/result/${a.id}`, 'review']),
    ...openPractice().map((p) => [`Practice: ${esc(p.concept)}`, `Due ${fmt(p.due)}`, '#/student/practice', 'target']),
  ];
  return head('STUDENT PORTAL', `Hi, ${esc(s.name.split(' ')[0])}`, `Class ${s.section} · Roll ${s.roll}`)
    + `<div class="two-col"><section class="card panel"><h2>To do</h2>${todo.length ? `<ul class="todo">${todo.map(([label, note, href, ic]) => `<li><a href="${href}">${icon(ic)}<span><b>${label}</b> <small class="muted">${note}</small></span>${icon('arrow')}</a></li>`).join('')}</ul>` : '<p class="muted">Nothing to do right now.</p>'}</section>
      <section class="card panel"><h2>How submitting works</h2><ol class="flow"><li>Solve the questions <b>on paper</b>, as usual.</li><li>Open the assignment and <b>photograph each page</b> (or attach a PDF).</li><li>Check the pages, confirm it is your own work, and <b>submit</b>.</li><li>AI drafts marks; <b>your teacher checks and approves</b> every result.</li><li>See feedback, practise, and request a re-check if something looks wrong.</li></ol></section></div>`;
}

function work() {
  return head('ASSIGNMENTS', 'My assignments', 'Everything your teachers have published for your class.')
    + `<section class="card panel">${table(['Assignment', 'Subject', 'Due', 'How to hand in', 'Status', ''], mine().map((a) => {
      const [label, tone, href, cta] = statusFor(a);
      return [esc(a.title), esc(a.subject), fmt(a.due), a.mode === 'student-upload' ? 'Upload photos' : 'Paper in class', badge(label, tone), linkBtn(cta, href, label === 'To submit' ? 'primary' : '')];
    }))}</section>`;
}

function submit(route) {
  const a = mine().find((x) => x.id === route.id);
  if (!a) return empty('Assignment not found', 'It may not be published for your class.', linkBtn('My assignments', '#/student/work'));
  const s = me();
  const sub = subOf(a, s.id);
  const canUpload = a.mode === 'student-upload' && ['missing', 'submitted'].includes(sub.status) && !a.processing;
  if (ui.pages.aid !== a.id || ui.pages.sid !== s.id) ui.pages = { aid: a.id, sid: s.id, list: [] };
  const [label, tone] = statusFor(a);
  let panel;
  if (sub.released) panel = `<p>Your result is ready.</p>${linkBtn('View result', `#/student/result/${a.id}`, 'primary')}`;
  else if (a.mode === 'scan') panel = `<p>Write your answers on paper in class. Your teacher will scan the class set — you don't need to upload anything.</p>${sub.status !== 'missing' ? `<p class="muted">Status: ${esc(label)}.</p>` : ''}`;
  else if (!canUpload) panel = `<p>Your work is with your teacher (${esc(label.toLowerCase())}). You'll see results once they are approved and released.</p>`;
  else panel = `${sub.status === 'submitted' ? `<p class="inline-note">Submitted ${fmtTime(sub.submittedAt)} · ${plural(sub.pages.length, 'page')} (${sub.pages.map((p) => esc(p.name)).join(', ')}). You can replace it until your teacher starts evaluation.</p>` : ''}
      <form data-form="s-submit" data-aid="${a.id}" novalidate>
        <div class="dropzone"><p><b>Add photos of each page</b> (JPG, PNG, HEIC or PDF, up to 20 MB each). Files stay in your browser — only their names are kept in this demo.</p>
          <div class="actions"><label class="button primary file-btn">${icon('upload')} Choose photos<input id="page-input" type="file" multiple accept="image/*,application/pdf" data-change="s-pick"></label>${btn('Use sample photos', 's-sample', { id: 'sample-pages' })}</div></div>
        <h3 class="below">Pages to submit (${ui.pages.list.length})</h3>
        ${ui.pages.list.length ? `<ol class="pages">${ui.pages.list.map((p, i) => `<li><span>${icon('review')} Page ${i + 1}: ${esc(p.name)}</span>${btn('Remove', 's-remove-page', { data: { index: i } })}</li>`).join('')}</ol>` : '<p class="muted">No pages added yet.</p>'}
        <label class="check"><input type="checkbox" name="own" value="yes"> This is my own work and every page is included and readable.</label>
        <button class="button primary" type="submit" id="submit-work">${icon('check')} ${sub.status === 'submitted' ? 'Replace submission' : 'Submit work'}</button>
      </form>`;
  return `<p class="crumbs"><a href="#/student/work">My assignments</a> / ${esc(a.title)}</p>`
    + head(`${esc(a.subject.toUpperCase())} · ${esc(a.type.toUpperCase())}`, esc(a.title), `Due ${fmt(a.due)} · ${maxMarks(a)} marks · set by ${esc(staffMember(a.teacher).name)}`, badge(label, tone))
    + `<div class="two-col"><section class="card panel"><h2>${a.mode === 'student-upload' ? 'Submit your work' : 'How to hand in'}</h2>${panel}</section>${questionPaper(a, { keys: false })}</div>`;
}

function results() {
  const list = releasedResults(me().id).reverse();
  return head('RESULTS', 'My results', 'Only results your teacher has approved and released appear here.')
    + `<section class="card panel">${table(['Assessment', 'Subject', 'Date', 'Score', ''], list.map(({ a, sub }) => [`${esc(a.title)} ${sub.seenByStudent ? '' : badge('New', 'warn')}`, esc(a.subject), fmt(a.due), bar(pctOf(a, sub)), linkBtn('Open', `#/student/result/${a.id}`)]))}</section>`;
}

function result(route) {
  const s = me();
  const a = mine().find((x) => x.id === route.id);
  const sub = a && subOf(a, s.id);
  if (!sub?.released) return empty('Result not available', 'Results appear after your teacher approves and releases them.', linkBtn('My results', '#/student/results'));
  if (!sub.seenByStudent) { sub.seenByStudent = true; save(); }
  const tasks = state.practice.filter((p) => p.aid === a.id && p.sids.includes(s.id));
  return `<p class="crumbs"><a href="#/student/results">My results</a> / ${esc(a.title)}</p>` + resultCard(a, s, sub, ROLE)
    + (tasks.length ? `<section class="card panel below"><h2>Practice from this assessment</h2>${tasks.map((p) => `<p><b>${esc(p.concept)}:</b> ${esc(p.activity)} ${p.done.includes(s.id) ? badge('Done', 'good') : linkBtn('Open practice', '#/student/practice')}</p>`).join('')}</section>` : '');
}

function practice() {
  const s = me();
  const tasks = practiceFor(s.id);
  return head('PRACTICE', 'Practice', 'Short activities your teacher assigned from your results.')
    + (tasks.length ? `<div class="use-cases">${tasks.map((p) => {
      const done = p.done.includes(s.id);
      return `<article class="card panel"><p class="eyebrow">DUE ${fmt(p.due).toUpperCase()}</p><h2>${esc(p.concept)}</h2><p>${esc(p.activity)}</p><p class="muted">From ${esc(state.assessments.find((a) => a.id === p.aid)?.title)}</p>${btn(done ? `${icon('check')} Done — undo` : 'Mark as done', 's-practice', { data: { id: p.id }, tone: done ? '' : 'primary' })}</article>`;
    }).join('')}</div>` : empty('No practice assigned', 'Your teacher will assign practice when a concept needs more work.'));
}

const progress = () => head('PROGRESS', 'My progress', 'How your released results are trending.') + progressView(me());

export const pages = { home, work, submit, results, result, practice, progress };

export const actions = {
  's-sample': () => {
    ui.pages.list = [{ name: 'page-1.jpg' }, { name: 'page-2.jpg' }];
    commit('Two sample pages added.', 'submit-work');
  },
  's-remove-page': (d) => { ui.pages.list.splice(Number(d.index), 1); commit('Page removed.'); },
  's-practice': (d) => {
    const p = state.practice.find((x) => x.id === d.id);
    const id = me().id;
    p.done = p.done.includes(id) ? p.done.filter((x) => x !== id) : [...p.done, id];
    log(ROLE, p.done.includes(id) ? 'Practice completed' : 'Practice reopened', p.concept);
    commit(p.done.includes(id) ? 'Nice work — practice marked as done.' : 'Practice reopened.');
  },
};

export const forms = {
  's-submit': (fd, form) => {
    const a = mine().find((x) => x.id === form.dataset.aid);
    const sub = subOf(a, me().id);
    if (a.mode !== 'student-upload' || !['missing', 'submitted'].includes(sub.status) || a.processing) return;
    if (ui.pages.aid !== a.id || ui.pages.sid !== me().id) { ui.pages = { aid: a.id, sid: me().id, list: [] }; commit('The student changed, so the staged pages were cleared. Add the pages again.'); return; }
    if (!ui.pages.list.length) { notify('Add at least one page.'); return; }
    if (!fd.get('own')) { notify('Confirm this is your own, complete work.'); return; }
    Object.assign(ensureSub(a, me().id), { status: 'submitted', by: 'student', pages: ui.pages.list, submittedAt: now() });
    log(ROLE, sub.status === 'submitted' ? 'Submission replaced' : 'Work submitted', `${a.title} · ${ui.pages.list.length} pages`);
    if (!commit('Submitted! Your teacher will review the AI-drafted marks before you see results.')) return;
    ui.pages = { aid: '', list: [] };
    go('#/student/work');
  },
};

export const changes = {
  's-pick': (el) => {
    const files = [...el.files];
    const bad = files.filter((f) => !fileOk(f));
    ui.pages.list.push(...files.filter(fileOk).map((f) => ({ name: f.name })));
    commit(bad.length ? `${plural(bad.length, 'file')} skipped: use images or PDFs up to 20 MB.` : `${plural(files.length, 'page')} added.`, 'submit-work');
  },
};

export const actorOptions = () => state.students.map((s) => [s.id, `${s.name} · ${s.section}`]);
export const actorValue = () => state.session.studentId;
export const setActor = (id) => { state.session.studentId = id; ui.pages = { aid: '', list: [] }; };
