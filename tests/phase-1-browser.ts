import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { chromium, type Page, type Request } from 'playwright';
import { createDatabase } from '../src/db/connection.ts';

const first = process.env.PHASE1_URL ?? 'http://127.0.0.1:3351';
const second = process.env.PHASE1_SECOND_URL ?? 'http://127.0.0.1:3352';
const index = '249902B';
const unknown = '249999Z';
const password = ` ${'🧪'.repeat(6)} `;
const connection = process.env.OPERATOR_DATABASE_URL;
const secret = process.env.AUTH_SECRET;
if (!connection || !secret || new URL(connection).hostname !== '127.0.0.1') throw new Error('Use the local synthetic database.');
const pool = createDatabase(connection);
const key = createHmac('sha256', secret).update('registration:local-or-unspecified').digest('hex');
const output = 'output/phase-1';
const browser = await chromium.launch({ channel: process.env.PHASE0_BROWSER ?? 'chrome' });

async function submit(page: Page, candidate: string, pass: string): Promise<Request> {
  await page.getByLabel('Index number', { exact: true }).fill(candidate);
  await page.getByLabel('Password', { exact: true }).fill(pass);
  const request = page.waitForRequest((r) => r.method() === 'POST' && Boolean(r.headers()['next-action']));
  await page.getByRole('button', { name: 'Create account' }).click();
  return request;
}

try {
  const roster = await pool.query(`
    SELECT 1 FROM roster_entries r JOIN cohort c ON c.id = 1
    WHERE r.index_number = $1 AND c.status = 'Open'
      AND NOT EXISTS (SELECT 1 FROM accounts WHERE student_index = $1)
  `, [index]);
  assert.equal(roster.rowCount, 1, 'Use a fresh synthetic cohort with the second roster entry unclaimed.');
  await pool.query('DELETE FROM credential_rate_limits WHERE bucket_key = $1', [key]);
  await mkdir(output, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const guest = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${first}/register`);
  await page.getByRole('heading', { name: 'Create your account' }).waitFor();
  await page.getByText('Signed-in classmates can see', { exact: false }).waitFor();
  await page.screenshot({ path: `${output}/register-390.png` });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: `${output}/register-1440.png` });
  await page.getByLabel('Name', { exact: true }).fill('Synthetic Phase One Student');
  await submit(page, index, password);
  await page.getByText('Choose a result option for Mathematics.', { exact: true }).waitFor();
  const selects = await page.locator('select').all();
  assert.equal(selects.length, 21);
  for (const select of selects) await select.selectOption('B+');
  await page.locator('#grade-EL1030').selectOption('awaiting');
  await page.locator('#grade-CE1023').selectOption({ label: 'Medical absence' });
  for (const length of [7, 129]) {
    await submit(page, index, '🧪'.repeat(length));
    await page.getByText('Enter a password with 8 to 128 characters.', { exact: true }).waitFor();
    assert.equal(await page.locator('#grade-EL1030').inputValue(), 'awaiting');
  }
  const initial = await submit(page, unknown, ` ${'🧪'.repeat(126)} `);
  await page.getByRole('alert').filter({ hasText: 'This index number is unavailable' }).waitFor();
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM accounts WHERE student_index = $1', [index])).rows[0].count, 0);

  const captured = initial.postDataBuffer()?.toString('utf8');
  assert.ok(captured?.includes(unknown));
  const template = captured!;
  const requestHeaders = initial.headers();
  async function replay(base: string, data: string) {
    const response = await guest.request.post(`${base}/register`, {
      headers: { origin: base, 'next-action': requestHeaders['next-action'], 'content-type': requestHeaders['content-type'] },
      data: Buffer.from(data),
    });
    const body = await response.text();
    const redirect = response.headers()['x-action-redirect'];
    await response.dispose();
    return { body, redirect };
  }

  await pool.query('DELETE FROM credential_rate_limits WHERE bucket_key = $1', [key]);
  for (let start = 0; start < 200; start += 20) {
    const burst = await Promise.all(Array.from({ length: 20 }, (_, i) => replay(i % 2 ? first : second, template)));
    assert.ok(burst.every(({ body }) => body.includes('REGISTRATION_UNAVAILABLE')));
  }
  assert.equal((await pool.query('SELECT attempt_count FROM credential_rate_limits WHERE bucket_key = $1', [key])).rows[0].attempt_count, 200);
  await pool.query('UPDATE credential_rate_limits SET attempt_count = 240 WHERE bucket_key = $1', [key]);
  assert.match((await replay(second, template)).body, /RATE_LIMITED/);
  await pool.query('UPDATE credential_rate_limits SET expires_at = clock_timestamp() WHERE bucket_key = $1', [key]);
  assert.match((await replay(first, template)).body, /REGISTRATION_UNAVAILABLE/);
  assert.ok(template.includes('grade.CE1023'), 'Expected a serialized grade field.');
  const duplicate = template.replace('grade.CE1023', 'grade.EL1030').replace(unknown, index);
  assert.ok((await replay(first, duplicate)).body.includes('INVALID_INPUT'), 'A duplicate module must fail validation.');

  const claim = template.replace(unknown, index).replace(` ${'🧪'.repeat(126)} `, password);
  const race = await Promise.all([first, second].map((base) => replay(base, claim)));
  assert.equal(race.filter(({ redirect }) => redirect?.includes('/sign-in?registered=1')).length, 1);
  assert.equal(race.filter(({ body }) => body.includes('REGISTRATION_UNAVAILABLE')).length, 1);
  assert.equal((await pool.query('SELECT count(*)::int AS count FROM student_grades WHERE student_index = $1', [index])).rows[0].count, 21);

  await page.goto(`${first}/sign-in?registered=1`);
  await page.getByRole('status').filter({ hasText: 'Your account is ready' }).waitFor();
  await page.getByLabel('Index number or admin login').fill(index);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`${first}/dashboard`);
  await page.getByRole('heading', { name: 'Your grades' }).waitFor();
  const summary = page.getByRole('region', { name: 'Your GPAs and ranks' });
  const gpaRows = summary.locator('dl > div').filter({ has: page.locator('dt').filter({ hasText: /GPA/ }) });
  assert.equal(await gpaRows.getByText('Unavailable', { exact: true }).count(), 2);
  await summary.getByText('3.30', { exact: true }).first().waitFor();
  await page.getByText('Medical absence', { exact: true }).waitFor();
  const provisional = page.getByRole('region', { name: 'Provisional GPAs' });
  const current = provisional.locator('div').filter({ hasText: 'Provisional Current GPA' });
  assert.equal(await current.locator('dd').textContent(), '3.14');
  const firstSemester = gpaRows.filter({ has: page.getByText('Semester 1 GPA', { exact: true }) });
  assert.equal(await firstSemester.locator('dd').textContent(), '2.83');
  const semester = provisional.locator('div').filter({ hasText: 'Provisional Semester 2 GPA' });
  assert.equal(await semester.locator('dd').textContent(), '3.30');
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (width === 390) await summary.screenshot({ path: `${output}/provisional-390.png` });
  }
  const ranks = await context.newPage();
  await ranks.setViewportSize({ width: 1440, height: 900 });
  await ranks.goto(`${first}/rankings`);
  const rankRow = ranks.getByRole('table', { name: 'Student rankings' }).locator('tbody tr[data-viewer]');
  await rankRow.waitFor();
  assert.equal(await rankRow.getByRole('cell', { name: 'Unavailable', exact: true }).count(), 2);
  const rankHtml = await ranks.content();
  assert.doesNotMatch(rankHtml, /medical_absence|Medical absence|Provisional GPAs/);
  await ranks.close();
  await page.getByRole('link', { name: 'Edit grades' }).click();
  const stale = await context.newPage();
  await stale.goto(`${first}/dashboard?edit=1`);
  await stale.locator('#grade-EL1030').selectOption('C');
  await page.locator('#grade-EL1030').selectOption('A');
  assert.equal(await page.locator('#grade-CE1023').inputValue(), 'medical_absence');
  await page.locator('#grade-CE1023').selectOption('B+');
  await page.getByRole('button', { name: 'Save grades' }).click();
  await page.getByRole('status').filter({ hasText: 'Grades saved' }).waitFor();
  for (const score of ['3.38', '3.33']) await summary.getByText(score, { exact: true }).waitFor();
  assert.equal(await firstSemester.locator('dd').textContent(), '3.30');
  assert.equal(await provisional.count(), 0);

  await stale.getByRole('button', { name: 'Save grades' }).click();
  await stale.getByRole('alert').filter({ hasText: 'Your grades changed' }).waitFor();
  assert.equal(await stale.locator('#grade-EL1030').inputValue(), 'C');
  await stale.getByRole('button', { name: 'Reload saved grades' }).click();
  await stale.locator('#grade-EL1030').waitFor();
  assert.equal(await stale.locator('#grade-EL1030').inputValue(), 'A');
  const ownerRows = await pool.query('SELECT student_index, grade FROM student_grades WHERE module_code = $1 ORDER BY student_index', ['EL1030']);
  assert.deepEqual(ownerRows.rows, [{ student_index: '249901A', grade: null }, { student_index: index, grade: 'A' }]);
  await page.screenshot({ path: `${output}/dashboard-1440.png` });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (width === 390) await page.screenshot({ path: `${output}/dashboard-390.png` });
  }
  await pool.query("UPDATE cohort SET status = 'Closed', closed_at = clock_timestamp(), status_revision = status_revision + 1 WHERE id = 1");
  try {
    await stale.locator('#grade-EL1030').selectOption('C');
    await stale.getByRole('button', { name: 'Save grades' }).click();
    await stale.getByRole('alert').filter({ hasText: 'Submissions are closed' }).waitFor();
    assert.match((await replay(second, template)).body, /SUBMISSIONS_CLOSED/);
    await page.goto(`${first}/dashboard`);
    await page.getByText('Your grades and stream choice are now read-only.', { exact: false }).waitFor();
    assert.equal(await page.getByRole('link', { name: 'Edit grades' }).count(), 0);
    const saved = await pool.query('SELECT grade FROM student_grades WHERE student_index = $1 AND module_code = $2', [index, 'EL1030']);
    assert.equal(saved.rows[0].grade, 'A');
  } finally {
    await pool.query("UPDATE cohort SET status = 'Open', closed_at = NULL, status_revision = status_revision + 1 WHERE id = 1");
  }
  console.log('Verified registration, 200-attempt burst, concurrent claim, semester GPA recalculation, owner isolation, stale edit recovery and closed-cohort write guards.');
} finally {
  await browser.close();
  await pool.end();
}
