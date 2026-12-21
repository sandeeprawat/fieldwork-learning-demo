# Fieldwork v1 review — critic & business analyst

Review of the first demo (single review desk, 14 use cases) against Paatam's public positioning ([home](https://www.paatam.ai/), [product](https://www.paatam.ai/product), [how it works](https://www.paatam.ai/how-it-works), [teachers](https://www.paatam.ai/for-teachers), [schools](https://www.paatam.ai/for-schools)). The v2 response is described in [BUSINESS-SPEC.md](BUSINESS-SPEC.md).

## Critic: usability and product coherence

| # | Finding | Severity | v2 resolution |
|---|---|---|---|
| C1 | The app opened on a grading screen with no orientation: no "who am I", no "what happens next". Users could not answer "how does someone submit work?" or "how does someone review it?" | Critical | Start page with role cards, an 11-step journey that deep-links to each screen, and a feature map. A role and person switcher is shown on every screen. |
| C2 | No lifecycle visibility. Assessment state was implicit. | High | Six-step lifecycle stepper on every assessment, a "Next step" callout and stage badges in every list. |
| C3 | Use cases were listed as functions, not journeys, so the guide read like a checklist. | Medium | Navigation is organized by role, home pages show to-dos with counts, and nav badges show pending work. |
| C4 | Only one assessment existed, so progress, trends and comparisons were meaningless. | High | Five assessments across two subjects and every lifecycle stage: draft, collecting, review, released (×2). |
| C5 | Blank-workspace and reset controls were mixed into the use-case guide. | Low | Reset moved to Start page. A draft assessment shows the rubric workflow instead of an empty workspace. |

## Business analyst: scope gaps vs. the value proposition

Paatam's promise is three-sided (teacher, student, parent) with leadership visibility. v1 covered roughly one-third of it.

| # | Gap | Who is affected | v2 resolution |
|---|---|---|---|
| B1 | No assessment authoring: questions, answer key, partial-credit criteria, sections, due date or collection mode | Teacher | Full authoring with draft, publish, duplicate and delete. Publish validation lists what is missing. |
| B2 | No submission path: neither student photo upload nor teacher batch scan | Student, teacher | Students upload pages, with file-type checks, page removal and replacement before evaluation. Teachers can upload one scan or a whole batch, mark absences, return work and send reminders. |
| B3 | The AI step ("six specialised agents") was invisible | Teacher, leader | AI evaluation tab with six agent stages, progress, confidence summary and an admin-set flag threshold |
| B4 | Approval and sharing were conflated, with no deliberate release | Teacher, family | Separate **Release** step. Students and parents see nothing until it happens. |
| B5 | No student experience: feedback, practice or recourse | Student | Assignments, results with per-question feedback, practice tasks, progress and re-check requests |
| B6 | No parent experience: inbox, acknowledgement, questions or consent | Parent | Inbox of approved updates, acknowledgement, teacher messaging, channel and language preferences, and consent |
| B7 | No closing of the loop after feedback | Teacher | Practice groups assigned from insights; re-check inbox with accept (revised mark) / decline (reason); follow-up family update after a mark changes |
| B8 | No leadership view: turnaround, AI agreement, at-risk learners or workload | Principal / coordinator | Overview KPIs, section × subject coverage, concept heatmap, support list, teacher workload and CSV reports |
| B9 | No governance: roster, consent, policy, integrations, audit | Admin | Policy, staff, students and guardians (with paper consent), integrations, retention and pseudonymization settings, data export and audit log |
| B10 | Single-teacher model, so ownership could not be demonstrated | All | Two teachers; each sees only their own assessments |
| B11 | Edge cases were not modelled: absent learners, missing consent, non-English guardian preference, low-confidence reading | Teacher | All four are seeded and enforced. Missing consent blocks delivery; language preference shows a translation warning. |

## Residual risks (deliberately out of scope for a demo)

Real OCR and grading accuracy, authentication and authorization, real file storage, WhatsApp template approval, translation quality, multi-device sync, and data-protection compliance. These are listed as **Placeholder** or **Simulated** in the in-app feature map and in the spec's production backlog.
