import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/teacher', '/teacher/assessments', '/teacher/assessment/rn/overview', '/teacher/assessment/rn/submissions', '/teacher/assessment/int/evaluate', '/teacher/assessment/rn/review',
  '/teacher/assessment/rn/results', '/teacher/assessment/fr/updates', '/teacher/assessment/alg/setup', '/teacher/review', '/teacher/insights', '/teacher/updates', '/teacher/requests', '/teacher/messages', '/teacher/classes',
  '/student', '/student/work', '/student/submit/int', '/student/results', '/student/result/fr', '/student/practice', '/student/progress',
  '/parent', '/parent/updates', '/parent/results', '/parent/result/fr', '/parent/progress', '/parent/messages', '/parent/settings',
  '/leader', '/leader/sections', '/leader/concepts', '/leader/support', '/leader/teachers', '/leader/reports',
  '/admin', '/admin/staff', '/admin/students', '/admin/integrations', '/admin/privacy', '/admin/audit'];

function watch(page) {
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('request', (request) => {
    if (page.url().startsWith('http') && !request.url().startsWith('blob:') && new URL(request.url()).origin !== new URL(page.url()).origin) problems.push(`external request: ${request.url()}`);
  });
  page.on('dialog', (dialog) => dialog.accept());
  return problems;
}
const open = (page, route) => page.evaluate((hash) => { location.hash = hash; }, `#${route}`);
const view = (page) => page.locator('#view');

test('full loop: student submits → AI → teacher approves → release → family update → parent acks → re-check', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'The end-to-end journey' })).toBeVisible();

  // Student submits homework.
  await page.getByRole('link', { name: 'Submit as Ira' }).click();
  await expect(view(page).getByRole('heading', { name: 'Integers Homework', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Submit work' }).click();
  await expect(page.locator('#notice')).toContainText('Add at least one page');
  await page.locator('#page-input').setInputFiles([{ name: 'ira-p1.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('x') }, { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('x') }]);
  await expect(page.getByText('Page 1: ira-p1.jpg')).toBeVisible();
  await expect(page.locator('#notice')).toContainText('1 file skipped');
  await page.getByRole('button', { name: 'Use sample photos' }).click();
  await page.getByLabel('This is my own work').check();
  await page.getByRole('button', { name: 'Submit work' }).click();
  await expect(page.getByRole('row', { name: /Integers Homework/ })).toContainText('Submitted');

  // Teacher evaluates.
  await page.locator('#role-switch').selectOption('teacher');
  await open(page, '/teacher/assessment/int/evaluate');
  await page.getByRole('button', { name: /Run AI evaluation on 5 scripts/ }).click();
  await expect(page.getByRole('heading', { name: 'Evaluating 5 scripts…' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open review desk' })).toBeVisible({ timeout: 10000 });
  await page.getByRole('link', { name: 'Open review desk' }).click();
  await expect(page.getByRole('heading', { name: 'Ira Sen' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Approve assessment' })).toBeDisabled();
  for (let i = 0; i < 3; i += 1) await page.getByRole('button', { name: 'Confirm question' }).click();
  await expect(page.getByRole('button', { name: 'Approve assessment' })).toBeEnabled();
  await page.getByRole('button', { name: 'Q3', exact: true }).click();
  await page.getByLabel('Feedback to student').fill('Unconfirmed edit');
  await expect(page.getByRole('button', { name: 'Approve assessment' })).toBeDisabled();
  await page.getByRole('button', { name: 'Update confirmed question' }).click();
  await page.getByRole('button', { name: 'Approve assessment' }).click();
  await expect(page.locator('#notice')).toContainText('Approved. Next up');

  // Unreleased work stays hidden from the student.
  await page.locator('#role-switch').selectOption('student');
  await open(page, '/student/results');
  await expect(view(page)).not.toContainText('Integers Homework');

  // Release + family update.
  await page.locator('#role-switch').selectOption('teacher');
  await open(page, '/teacher/assessment/int/results');
  await page.getByRole('button', { name: 'Release 1 approved result' }).click();
  await expect(page.getByRole('row', { name: /Ira Sen/ })).toContainText('Released');
  await page.getByRole('link', { name: 'Family updates' }).last().click();
  await page.getByRole('button', { name: 'Generate draft' }).click();
  await expect(page.getByLabel('Message')).toHaveValue(/Ira scored 5\/6/);
  await page.getByRole('button', { name: 'Approve message' }).click();
  await page.getByRole('button', { name: /Send via WhatsApp/ }).click();
  await expect(page.getByText(/acknowledged|not acknowledged/).first()).toBeVisible();

  // Parent acknowledges.
  await page.locator('#role-switch').selectOption('parent');
  await open(page, '/parent/updates');
  const update = page.locator('.update').filter({ hasText: 'Integers Homework' });
  await update.getByRole('button', { name: 'Acknowledge' }).click();
  await expect(update).toContainText('Acknowledged');

  // Student requests a re-check; teacher accepts.
  await page.locator('#role-switch').selectOption('student');
  await open(page, '/student/result/int');
  await expect(view(page).locator('.score-pill')).toHaveText('5/6');
  const q3 = page.locator('.result-q').filter({ hasText: 'Q3.' });
  await q3.getByText('Request a re-check of Q3').click();
  await q3.getByLabel('What should the teacher look at again?').fill('I wrote 18 with a positive sign.');
  await q3.getByRole('button', { name: 'Send re-check request' }).click();
  await expect(page.getByText(/Re-check requested/)).toBeVisible();
  await page.locator('#role-switch').selectOption('teacher');
  await open(page, '/teacher/requests');
  const req = page.locator('.request').filter({ hasText: 'INTEGERS HOMEWORK' });
  await req.getByLabel('Revised mark').selectOption('2');
  await req.getByLabel(/Response to/).fill('Agreed — the sign is positive on your page.');
  await req.getByRole('button', { name: /Accept/ }).click();
  await page.locator('#role-switch').selectOption('student');
  await open(page, '/student/result/int');
  await expect(view(page).locator('.score-pill')).toHaveText('6/6');
  await expect(page.getByText(/Re-check accepted/)).toBeVisible();

  await open(page, '/admin/audit');
  await expect(view(page)).toContainText('Re-check accepted');
  expect(problems).toEqual([]);
});

test('teacher creates, validates, publishes, batch-scans and manually marks a custom assessment', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/#/teacher/assessments');
  await page.getByRole('button', { name: 'New assessment' }).click();
  await expect(page.getByRole('heading', { name: 'Assessment details' })).toBeVisible();
  await page.getByLabel('Title').fill('Decimals Quiz');
  await page.getByLabel('Due date').fill('2027-01-15');
  await page.getByLabel('Question', { exact: true }).fill('Write 0.5 as a fraction.');
  await page.getByLabel('Concept / skill').fill('Decimals to fractions');
  await page.getByLabel('Marking criteria (partial credit)').fill('2 points for 1/2.');
  await page.getByRole('button', { name: 'Add question' }).click();
  await expect(page.getByRole('group', { name: 'Question 2' })).toBeVisible();
  await expect(page.getByLabel('Title')).toHaveValue('Decimals Quiz');
  await page.getByRole('button', { name: 'Publish to students' }).click();
  await expect(page.locator('#notice')).toContainText('cannot publish yet');
  await page.getByRole('button', { name: 'Remove question' }).nth(1).click();
  await page.getByRole('button', { name: 'Publish to students' }).click();
  await expect(page.getByRole('heading', { name: 'Collect work' })).toBeVisible();
  await page.locator('input[data-change="t-upload-batch"]').setInputFiles([{ name: 'scan-01.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }, { name: 'scan-02.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }]);
  await expect(page.locator('#notice')).toContainText('Matched 2 scans');
  await page.getByRole('row', { name: /Kabir Nair/ }).getByRole('button', { name: 'Mark absent' }).click();
  await expect(page.getByRole('row', { name: /Kabir Nair/ })).toContainText('Absent');
  await page.getByRole('link', { name: 'AI evaluation', exact: true }).click();
  await page.getByRole('button', { name: /Run AI evaluation on 2 scripts/ }).click();
  await page.getByRole('link', { name: 'Open review desk' }).click({ timeout: 10000 });
  await expect(page.getByText('Manual marking required')).toBeVisible();
  await expect(page.getByLabel('Teacher marks')).toHaveValue('');
  await expect(page.getByLabel('Teacher marks')).toHaveAttribute('max', '2');
  await page.getByLabel('Teacher marks').fill('3');
  await page.getByLabel('Feedback to student').fill('Correct.');
  await page.getByRole('button', { name: 'Confirm question' }).click();
  expect(await page.getByLabel('Teacher marks').evaluate((input) => input.validity.rangeOverflow)).toBe(true);
  await expect(page.getByRole('button', { name: 'Approve assessment' })).toBeDisabled();
  await page.getByLabel('Teacher marks').fill('2');
  await page.getByRole('button', { name: 'Confirm question' }).click();
  await expect(page.getByRole('button', { name: 'Approve assessment' })).toBeEnabled();
  expect(problems).toEqual([]);
});

test('policy, consent and leadership controls behave as specified', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/#/teacher/assessment/rn/review');
  await page.getByLabel('Filter scripts').selectOption('flagged');
  await expect(page.locator('.student-row')).toHaveCount(1);
  await open(page, '/admin');
  await page.getByLabel('Flag readings below this confidence').selectOption('0.95');
  await page.getByRole('button', { name: 'Save policy' }).click();
  await open(page, '/teacher/assessment/rn/review');
  await page.getByLabel('Filter scripts').selectOption('flagged');
  expect(await page.locator('.student-row').count()).toBeGreaterThan(1);

  await open(page, '/teacher/assessment/sci/updates');
  await expect(view(page)).toContainText('Assessment not found');
  await open(page, '/teacher/assessment/fr/updates');
  await expect(page.getByRole('row', { name: /Zoya Khan/ })).toContainText('No consent');
  await page.getByRole('row', { name: /Zoya Khan/ }).getByRole('button', { name: 'Open' }).click();
  await page.getByRole('button', { name: 'Generate draft' }).click();
  await page.getByRole('button', { name: 'Approve message' }).click();
  await expect(page.getByRole('button', { name: /Send via/ })).toBeDisabled();

  await open(page, '/leader/reports');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).first().click();
  expect((await download).suggestedFilename()).toBe('results-register.csv');
  await open(page, '/leader/concepts');
  await expect(page.getByRole('row', { name: /Adding unlike denominators/ })).toBeVisible();
  expect(problems).toEqual([]);
});

test('every screen renders without errors, and key screens fit a 360px phone', async ({ page }) => {
  const problems = watch(page);
  await page.goto('/');
  for (const route of ROUTES) {
    await open(page, route);
    await expect(view(page).locator('h1, h2').first()).toBeVisible();
  }
  await page.setViewportSize({ width: 360, height: 780 });
  for (const route of ['/', '/teacher', '/teacher/assessment/rn/review', '/student/submit/int', '/parent', '/leader']) {
    await open(page, route);
    await expect(view(page).locator('h1, h2').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), route).toBeLessThanOrEqual(360);
  }
  expect(problems).toEqual([]);
});

test('reviewer regressions: unconfirmed edits, consent on messages, scoped practice, ownership', async ({ page }) => {
  const problems = watch(page);
  page.removeAllListeners('dialog');
  let answer = false;
  page.on('dialog', (dialog) => (answer ? dialog.accept() : dialog.dismiss()));
  await page.goto('/#/teacher/assessment/rn/review?sid=a1');
  for (let i = 0; i < 3; i += 1) await page.getByRole('button', { name: 'Confirm question' }).click();
  await page.getByLabel('Teacher marks').fill('0');
  await page.getByRole('button', { name: 'Q1', exact: true }).click();
  await expect(page.getByLabel('Teacher marks')).toHaveValue('0');
  await expect(page.getByRole('button', { name: 'Approve assessment' })).toBeDisabled();
  answer = true;
  await page.getByRole('button', { name: 'Q1', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Q1', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Approve assessment' })).toBeEnabled();

  await open(page, '/teacher/messages');
  await expect(page.getByRole('option', { name: /Zoya Khan.*no consent/ })).toBeDisabled();

  await open(page, '/teacher/insights');
  await page.getByLabel('Assessment').selectOption('rn');
  await expect(page.getByText(/not yet released — release results before assigning practice/).first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Assign practice/ })).toHaveCount(0);
  await page.getByLabel('Assessment').selectOption('fr');
  await page.getByLabel('Section').selectOption('7A');
  await page.locator('.concept').filter({ hasText: 'Simplifying fractions' }).getByRole('button', { name: /Assign practice to/ }).click();
  await expect(page.locator('#notice')).toContainText('Practice assigned to 1 learner.');
  await page.getByLabel('Learner').selectOption('a1');
  await expect(view(page)).toContainText('Across your released assessments');
  await expect(view(page).locator('table').last()).not.toContainText('Light and Shadows');
  expect(problems).toEqual([]);
});

test('two tabs: roles stay tab-local and a stale tab cannot send after consent is withdrawn', async ({ context }) => {
  const teacherTab = await context.newPage();
  const parentTab = await context.newPage();
  const problems = [...watch(teacherTab), ...watch(parentTab)];
  await teacherTab.goto('/#/teacher/assessment/fr/updates');
  await expect(teacherTab.getByRole('row', { name: /Ira Sen/ }).getByRole('button', { name: 'Selected' })).toBeDisabled();
  await teacherTab.getByRole('button', { name: 'Draft follow-up update' }).click();
  await teacherTab.getByRole('button', { name: 'Approve message' }).click();
  await expect(teacherTab.getByRole('button', { name: /Send via WhatsApp/ })).toBeEnabled();

  await parentTab.goto('/#/parent/settings');
  await parentTab.locator('#actor-switch').selectOption('a1');
  await parentTab.getByLabel(/I consent/).uncheck();
  await parentTab.getByRole('button', { name: 'Save preferences' }).click();
  await expect(parentTab.locator('#notice')).toContainText('will not be delivered');

  const send = teacherTab.getByRole('button', { name: /Send via WhatsApp/ });
  if (await send.isEnabled()) await send.click();
  await parentTab.goto('/#/parent/updates');
  await expect(parentTab.locator('.update')).toHaveCount(1);
  await parentTab.goto('/#/parent/settings');
  await expect(parentTab.getByLabel(/I consent/)).not.toBeChecked();
  await expect(teacherTab.locator('#role-switch')).toHaveValue('teacher');

  // A write from a stale snapshot is refused, not merged.
  await teacherTab.goto('/#/teacher/assessment/int/submissions');
  await teacherTab.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('fieldwork-v2'));
    data.rev += 1;
    localStorage.setItem('fieldwork-v2', JSON.stringify(data));
  });
  await teacherTab.getByRole('row', { name: /Ira Sen/ }).getByRole('button', { name: 'Mark absent' }).click();
  await expect(teacherTab.locator('#notice')).toContainText('Another tab changed this data first');
  await expect(teacherTab.getByRole('row', { name: /Ira Sen/ })).toContainText('Not submitted');
  expect(problems).toEqual([]);
});

test('stale forms are refused, actors are validated after reset, and a refused submit keeps pages', async ({ context }) => {
  const parentTab = await context.newPage();
  const adminTab = await context.newPage();
  const problems = [...watch(parentTab), ...watch(adminTab)];
  await parentTab.goto('/#/parent/settings');
  await expect(parentTab.getByLabel(/I consent/)).toBeChecked();
  await parentTab.getByLabel('Language for updates').selectOption('Hindi');
  await adminTab.goto('/#/admin/students');
  await adminTab.getByRole('row', { name: /Ira Sen/ }).getByRole('button', { name: 'Record withdrawal' }).click();
  await expect(adminTab.getByRole('row', { name: /Ira Sen/ })).toContainText('Not recorded');
  await parentTab.getByRole('button', { name: 'Save preferences' }).click();
  await expect(parentTab.locator('#notice')).toContainText('Another tab changed this data first');
  await expect(parentTab.getByLabel(/I consent/)).not.toBeChecked();

  await adminTab.goto('/#/admin/students');
  await adminTab.getByLabel('Student name').fill('Lena Joy');
  await adminTab.getByLabel('Roll number').fill('05');
  await adminTab.getByLabel('Guardian name').fill('Joy Mathew');
  await adminTab.getByRole('button', { name: 'Add student' }).click();
  await adminTab.goto('/#/student');
  await adminTab.locator('#actor-switch').selectOption({ label: 'Lena Joy · 7A' });
  await adminTab.goto('/#/');
  await adminTab.getByRole('button', { name: 'Reset demo data' }).click();
  await adminTab.goto('/#/student');
  await expect(adminTab.getByRole('heading', { name: 'Hi, Ira' })).toBeVisible();

  await adminTab.goto('/#/student/submit/int');
  await adminTab.getByRole('button', { name: 'Use sample photos' }).click();
  await adminTab.getByLabel('This is my own work').check();
  await adminTab.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('fieldwork-v2'));
    data.rev += 1;
    localStorage.setItem('fieldwork-v2', JSON.stringify(data));
  });
  await adminTab.getByRole('button', { name: 'Submit work' }).click();
  await expect(adminTab.locator('#notice')).toContainText('Another tab changed this data first');
  await expect(adminTab.getByText('Page 1: page-1.jpg')).toBeVisible();
  expect(problems).toEqual([]);
});
