import { esc, icon, badge, btn } from './ui.js';

export const ROLES = {
  teacher: ['Teacher', 'Create assessments, collect work, run AI evaluation, review and approve, release, message families.', 'book'],
  student: ['Student', 'Submit photos of homework, see approved feedback, practise, request re-checks.', 'upload'],
  parent: ['Parent / guardian', 'Read teacher-approved updates, acknowledge, message teachers, manage consent.', 'family'],
  leader: ['Principal / coordinator', 'See learning, turnaround and AI agreement across sections and subjects.', 'insights'],
  admin: ['School admin', 'Configure policy, staff, roster, consent, integrations and the audit log.', 'settings'],
};

const JOURNEY = [
  ['teacher', 'Teacher creates and publishes an assessment', 'Questions, answer key, marking criteria, sections, due date and how work is collected.', '#/teacher/assessments', 'Open Assessments → New assessment'],
  ['student', 'Student submits their work', 'Ira opens “Integers Homework”, adds photos of each page and submits. (For paper tests the teacher scans the class batch instead.)', '#/student/submit/int', 'Submit as Ira'],
  ['teacher', 'Teacher runs AI evaluation', 'Six simulated agents read handwriting, map answers, draft marks and flag uncertain readings.', '#/teacher/assessment/int/evaluate', 'Run AI evaluation'],
  ['teacher', 'Teacher reviews every script', 'Compare the sheet, fix readings, adjust marks, confirm each question, then approve the summary.', '#/teacher/assessment/rn/review', 'Open review desk'],
  ['teacher', 'Teacher releases approved results', 'Release makes results visible to students and parents. Unapproved work stays hidden.', '#/teacher/assessment/rn/results', 'Release results'],
  ['teacher', 'Teacher approves and sends family updates', 'Draft → edit → approve → send (simulated WhatsApp / SMS / email).', '#/teacher/assessment/sci/updates', 'Family updates'],
  ['parent', 'Parent reads, acknowledges and replies', 'Updates arrive only after teacher approval. Parents can ask a question or request a re-check.', '#/parent/updates', 'Open as Ira’s mother'],
  ['student', 'Student learns from feedback', 'Per-question feedback, practice tasks and a re-check request if something looks wrong.', '#/student/results', 'Open results as Ira'],
  ['teacher', 'Teacher resolves re-checks and messages', 'Accept with a revised mark or decline with a reason; reply to parents.', '#/teacher/requests', 'Open requests'],
  ['leader', 'Leaders monitor learning and adoption', 'Concept heatmap, students needing support, workload, AI agreement, exports.', '#/leader', 'Open overview'],
  ['admin', 'Admin governs the system', 'AI flag threshold, re-check policy, roster, consent, integrations, audit log.', '#/admin', 'Open admin'],
];

// Status: W = works in the demo, S = simulated (no external effect), P = placeholder (UI only).
export const FEATURES = {
  Teacher: [
    ['Create, edit, duplicate and delete draft assessments', 'W'], ['Questions with concept, marks, answer key, partial-credit criteria and practice', 'W'], ['Publish to one or more sections with due date and collection mode', 'W'],
    ['Attach question paper', 'S'], ['Track submissions; upload one scan or a whole batch; mark absent; return for resubmission', 'W'], ['Batch scans auto-matched to students', 'S'], ['Reminders to missing students', 'S'],
    ['AI evaluation pipeline (6 agents) with progress', 'S'], ['Reading-confidence flags', 'W'], ['Review desk: source sheet, OCR correction, marks, feedback, per-question confirmation', 'W'], ['Set aside / resume scripts', 'W'],
    ['Approve with editable learning summary; locks result', 'W'], ['Cross-assessment review queue', 'W'], ['Release approved results', 'W'], ['Export results CSV', 'W'], ['Class insights, concept practice groups, learner profiles', 'W'],
    ['Assign practice to a group', 'W'], ['Family updates: draft, edit, approve each, send, follow-up', 'W'], ['Delivery via WhatsApp / SMS / email', 'S'], ['Re-check requests: accept with revised mark or decline', 'W'], ['Two-way parent messages', 'S'], ['Class roster with consent and preferences', 'W'],
  ],
  Student: [['Assignments list with status', 'W'], ['Submit photos / PDF pages, sample pages, replace before evaluation', 'W'], ['File content upload and storage', 'P'], ['Released results with per-question feedback', 'W'], ['Request a re-check', 'W'], ['Practice tasks; mark done', 'W'], ['Progress over time and by concept', 'W']],
  Parent: [['Overview of child’s work, practice and latest result', 'W'], ['Inbox of teacher-approved updates; acknowledge', 'W'], ['Results and progress', 'W'], ['Message a teacher', 'S'], ['Re-check request', 'W'], ['Channel, language and consent preferences', 'W'], ['Translated updates', 'P']],
  'Principal / coordinator': [['School KPIs: pipeline, turnaround, AI agreement, acknowledgement', 'W'], ['Section × subject averages with coverage', 'W'], ['Concept mastery heatmap', 'W'], ['Students needing support (threshold)', 'W'], ['Teacher workload', 'W'], ['CSV reports', 'W'], ['Scheduled PDF reports', 'P']],
  'School admin': [['School profile', 'W'], ['AI flag threshold and re-check policy', 'W'], ['Staff and roles', 'W'], ['Students, guardians, paper consent', 'W'], ['Roster CSV import', 'P'], ['Integrations (WhatsApp, SMS, email, scanner, SIS, SSO)', 'P'], ['Retention and pseudonymisation settings', 'S'], ['Export a student’s data', 'W'], ['Deletion requests', 'P'], ['Audit log with filter and export', 'W']],
};
const STATUS = { W: ['Works', 'good'], S: ['Simulated', 'warn'], P: ['Placeholder', ''] };

export function startPage() {
  const counts = Object.values(FEATURES).flat().reduce((n, [, s]) => ({ ...n, [s]: (n[s] ?? 0) + 1 }), {});
  return `<div class="hero"><p class="eyebrow">START HERE</p><h1>Paper assessments → teacher-approved learning insight</h1>
    <p>Fieldwork is a fictional-data demo. Pick a role from the switcher at the top at any time, or follow the journey below — each step opens the exact screen for that step.</p></div>
    <h2 class="section-title">Choose a role</h2>
    <div class="role-cards">${Object.entries(ROLES).map(([key, [label, about, ic]]) => `<a class="card role-card" href="#/${key}">${icon(ic)}<h3>${label}</h3><p>${about}</p><span>Enter as ${label.toLowerCase()} ${icon('arrow')}</span></a>`).join('')}</div>
    <h2 class="section-title">The end-to-end journey</h2>
    <ol class="journey">${JOURNEY.map(([role, title, about, href, cta], i) => `<li><span class="num">${i + 1}</span><div><p class="eyebrow">${esc(ROLES[role][0].toUpperCase())}</p><h3>${title}</h3><p>${about}</p></div><a class="button" href="${href}">${cta} ${icon('arrow')}</a></li>`).join('')}</ol>
    <h2 class="section-title">Feature map</h2><p class="muted">${counts.W} working · ${counts.S} simulated (no real OCR, AI or messages) · ${counts.P} placeholders that need production services.</p>
    <div class="use-cases">${Object.entries(FEATURES).map(([role, list]) => `<section class="card panel"><h3>${role}</h3><ul class="features">${list.map(([f, s]) => `<li><span>${esc(f)}</span>${badge(...STATUS[s])}</li>`).join('')}</ul></section>`).join('')}</div>
    <section class="card panel below"><h2>Reset</h2><p>Your changes are saved in this browser only. Reset to restore the sample school.</p>${btn('Reset demo data', 'reset-demo', { id: 'reset-demo' })}</section>`;
}
