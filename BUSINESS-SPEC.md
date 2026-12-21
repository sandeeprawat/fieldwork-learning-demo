# Fieldwork — business specification (v2)

An independent, fictional-data product demo inspired by Paatam's public description. It is not affiliated with Paatam and uses none of its branding, code, students or assets. See [REVIEW.md](REVIEW.md) for the critique that shaped this version.

## 1. Source evidence

| Source | What it establishes |
|---|---|
| [Home](https://www.paatam.ai/) | Handwritten assessments become learning insight for Classes 6–12, starting in Andhra Pradesh. Teachers approve every result. Updates reach parents only after approval. |
| [Product](https://www.paatam.ai/product) | Grading desk: original sheet, extracted answer, suggested marks and rationale, strengths, gaps, next steps, and approval for each question and each assessment. |
| [How it works](https://www.paatam.ai/how-it-works) | Upload → interpret → evaluate → discover → teacher review → share; WhatsApp is a channel, not the product. |
| [Teachers](https://www.paatam.ai/for-teachers), [schools](https://www.paatam.ai/for-schools) | Teacher overrides; leader visibility by section and concept; early support; the school's own rubrics. |
| [Demo](https://www.paatam.ai/demo), [about](https://www.paatam.ai/about) | Six specialized agents (vision, OCR, verification, grading, QA). Teachers hold final authority. Student data is sensitive. |

## 2. Actors

| Actor | Goal | Entry point |
|---|---|---|
| Teacher | Spend less time marking and more time teaching, while keeping full control | `#/teacher` |
| Student | Understand mistakes and know what to practise | `#/student` |
| Parent / guardian | Know how the child is doing and how to help, in a familiar channel | `#/parent` |
| Principal / coordinator | See learning across classes; step in early | `#/leader` |
| School admin | Govern policy, roster, consent and integrations | `#/admin` |

## 3. Core journey and lifecycle

**Assessment:** `Draft → Collecting work → AI evaluating → Teacher review → Ready to release → Released`. This is shown as a six-step stepper; the last step is *Family updates*.

**Script (one learner, one assessment):** `Not submitted ⇄ Absent`; `Not submitted → Submitted → AI evaluating → In review ⇄ Set aside → Approved → Released`. A teacher can return a submitted script for resubmission.

**Family update:** `Not drafted → Draft ⇄ Approved → Sent → Acknowledged`. A follow-up can be drafted after any change.

**Re-check:** `Open → Accepted (revised mark) | Declined (reason)`.

## 4. Business rules (enforced in the demo)

1. Students and parents see only **teacher-approved and released** results. Drafts and approved-but-unreleased results are never shown.
2. A script can be approved only after **every question is confirmed**. An unconfirmed edit blocks approval, and moving away from it asks the teacher to discard it.
3. Marks are whole numbers between 0 and the question maximum. Questions without a fixture get **no AI suggestion** and must be marked manually.
4. Readings below the admin's **confidence threshold** are flagged. Changing the threshold re-flags unreviewed items immediately.
5. Each family update is **individually approved**. Editing clears approval. Delivery, and any teacher-initiated message or reply, is **blocked without guardian consent**. If a re-check changes the score, any unsent update loses its approval and is flagged as out of date; the teacher's wording is kept and can be regenerated. Conversation messages that a teacher writes personally count as teacher-approved by authorship; the separate approval step applies to drafted result updates. Guardians who prefer a language other than English see a translation warning.
6. Teachers see and act on **only their own assessments**.
7. Re-checks apply only to released results, with **one open request per question**. The admin can switch re-checks off. Accepted re-checks change the mark, append to feedback and are audited.
8. Consequential actions are written to the **audit log**.
9. Practice is assigned only to learners whose results are **released**, and only within the section in scope. Each assignment batch has its own due date, and students and parents see practice only for released results.
10. The demo makes **no network calls**. Files are never read or stored; only their names are recorded. Each tab keeps its own role and person, which are never written to shared storage. Every form is bound to the data revision it was drawn from: if another tab changed the data since, the action is refused and the view refreshes. (Two tabs saving in the same instant is not serialized; production needs server-side transactions.)

## 5. Feature catalog

Legend: **W** = works in the demo · **S** = simulated, with no external effect · **P** = placeholder UI that requires production services. The Start page shows the same map.

### Teacher
| Feature | Status |
|---|---|
| Home with next actions (to-evaluate, to-review, to-release, unsent updates, re-checks, messages) | W |
| Assessments list with stage filter; create, edit, duplicate and delete drafts | W |
| Authoring: title, subject, type, sections, due date, answer language, collection mode, instructions; questions with concept, marks, answer key, partial-credit criteria, practice activity; add and remove questions; publish validation | W |
| Attach question paper (file name only) | S |
| Submissions: per-student status, pages, submitter; single-scan upload; batch upload auto-matched by roll; mark absent; return for resubmission; remind missing | W / S (matching, reminders) |
| AI evaluation: six agent stages with progress; evaluation summary and average confidence | S |
| Review desk: queue filters (all, needs review, flagged, set aside, approved); source sheet; extracted-text correction; answer key and criteria; AI suggestion and rationale; marks; feedback; per-question confirm with auto-advance; set aside or resume; editable learning summary; approval locks the script and advances to the next one | W |
| Cross-assessment review queue | W |
| Results and release: per-question grid, partial release, CSV export | W |
| Family updates: bulk draft, edit, approve each update, send each update or all approved updates, sent history, follow-up updates | W (delivery S) |
| Insights: section outlook, concept mastery, practice groups, assign practice, learner profile and history | W |
| Re-check inbox: accept with revised mark or decline with reason | W |
| Parent messages: threads, reply, start a conversation | S |
| Classes: roster, guardian channel and language, consent, released average | W |

### Student
| Feature | Status |
|---|---|
| Home to-dos (submit, new results, practice) and a five-step "how submitting works" guide | W |
| Assignments list with hand-in mode and status | W |
| Submit: choose photos or PDFs (type and size checks), sample pages, remove pages, own-work declaration, replace submission until evaluation starts; paper-mode instructions | W (file storage P) |
| Results: released only, with "New" marker; result detail with summary and per-question feedback | W |
| Re-check request on any question | W |
| Practice tasks with mark done or undo; progress over time and by concept | W |

### Parent / guardian
| Feature | Status |
|---|---|
| Overview: updates to acknowledge, homework due, practice, latest result, consent warning | W |
| Inbox of teacher-approved updates; acknowledge; open full result; ask the teacher | W |
| Results, result detail, re-check request, progress | W |
| Message a teacher (choose the child's teacher) | S |
| Preferences: channel (WhatsApp, SMS, email, app only), language, consent give or withdraw | W (translation P) |

### Principal / coordinator
| Feature | Status |
|---|---|
| KPIs: published or released assessments, scripts evaluated, awaiting review, average due-to-release days, teacher–AI agreement and override count, updates sent, parent acknowledgement rate, students needing support | W |
| Assessment pipeline table; section × subject averages with evidence coverage | W |
| Concept mastery heatmap (full-credit rate by section) | W |
| Students needing support (50, 60 or 70% threshold) with weak concepts and open practice | W |
| Teacher workload and AI agreement for each teacher | W |
| CSV reports (results register, concept mastery, family communication) | W |
| Scheduled board report | P |

### School admin
| Feature | Status |
|---|---|
| School profile; AI review policy (flag threshold, re-checks); locked guarantees (confirm every question, teacher-only release) | W |
| Staff and roles (add teacher, coordinator, principal or admin with subjects and sections) | W |
| Students and guardians: add student (unique roll per section), record paper consent or withdrawal | W |
| Roster CSV import | P |
| Integrations: WhatsApp Business, SMS, email, scanner app, SIS, SSO | P |
| Retention period, name pseudonymization before AI | S |
| Export a student's data; deletion request | W / P |
| Audit log with actor filter and CSV export | W |

## 6. Seeded demo data (all fictional)

Two sections (7A, 7B), eight learners and two teachers. Ms. Asha Varma teaches Mathematics and Mr. Kiran Rao teaches Science. Assessments cover every stage:

| Assessment | Teacher | Stage | Demonstrates |
|---|---|---|---|
| Fractions Unit Test | Varma | Released + updates sent | Parent inbox and acknowledgements, practice group, open re-check (Tara), unanswered parent message (Ira's mother) |
| Light and Shadows Test | Rao | Released, no updates | Cross-subject leadership view; teacher ownership boundary |
| Rational Numbers Check-in | Varma | Teacher review | Low-confidence reading (Dev), absent learner (Zoya), two approved but unreleased scripts |
| Integers Homework | Varma | Collecting (student upload) | Ira can submit; four submissions are ready for AI evaluation |
| Algebraic Expressions Quiz | Varma | Draft | Authoring and publishing |

Edge cases: Zoya's guardian has no consent, so delivery is blocked. Dev's guardian prefers Telugu, so a translation warning appears. Guardians use different channels: SMS for Kabir and email for Avi.

## 7. Production backlog (not in the demo)

Real document AI (OCR, answer mapping, rubric grading) with calibration, confidence thresholds and per-subject validation; authenticated multi-tenant accounts and role-based authorization; secure file storage with retention and deletion; WhatsApp Business templates, opt-in, delivery receipts and retries; verified translations; SIS and roster sync; SSO; server-side audit trail; data-protection review with the school (consent, child data, vendor processing).

## 8. Pilot success measures (proposed, not demonstrated)

Measure each target against a paper-marking baseline:

- Reduce median active teacher time per script by at least 25%.
- Keep at least 90% of AI-drafted marks within one mark of adjudicated scores.
- Ensure 100% of shared results and messages are teacher-approved.
- Allow zero cross-student disclosures.
- Track parent acknowledgement rate and re-check rate.
- Measure whether a follow-up assessment closes the targeted concept gaps.
