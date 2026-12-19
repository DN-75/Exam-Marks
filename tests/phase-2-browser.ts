import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, type BrowserContext, type Page, type Request } from 'playwright';
import { createDatabase, transaction } from '../src/db/connection.ts';
import { hashPassword } from '../src/server/password.ts';

const base = process.env.PHASE2_URL ?? 'http://127.0.0.1:3361';
const owner = process.env.OPERATOR_DATABASE_URL;
const studentPassword = process.env.SYNTHETIC_STUDENT_PASSWORD;
const adminPassword = process.env.SYNTHETIC_ADMIN_PASSWORD;
if (!owner || new URL(owner).hostname !== '127.0.0.1' || !studentPassword || !adminPassword) throw new Error('Use a fresh local synthetic database.');
const pool = createDatabase(owner);
const browser = await chromium.launch({ channel: process.env.PHASE0_BROWSER ?? 'chrome' });
const output = 'output/phase-2';
const indices = Array.from({ length: 20 }, (_, i) => `2498${String(i).padStart(2, '0')}B`);
const names = indices.map((_, i) => `Phase Two Student ${String(i).padStart(2, '0')}`);

async function signIn(context: BrowserContext, login: string, password: string, path: string) {
  const page = await context.newPage();
  await page.goto(`${base}/sign-in`);
  await page.getByLabel('Index number or admin login').fill(login);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`${base}${path}`);
  return page;
}

function tableRow(page: Page, index: string) {
  return page.getByRole('table', { name: 'Student rankings' }).getByRole('row').filter({ hasText: index });
}

async function readRank(page: Page, index: string) {
  return (await tableRow(page, index).getByRole('cell').allTextContents())[0];
}

async function tryAdminAction(context: BrowserContext, original: Request) {
  const data = original.postDataBuffer();
  assert.ok(data);
  const headers = original.headers();
  const response = await context.request.post(`${base}/admin`, {
    data, headers: { origin: base, 'next-action': headers['next-action'], 'content-type': headers['content-type'] },
  });
  assert.ok((await response.text()).includes('"FORBIDDEN"'), 'The server must deny student admin mutations.');
  await response.dispose();
}

try {
  const hash = await hashPassword(studentPassword);
  await transaction(pool, async (client) => {
    const { rows: [fixture] } = await client.query<{ valid: boolean }>(`
      SELECT (SELECT status = 'Open' AND NOT show_names AND show_index_numbers FROM cohort WHERE id = 1)
        AND (SELECT count(*) = 2 FROM accounts) AS valid
    `);
    assert.ok(fixture.valid, 'Seed only the initial synthetic student and admin before this check.');
    await client.query('INSERT INTO roster_entries (index_number) SELECT unnest($1::text[])', [indices]);
    await client.query(`
      INSERT INTO accounts (login_identifier, student_index, display_name, password_hash)
      SELECT idx, idx, name, $3 FROM unnest($1::text[], $2::text[]) AS fixture(idx, name)
    `, [indices, names, hash]);
    await client.query(`
      INSERT INTO student_grades (student_index, module_code, grade)
      SELECT idx, code, (CASE
        WHEN n <= 15 THEN 'A'
        WHEN n = 18 AND code = 'CS1033' THEN NULL
        WHEN n = 19 AND code = 'MA1024' THEN 'A-'
        WHEN n = 20 AND code = 'CS3043' THEN 'A-'
        ELSE 'B+' END)::grade_code
      FROM unnest($1::text[]) WITH ORDINALITY AS fixture(idx, n) CROSS JOIN modules
    `, [indices]);
    await client.query(`
      INSERT INTO stream_preferences (student_index, stream)
      SELECT unnest($1::text[]), 'Cyber Security'::stream
    `, [indices.slice(0, 18)]);
  });
  await mkdir(output, { recursive: true });
  const anonymous = await browser.newContext();
  const guest = await anonymous.newPage();
  await guest.goto(`${base}/rankings`);
  await guest.waitForURL(`${base}/sign-in`);
  const studentContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const student = await signIn(studentContext, '249901A', studentPassword, '/dashboard');
  const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const admin = await signIn(adminContext, 'SYNTHETIC-ADMIN', adminPassword, '/admin');
  await admin.goto(`${base}/rankings`);
  await admin.getByText('You don’t have permission', { exact: false }).waitFor();
  await admin.goto(`${base}/admin`);
  await admin.getByRole('heading', { name: 'Rank list visibility' }).waitFor();
  await admin.screenshot({ path: `${output}/admin-1440.png` });

  const rankings = await studentContext.newPage();
  await rankings.goto(`${base}/rankings`);
  await tableRow(rankings, indices[15]).getByText('Applicants are tied at the cutoff.', { exact: false }).waitFor();
  await tableRow(rankings, indices[17]).getByText('The selection GPA is unavailable.').waitFor();
  assert.equal(await readRank(rankings, indices[0]), '1');
  assert.equal(await readRank(rankings, indices[14]), '1');
  assert.equal(await readRank(rankings, indices[18]), '16');
  assert.equal(await readRank(rankings, indices[19]), '17');
  assert.equal((await tableRow(rankings, indices[18]).getByRole('cell').allTextContents())[2], '3.32');
  assert.equal((await tableRow(rankings, indices[19]).getByRole('cell').allTextContents())[2], '3.32');
  await rankings.getByRole('table', { name: 'Student rankings' }).getByText('You', { exact: true }).waitFor();
  for (const [metric, a, b] of [['sgpa_1', '16', '16'], ['sgpa_2', '16', '17'], ['sgpa_3', '17', '16'], ['cgpa_3', '16', '17']]) {
    await rankings.getByLabel('Rank by').selectOption(metric);
    await rankings.waitForURL(`**/rankings?metric=${metric}`);
    await rankings.waitForFunction((expected) => {
      const row = [...document.querySelectorAll('tbody tr')].find((tr) => tr.textContent?.includes(expected.index));
      return row?.querySelector('td')?.textContent === expected.rank;
    }, { index: indices[18], rank: a });
    assert.equal(await readRank(rankings, indices[19]), b);
  }
  await rankings.goto(`${base}/rankings?metric=unknown`);
  assert.equal(await rankings.getByLabel('Rank by').inputValue(), 'cgpa_3');
  await rankings.screenshot({ path: `${output}/rankings-1440.png` });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await rankings.setViewportSize({ width, height: 844 });
    assert.ok(await rankings.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (width === 390) {
      await rankings.getByRole('list', { name: 'Rankings' }).getByText('You', { exact: true }).waitFor();
      await rankings.screenshot({ path: `${output}/rankings-390.png` });
    }
  }

  await student.getByText('You haven’t chosen a stream yet.', { exact: false }).waitFor();
  for (const [choice, label] of [['ICE', 'Integrated Computer Engineering (ICE)'], ['Cyber Security', 'Pending']]) {
    await student.locator('#preference').selectOption(choice);
    await student.getByRole('button', { name: 'Save stream choice' }).click();
    await student.getByRole('region', { name: 'Your stream choice' }).getByText(label, { exact: true }).first().waitFor();
  }
  await student.getByRole('link', { name: 'Edit grades' }).click();
  await student.locator('#grade-CS1033').selectOption('A+');
  await student.getByRole('button', { name: 'Save grades' }).click();
  await student.getByRole('status').filter({ hasText: 'Grades saved' }).waitFor();
  await student.getByRole('region', { name: 'Your stream choice' }).getByText('Cyber Security', { exact: true }).first().waitFor();
  const preference = await pool.query("SELECT stream FROM stream_preferences WHERE student_index = '249901A'");
  assert.deepEqual(preference.rows, [{ stream: 'Cyber Security' }]);
  await student.setViewportSize({ width: 390, height: 844 });
  await student.screenshot({ path: `${output}/dashboard-390.png` });

  const actionRequest = () => admin.waitForRequest((request) => request.method() === 'POST' && Boolean(request.headers()['next-action']));
  for (const [showNames, showIndices] of [[true, true], [true, false], [false, true], [false, false]]) {
    await admin.getByRole('checkbox', { name: 'Show names' }).setChecked(showNames);
    await admin.getByRole('checkbox', { name: 'Show index numbers' }).setChecked(showIndices);
    const action = actionRequest();
    await admin.getByRole('button', { name: 'Save visibility settings' }).click();
    const request = await action;
    const saved = await request.response();
    assert.ok(saved);
    assert.ok(saved.ok());
    await saved.finished();
    await admin.getByRole('status').filter({ hasText: 'Rank list visibility updated.' }).waitFor();
    if (showNames && showIndices) await tryAdminAction(studentContext, request);
    const response = await studentContext.request.get(`${base}/rankings`);
    assert.match(response.headers()['cache-control'], /\bprivate\b/);
    assert.match(response.headers()['cache-control'], /\bno-store\b/);
    const html = await response.text();
    assert.equal(html.includes(names[0]), showNames);
    assert.equal(html.includes(indices[0]), showIndices);
    await rankings.goto(`${base}/rankings`);
    assert.equal(await rankings.getByRole('columnheader', { name: 'Name', exact: true }).count(), showNames ? 1 : 0);
    assert.equal(await rankings.getByRole('columnheader', { name: 'Index number', exact: true }).count(), showIndices ? 1 : 0);
    if (!showNames && !showIndices) {
      await rankings.getByRole('table', { name: 'Student rankings' }).getByText('Student', { exact: true }).first().waitFor();
      await rankings.getByRole('table', { name: 'Student rankings' }).getByText('You', { exact: true }).waitFor();
    }
  }
  await admin.getByLabel('Student index number').fill('249999Z');
  const promotion = actionRequest();
  await admin.getByRole('button', { name: 'Grant admin access' }).click();
  await tryAdminAction(studentContext, await promotion);
  await admin.getByRole('alert').filter({ hasText: 'We couldn’t find a registered student' }).waitFor();
  await admin.getByLabel('Student index number').fill('249901A');
  await admin.getByRole('button', { name: 'Grant admin access' }).click();
  await admin.getByRole('status').filter({ hasText: 'Admin access granted to 249901A.' }).waitFor();
  await admin.getByRole('button', { name: 'Grant admin access' }).click();
  await admin.getByRole('status').filter({ hasText: '249901A already has admin access.' }).waitFor();
  await student.goto(`${base}/admin`);
  await student.getByRole('heading', { name: 'Rank list visibility' }).waitFor();
  await student.goto(`${base}/dashboard`);
  await student.getByRole('heading', { name: 'Dashboard' }).waitFor();
  console.log('Verified live allocation, exact ranks, all four visibility combinations, direct role denials, preference replacement, and promotion.');
} finally {
  await browser.close();
  await pool.end();
}
