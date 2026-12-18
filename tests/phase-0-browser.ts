import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { chromium, type BrowserContext, type Page } from 'playwright';
import { createDatabase } from '../src/db/connection.ts';
import { hashPassword } from '../src/server/password.ts';

const first = process.env.PHASE0_URL ?? 'http://127.0.0.1:3341';
const second = process.env.PHASE0_SECOND_URL ?? 'http://127.0.0.1:3342';
const connection = process.env.OPERATOR_DATABASE_URL;
const secret = process.env.AUTH_SECRET;
const studentPassword = process.env.SYNTHETIC_STUDENT_PASSWORD;
const adminPassword = process.env.SYNTHETIC_ADMIN_PASSWORD;
if (!connection || !secret || !studentPassword || !adminPassword) throw new Error('Set the local synthetic test environment.');
if (![connection, first, second].every((url) => ['localhost', '127.0.0.1'].includes(new URL(url).hostname))) {
  throw new Error('This verification changes synthetic credentials and must run on localhost.');
}

const student = '249901A';
const admin = 'SYNTHETIC-ADMIN';
const screenshotDirectory = 'output/phase-0';
const pool = createDatabase(connection);
const key = createHmac('sha256', secret).update('sign-in:local-or-unspecified').digest('hex');
const browser = await chromium.launch({ channel: process.env.PHASE0_BROWSER ?? 'chrome' });

async function submit(page: Page, identifier: string, password: string) {
  await page.getByLabel('Index number or admin login').fill(identifier);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

async function callback(context: BrowserContext, base: string, identifier: string, password: string) {
  const csrfResponse = await context.request.get(`${base}/api/auth/csrf`);
  assert.equal(csrfResponse.status(), 200);
  const { csrfToken } = await csrfResponse.json();
  const response = await context.request.post(`${base}/api/auth/callback/credentials`, {
    form: { csrfToken, loginIdentifier: identifier, password, callbackUrl: `${base}/` },
    maxRedirects: 0,
  });
  assert.equal(response.status(), 302);
  return new URL(response.headers().location, base);
}

async function assertStudentRedirect(context: BrowserContext, base: string) {
  const page = await context.newPage();
  await page.goto(`${base}/`);
  await page.waitForURL(`${base}/dashboard`);
  await page.getByRole('heading', { name: 'Dashboard' }).waitFor();
  await page.close();
  const sessionResponse = await context.request.get(`${base}/api/auth/session`);
  const session = await sessionResponse.json();
  assert.deepEqual(Object.keys(session.user), ['id']);
  assert.match(session.user.id, /^[0-9a-f-]{36}$/);
}

const original = await pool.query<{ password_hash: string }>(`
  SELECT password_hash FROM accounts WHERE student_index = $1 AND display_name = 'Synthetic Student'
`, [student]);
assert.equal(original.rowCount, 1, 'Use the local synthetic database.');
const originalHash = original.rows[0].password_hash;

try {
  await mkdir(screenshotDirectory, { recursive: true });
  await pool.query('DELETE FROM credential_rate_limits WHERE bucket_key = $1', [key]);
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${first}/dashboard`);
  await page.waitForURL(`${first}/sign-in`);

  for (const length of [7, 129]) {
    const input = '🧪'.repeat(length);
    await submit(page, student, input);
    await page.getByText('Enter a password with 8 to 128 characters.').waitFor();
    assert.equal(await page.getByLabel('Index number or admin login').inputValue(), student);
    const direct = await callback(context, second, student, input);
    assert.equal(direct.searchParams.get('code'), 'invalid_input');
  }

  for (const length of [8, 128]) {
    const input = ` ${'🧪'.repeat(length - 2)} `;
    await pool.query('UPDATE accounts SET password_hash = $1 WHERE student_index = $2', [await hashPassword(input), student]);
    const directContext = await browser.newContext();
    assert.equal((await callback(directContext, second, student, input)).pathname, '/');
    await assertStudentRedirect(directContext, second);
    await directContext.close();

    await page.goto(`${first}/sign-in`);
    await submit(page, student.toLowerCase(), input);
    await page.waitForURL(`${first}/dashboard`);
    await page.getByRole('heading', { name: 'Dashboard' }).waitFor();
    await assertStudentRedirect(context, first);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.waitForURL(`${first}/sign-in`);
  }
  await pool.query('UPDATE accounts SET password_hash = $1 WHERE student_index = $2', [originalHash, student]);

  await submit(page, student, studentPassword);
  await page.waitForURL(`${first}/dashboard`);
  await page.goto(`${first}/admin`);
  await page.getByRole('link', { name: 'Back to your start page' }).waitFor();
  await page.goto(`${first}/dashboard`);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    assert.ok(await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollWidth <= innerWidth && document.fonts.check('16px "Instrument Sans Variable"');
    }));
    if (width === 390 || width === 1440) await page.screenshot({ path: `${screenshotDirectory}/dashboard-${width}.png` });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByText('Menu', { exact: true }).focus();
  await page.keyboard.press('Enter');
  assert.equal(await page.getByRole('link', { name: 'Dashboard' }).getAttribute('aria-current'), 'page');
  await page.keyboard.press('Escape');
  assert.equal(await page.getByRole('link', { name: 'Dashboard' }).isVisible(), false);
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL(`${first}/sign-in`);
  await page.getByRole('heading', { name: 'Sign in' }).waitFor();
  await page.screenshot({ path: `${screenshotDirectory}/sign-in-390.png` });

  await pool.query(`
    UPDATE credential_rate_limits SET attempt_count = 239, expires_at = clock_timestamp() + interval '5 minutes'
    WHERE bucket_key = $1
  `, [key]);
  await submit(page, 'unknown-synthetic-login', 'invalid-but-long');
  await page.getByRole('alert').filter({ hasText: 'The login identifier or password is incorrect.' }).waitFor();
  assert.equal((await callback(context, second, admin, adminPassword)).searchParams.get('code'), 'rate_limited');
  await pool.query('UPDATE credential_rate_limits SET expires_at = clock_timestamp() WHERE bucket_key = $1', [key]);

  await submit(page, admin, adminPassword);
  await page.waitForURL(`${first}/admin`);
  await page.getByRole('heading', { name: 'Admin', exact: true }).waitFor();
  await page.screenshot({ path: `${screenshotDirectory}/admin-390.png` });
  await page.goto(`${first}/dashboard`);
  await page.getByRole('link', { name: 'Back to your start page' }).waitFor();
  await page.getByRole('link', { name: 'Back to your start page' }).click();
  await page.waitForURL(`${first}/admin`);
  await page.getByText('Menu', { exact: true }).click();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.waitForURL(`${first}/sign-in`);
  await context.close();
  console.log('Verified both sign-in entry points, Unicode password boundaries, private sessions, role redirects and denials, two-instance throttling, sign-out and five viewport widths.');
} finally {
  await pool.query('UPDATE accounts SET password_hash = $1 WHERE student_index = $2', [originalHash, student]);
  await pool.query('DELETE FROM credential_rate_limits WHERE bucket_key = $1', [key]);
  await pool.end();
  await browser.close();
}
