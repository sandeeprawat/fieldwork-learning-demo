import { seedState } from './seed.js';
import { draftItems } from './model.js';

export { describe, familyText, maxMarks, totalOf, draftItems, AGENTS } from './model.js';

export const KEY = 'fieldwork-v2';
const SESSION_KEY = 'fieldwork-session';
export const PROCESS_MS = 4800;
export let state;
export let storageOk = true;
let loadedRev = 0;

const DEFAULT_SESSION = { teacherId: 't1', studentId: 'a1', childId: 'a1' };

// Who you are viewing as is tab-local and never written to shared storage.
function tabSession() {
  let saved = {};
  try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || '{}'); } catch { /* fall back to defaults */ }
  const session = { ...DEFAULT_SESSION, ...saved };
  if (!state.staff.some((t) => t.id === session.teacherId && t.role === 'Teacher')) session.teacherId = state.staff.find((t) => t.role === 'Teacher')?.id;
  if (!state.students.some((s) => s.id === session.studentId)) session.studentId = state.students[0]?.id;
  if (!state.students.some((s) => s.id === session.childId)) session.childId = state.students[0]?.id;
  return session;
}
export const currentRev = () => loadedRev;
export function saveSession() {
  try { sessionStorage.setItem(SESSION_KEY, JSON.stringify(state.session)); } catch { /* tab-local only */ }
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    state = raw ? JSON.parse(raw) : seedState();
    if (state?.version !== 2) state = seedState();
  } catch (error) {
    console.warn('Fieldwork could not load browser storage.', error);
    storageOk = false;
    state = seedState();
  }
  loadedRev = state.rev ?? 0;
  state.session = tabSession();
}

// Optimistic concurrency: refuse to overwrite a newer revision written by another tab.
export function save() {
  try {
    const raw = localStorage.getItem(KEY);
    const storedRev = raw ? JSON.parse(raw).rev ?? 0 : 0;
    if (raw && storedRev !== loadedRev) {
      load();
      return false;
    }
    state.rev = loadedRev + 1;
    const { session, ...shared } = state;
    localStorage.setItem(KEY, JSON.stringify(shared));
    loadedRev = state.rev;
    storageOk = true;
  } catch (error) {
    console.warn('Fieldwork could not save browser storage.', error);
    storageOk = false;
  }
  saveSession();
  return true;
}

export function resetData() {
  const session = state.session;
  let storedRev = 0;
  try { storedRev = JSON.parse(localStorage.getItem(KEY) || '{}').rev ?? 0; } catch { /* corrupted data is replaced */ }
  state = seedState();
  loadedRev = storedRev;
  state.session = session;
  state.session = tabSession();
  save();
}

export const now = () => new Date().toISOString();
export const newId = (prefix) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export const student = (id) => state.students.find((s) => s.id === id);
export const staffMember = (id) => state.staff.find((t) => t.id === id);
export const assessment = (id) => state.assessments.find((a) => a.id === id);
export const teachers = () => state.staff.filter((t) => t.role === 'Teacher');
export const rosterOf = (a) => state.students.filter((s) => a.sections.includes(s.section));
export const subOf = (a, sid) => state.subs[a.id]?.[sid] ?? { status: 'missing' };
export function ensureSub(a, sid) {
  state.subs[a.id] ??= {};
  state.subs[a.id][sid] ??= { status: 'missing' };
  return state.subs[a.id][sid];
}
export const isFlagged = (item) => item.confidence !== null && item.confidence < state.settings.flagThreshold && !item.reviewed;
export const subFlagged = (sub) => ['review', 'parked'].includes(sub.status) && (sub.items ?? []).some(isFlagged);
export const released = (a, sid) => a.status === 'published' && subOf(a, sid).released;

export const STAGES = {
  draft: { label: 'Draft', step: 0, tone: '' },
  collecting: { label: 'Collecting work', step: 1, tone: 'warn' },
  processing: { label: 'AI evaluating', step: 2, tone: 'warn' },
  review: { label: 'Teacher review', step: 3, tone: 'warn' },
  release: { label: 'Ready to release', step: 4, tone: 'warn' },
  released: { label: 'Released', step: 5, tone: 'good' },
};

export function stage(a) {
  if (a.status === 'draft') return 'draft';
  if (a.processing) return 'processing';
  const subs = rosterOf(a).map((s) => subOf(a, s.id)).filter((x) => x.status !== 'absent');
  if (subs.some((x) => ['review', 'parked'].includes(x.status))) return 'review';
  if (subs.some((x) => x.status === 'approved' && !x.released)) return 'release';
  if (subs.some((x) => ['missing', 'submitted'].includes(x.status)) || !subs.some((x) => x.released)) return 'collecting';
  return 'released';
}

export function actorName(role) {
  if (role === 'teacher') return staffMember(state.session.teacherId)?.name ?? 'Teacher';
  if (role === 'student') return student(state.session.studentId)?.name ?? 'Student';
  if (role === 'parent') return student(state.session.childId)?.guardian.name ?? 'Guardian';
  if (role === 'leader') return state.staff.find((t) => t.role === 'Principal')?.name ?? 'Principal';
  return state.staff.find((t) => t.role === 'School admin')?.name ?? 'School admin';
}

export function log(role, action, detail) {
  state.audit.unshift({ at: now(), actor: actorName(role), action, detail });
  state.audit.length = Math.min(state.audit.length, 400);
}

export function startProcessing(a) {
  const sids = rosterOf(a).filter((s) => subOf(a, s.id).status === 'submitted').map((s) => s.id);
  for (const sid of sids) ensureSub(a, sid).status = 'processing';
  a.processing = { startedAt: Date.now(), sids };
  return sids.length;
}

export function finishDueProcessing() {
  const finished = [];
  for (const a of state.assessments) {
    if (!a.processing || Date.now() - a.processing.startedAt < PROCESS_MS) continue;
    for (const sid of a.processing.sids) {
      const sub = ensureSub(a, sid);
      if (sub.status !== 'processing') continue;
      Object.assign(sub, { status: 'review', items: draftItems(a, sid), evaluatedAt: now(), summary: '', released: false, message: null, sent: sub.sent ?? [] });
    }
    a.processing = null;
    finished.push(a);
  }
  return finished;
}

export function pctOf(a, sub) {
  return Math.round((sub.items.reduce((sum, item) => sum + (item.score ?? 0), 0) / a.questions.reduce((sum, q) => sum + q.marks, 0)) * 100);
}

// Released results for a learner, oldest first.
export function releasedResults(sid) {
  return state.assessments
    .filter((a) => a.status === 'published' && subOf(a, sid).released)
    .sort((x, y) => x.due.localeCompare(y.due))
    .map((a) => ({ a, sub: subOf(a, sid) }));
}
