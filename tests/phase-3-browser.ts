import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, type BrowserContext, type Page, type Request } from 'playwright';
import { createDatabase, transaction } from '../src/db/connection.ts';
import { hashPassword } from '../src/server/password.ts';

import { addReleaseStudents, assertReleaseIdentitiesHidden, checkReleaseRanks, checkReleaseRoutes } from './phase-4-release.ts';

const base = process.env.PHASE3_URL ?? 'http://127.0.0.1:3371';
const release = process.env.PHASE4_RELEASE === '1';
const totalStudents = release ? 200 : 21;
const owner = process.env.OPERATOR_DATABASE_URL;
const studentPassword = process.env.SYNTHETIC_STUDENT_PASSWORD;
const adminPassword = process.env.SYNTHETIC_ADMIN_PASSWORD;
if (!owner || new URL(owner).hostname !== '127.0.0.1' || !studentPassword || !adminPassword) throw new Error('Use a fresh local synthetic database.');
const pool = createDatabase(owner);
const browser = await chromium.launch({ channel: process.env.PHASE0_BROWSER ?? 'chrome' });
const indices = Array.from({ length: 20 }, (_, i) => `2497${String(i).padStart(2, '0')}C`);
const names = indices.map((_, i) => `Phase Three Student ${String(i).padStart(2, '0')}`);
const output = release ? 'output/phase-4' : 'output/phase-3';

async function signIn(context: BrowserContext, login: string, password: string, path: string) {
  const page = await context.newPage();
  await page.goto(`${base}/sign-in`);
  await page.getByLabel('Index number or admin login').fill(login);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL(`${base}${path}`);
  return page;
}

function capture(page: Page) {
  return page.waitForRequest((request) => request.method() === 'POST' && Boolean(request.headers()['next-action']));
}

async function openDialog(page: Page, title: string) {
  await page.getByRole('button', { name: title, exact: true }).click();
  const dialog = page.getByRole('dialog', { name: title, exact: true });
  await dialog.waitFor();
  return dialog;
}

async function confirm(page: Page, title: string) {
  const dialog = await openDialog(page, title);
  const request = capture(page);
  await dialog.getByRole('button', { name: title, exact: true }).click();
  return request;
}

function field(body: string, name: string, value: string) {
  const pattern = new RegExp(`(name="[^"]*${name}"\\r?\\n\\r?\\n)[^\\r\\n]*`);
  assert.ok(pattern.test(body), `Expected serialized field ${name}`);
  return body.replace(pattern, (_match, prefix: string) => prefix + value);
}

async function replay(context: BrowserContext, original: Request, replacements: Record<string, string> = {}) {
  const data = original.postDataBuffer();
  assert.ok(data);
  let body = data.toString('utf8');
  for (const [name, value] of Object.entries(replacements)) body = field(body, name, value);
  const headers = original.headers();
  const result = await context.request.post(original.url(), {
    data: Buffer.from(body),
    headers: { origin: base, 'next-action': headers['next-action'], 'content-type': headers['content-type'] },
    maxRedirects: 0,
  });
  const text = await result.text();
  const redirect = result.headers()['x-action-redirect'];
  await result.dispose();
  return { text, redirect };
}

async function state() {
  return (await pool.query<{ status: string; status_revision: number; snapshots: number; results: number; metrics: number }>(`
    SELECT status, status_revision,
      (SELECT count(*)::int FROM published_snapshots) AS snapshots,
      (SELECT count(*)::int FROM published_results) AS results,
      (SELECT count(*)::int FROM published_cohort_ranks) AS metrics
    FROM cohort WHERE id = 1
  `)).rows[0];
}

async function streamRows(page: Page, published: boolean) {
  const views = [];
  for (const slug of ['cyber-security', 'ice', 'dse', 'main']) {
    const criteria = slug === 'main' ? ['cgpa_3'] : ['selection_gpa', 'cgpa_3'];
    for (const criterion of criteria) {
      await page.goto(`${base}/streams/${slug}?criterion=${criterion}`);
      await page.getByText(published ? 'Published results' : 'Live estimates', { exact: true }).waitFor();
      if (slug === 'dse') {
        await page.getByText(published ? /No students were placed in/ : /No students are currently estimated to place in/).waitFor();
      }
      const ranked = await page.getByRole('table', { name: 'Student rankings' }).locator('tbody tr').allTextContents();
      const activeStream = page.getByRole('navigation', { name: 'Stream rankings' }).locator('a[aria-current="page"]');
      await activeStream.waitFor();
      assert.match(await activeStream.locator('span[id]').textContent() ?? '', new RegExp(`^${ranked.length} students?$`));
      views.push(ranked);
    }
  }
  return views;
}

try {
  const hash = await hashPassword(studentPassword);
  await transaction(pool, async (client) => {
    const initial = await state();
    assert.equal(initial.status, 'Open');
    assert.equal(initial.snapshots, 0);
    assert.equal((await client.query('SELECT count(*)::int AS total FROM accounts')).rows[0].total, release ? 3 : 2);
    await client.query('INSERT INTO roster_entries (index_number) SELECT unnest($1::text[])', [indices]);
    await client.query(`
      INSERT INTO accounts (login_identifier, student_index, display_name, password_hash)
      SELECT idx, idx, name, $3 FROM unnest($1::text[], $2::text[]) AS fixture(idx, name)
    `, [indices, names, hash]);
    await client.query(`
      INSERT INTO student_grades (student_index, module_code, grade)
      SELECT idx, code, (CASE
        WHEN n = 1 AND code = 'CS1033' THEN 'B+'
        WHEN n = 2 AND code = 'MA1014' THEN 'F'
        WHEN n <= 15 THEN 'A'
        WHEN n IN (18, 19) AND code = 'CS1033' THEN NULL
        ELSE 'B+' END)::grade_code
      FROM unnest($1::text[]) WITH ORDINALITY AS fixture(idx, n) CROSS JOIN modules
    `, [indices]);
    await client.query(`
      INSERT INTO stream_preferences (student_index, stream)
      SELECT idx, (CASE WHEN n <= 18 THEN 'Cyber Security' WHEN n = 19 THEN 'ICE' ELSE 'Main' END)::stream
      FROM unnest($1::text[]) WITH ORDINALITY AS fixture(idx, n)
    `, [indices]);
    if (release) await addReleaseStudents(client, hash);
  });

  await mkdir(output, { recursive: true });
  const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const studentContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const guest = await browser.newContext();
  const admin = await signIn(adminContext, 'SYNTHETIC-ADMIN', adminPassword, '/admin');
  const student = await signIn(studentContext, '249901A', studentPassword, '/dashboard');
  const rankings = await studentContext.newPage();
  await rankings.goto(`${base}/rankings`);
  const streams = rankings.getByRole('navigation', { name: 'Stream rankings' });
  await streams.waitFor();
  assert.equal(await streams.getByRole('link').count(), 4);
  const cyberTab = streams.getByRole('link', { name: 'Cyber Security' });
  assert.equal(await cyberTab.locator('span[id]').textContent(), '15 students');
  await streams.getByRole('link', { name: 'Cyber Security' }).click();
  await rankings.getByRole('heading', { name: 'Cyber Security rankings' }).waitFor();
  await rankings.getByText('This list shows students currently estimated to place in Cyber Security.', { exact: true }).waitFor();
  assert.equal(await rankings.getByRole('table', { name: 'Student rankings' }).locator('tbody tr').count(), 15);

  if (release) {
    await checkReleaseRoutes(base, guest, student, admin, rankings);
    await admin.getByRole('checkbox', { name: 'Show names' }).check();
    await admin.getByRole('button', { name: 'Save visibility settings' }).click();
    await admin.getByRole('status').filter({ hasText: 'Rank list visibility updated.' }).waitFor();
  }
  const openRevision = (await state()).status_revision;
  const closeDialog = await openDialog(admin, 'Close submissions');
  await closeDialog.getByText('Students without a stream choice', { exact: true }).waitFor();
  await closeDialog.getByRole('button', { name: 'Cancel' }).focus();
  await admin.keyboard.press('Escape');
  await closeDialog.waitFor({ state: 'hidden' });
  assert.ok(await admin.getByRole('button', { name: 'Close submissions' }).evaluate((button) => button === document.activeElement));
  await openDialog(admin, 'Close submissions');
  await student.locator('#preference').selectOption('Main');
  const preferenceRequest = capture(student);
  await student.getByRole('button', { name: 'Save stream choice' }).click();
  const preference = await preferenceRequest;
  await student.getByRole('status').filter({ hasText: 'Stream choice saved.' }).waitFor();
  const staleClose = capture(admin);
  await closeDialog.getByRole('button', { name: 'Close submissions' }).click();
  const oldCloseRequest = await staleClose;
  await admin.getByRole('alert').filter({ hasText: 'The submission counts have changed' }).waitFor();
  assert.equal((await state()).status, 'Open');
  assert.ok((await replay(studentContext, oldCloseRequest)).text.includes('"FORBIDDEN"'));

  const [close, concurrentWrite] = await Promise.all([
    confirm(admin, 'Close submissions'),
    replay(studentContext, preference, { stream: 'ICE' }),
  ]);
  assert.ok(close);
  await admin.getByRole('heading', { name: 'Placement preview' }).waitFor();
  assert.equal((await state()).status, 'Closed');
  const { rows: [savedPreference] } = await pool.query("SELECT stream FROM stream_preferences WHERE student_index = '249901A'");
  assert.equal(savedPreference.stream, concurrentWrite.redirect ? 'ICE' : 'Main');
  if (!concurrentWrite.redirect) assert.ok(concurrentWrite.text.includes('"SUBMISSIONS_CLOSED"'));
  assert.ok((await replay(studentContext, preference)).text.includes('"SUBMISSIONS_CLOSED"'));
  await student.goto(`${base}/dashboard?edit=1`);
  await student.getByText('Your grades and stream choice are now read-only.', { exact: false }).waitFor();
  assert.equal(await student.getByRole('button', { name: 'Save grades' }).count(), 0);
  await rankings.goto(`${base}/rankings`);
  await rankings.getByText('Check back once the final rankings are published.', { exact: false }).waitFor();
  await rankings.goto(`${base}/streams/cyber-security`);
  await rankings.getByText('Stream rankings will appear once the final results are published.').waitFor();
  assert.equal(await rankings.getByRole('table', { name: 'Student rankings' }).count(), 0);
  assert.ok((await (await guest.request.get(`${base}/register`)).text()).includes('Registration is closed.'));
  await pool.query(`
    CREATE FUNCTION phase3_test_fail() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN RAISE EXCEPTION 'Synthetic failure for rollback test'; END $$;
    CREATE TRIGGER phase3_test_fail BEFORE INSERT ON published_cohort_ranks
      FOR EACH STATEMENT EXECUTE FUNCTION phase3_test_fail();
  `);
  let oldPublish: Request;
  try {
    oldPublish = await confirm(admin, 'Publish final rankings');
    await admin.getByRole('alert').filter({ hasText: 'We couldn’t publish the final rankings.' }).waitFor();
    assert.deepEqual(await state(), { status: 'Closed', status_revision: openRevision + 1, snapshots: 0, results: 0, metrics: 0 });
  } finally {
    await pool.query('DROP TRIGGER phase3_test_fail ON published_cohort_ranks; DROP FUNCTION phase3_test_fail()');
  }
  const oldReopen = await confirm(admin, 'Reopen submissions');
  await admin.getByRole('heading', { name: 'Submission counts' }).waitFor();
  await student.goto(`${base}/dashboard`);
  await student.getByRole('button', { name: 'Save stream choice' }).waitFor();
  assert.ok((await replay(studentContext, preference)).redirect);
  const liveRanks = release ? await checkReleaseRanks(rankings, base, false) : null;
  const liveStreamRows = await streamRows(rankings, false);
  await confirm(admin, 'Close submissions');
  await admin.getByRole('heading', { name: 'Placement preview' }).waitFor();
  const reviewed = await admin.getByRole('heading', { name: 'Placement preview' }).locator('..').locator('dl > div').allTextContents();
  await admin.screenshot({ path: `${output}/preview-1440.png` });
  assert.ok((await replay(adminContext, oldPublish)).text.includes('"STATE_CONFLICT"'));
  assert.ok((await replay(adminContext, oldReopen)).text.includes('"STATE_CONFLICT"'));
  const currentRevision = String((await state()).status_revision);
  const competing = await Promise.all([oldReopen, oldPublish].map((request) => replay(adminContext, request, { statusRevision: currentRevision })));
  assert.equal(competing.filter(({ text }) => text.includes('"STATE_CONFLICT"')).length, 1);
  if ((await state()).status === 'Open') {
    assert.equal((await state()).snapshots, 0);
    await admin.goto(`${base}/admin`);
    await confirm(admin, 'Close submissions');
    await admin.getByRole('heading', { name: 'Placement preview' }).waitFor();
    await confirm(admin, 'Publish final rankings');
  } else await admin.goto(`${base}/admin`);
  await admin.getByText('Published on', { exact: false }).waitFor();
  assert.equal(await admin.getByRole('button', { name: 'Reopen submissions' }).count(), 0);
  const final = await state();
  assert.deepEqual({ ...final, status_revision: undefined }, { status: 'Published', status_revision: undefined, snapshots: 1, results: totalStudents, metrics: totalStudents * 4 });
  const totals = (await pool.query(`
    SELECT count(*) FILTER (WHERE assigned_stream = 'Cyber Security')::int AS cyber,
      count(*) FILTER (WHERE assigned_stream = 'ICE')::int AS ice,
      count(*) FILTER (WHERE assigned_stream = 'Main')::int AS main,
      count(*) FILTER (WHERE assigned_stream = 'DSE')::int AS dse,
      count(*) FILTER (WHERE pending_reason = 'cutoff_tie')::int AS tie,
      count(*) FILTER (WHERE pending_reason = 'selection_gpa_unavailable')::int AS unavailable
    FROM published_results
  `)).rows[0];
  const mainCount = totalStudents - 19;
  assert.deepEqual(totals, { cyber: 15, ice: 1, main: mainCount, dse: 0, tie: 2, unavailable: 1 });
  for (const label of ['Students included' + totalStudents, 'Cyber Security15', 'Integrated Computer Engineering (ICE)1', 'Main' + mainCount,
    'Data Science & Engineering (DSE)0','Pending due to a cutoff tie2','Pending due to an unavailable selection GPA1']) {
    assert.ok(reviewed.includes(label), `Preview must match saved total: ${label}`);
  }
  for (const old of [oldReopen, oldPublish]) assert.ok((await replay(adminContext, old, { statusRevision: String(final.status_revision) })).text.includes('"STATE_CONFLICT"'));
  assert.deepEqual(await state(), final);

  if (liveRanks) assert.deepEqual(await checkReleaseRanks(rankings, base, true), liveRanks);
  assert.deepEqual(await streamRows(rankings, true), liveStreamRows);
  await rankings.goto(`${base}/rankings`);
  await rankings.getByText('Published results', { exact: true }).waitFor();
  await rankings.getByRole('table', { name: 'Student rankings' }).getByText('Applicants are tied at the cutoff.', { exact: false }).first().waitFor();
  await rankings.getByRole('table', { name: 'Student rankings' }).getByText('The selection GPA is unavailable.').first().waitFor();
  await rankings.getByRole('link', { name: 'Cyber Security' }).click();
  await rankings.getByRole('heading', { name: 'Cyber Security rankings' }).waitFor();
  const cells = (index: string) => rankings.getByRole('table', { name: 'Student rankings' }).getByRole('row').filter({ hasText: index }).getByRole('cell');
  assert.equal(await cells(indices[0]).first().textContent(), '15');
  assert.equal(await cells(indices[1]).first().textContent(), '1');
  await rankings.getByRole('columnheader', { name: 'Selection GPA' }).waitFor();
  await rankings.getByRole('columnheader', { name: 'Semester 3 CGPA' }).waitFor();
  await rankings.getByRole('group', { name: 'Rank by' }).getByText('Semester 3 CGPA', { exact: true }).click();
  await rankings.waitForURL('**/streams/cyber-security?criterion=cgpa_3');
  await rankings.getByRole('table', { name: 'Student rankings' }).getByRole('row').filter({ hasText: indices[0] }).getByText('14', { exact: true }).waitFor();
  assert.equal(await cells(indices[1]).first().textContent(), '15');
  await rankings.screenshot({ path: `${output}/specialist-1440.png` });
  for (const width of [320, 390, 768, 1024, 1440]) {
    await rankings.setViewportSize({ width, height: 844 });
    assert.ok(await rankings.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await rankings.setViewportSize({ width: 390, height: 844 });
  await rankings.getByRole('radio', { name: 'Selection GPA' }).focus();
  await rankings.keyboard.press('Space');
  await rankings.waitForURL('**/streams/cyber-security?criterion=selection_gpa');
  await rankings.getByRole('list', { name: 'Rankings' }).getByText('Selection GPA', { exact: true }).first().waitFor();
  assert.ok(await rankings.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await rankings.screenshot({ path: `${output}/specialist-390.png` });
  await rankings.setViewportSize({ width: 1440, height: 900 });
  await rankings.goto(`${base}/streams/ice?criterion=cgpa_3`);
  await rankings.getByRole('table', { name: 'Student rankings' }).getByText('Unavailable', { exact: true }).first().waitFor();
  await rankings.goto(`${base}/streams/main?criterion=selection_gpa`);
  await rankings.getByText('Ranked by Semester 3 CGPA').waitFor();
  assert.equal(await rankings.getByRole('radio').count(), 0);
  await rankings.goto(`${base}/streams/dse`);
  await rankings.getByText('No students were placed in Data Science & Engineering (DSE).').waitFor();
  assert.equal((await studentContext.request.get(`${base}/streams/unknown`)).status(), 404);

  await student.goto(`${base}/dashboard`);
  await student.getByText('Published placement', { exact: true }).waitFor();
  const provisional = student.getByRole('region', { name: 'Provisional GPAs' });
  await provisional.getByText('Provisional Current GPA (CGPA)').waitFor();
  assert.equal(await provisional.locator('dd').first().textContent(), '3.30');
  const before = await Promise.all([
    pool.query('SELECT * FROM published_cohort_ranks ORDER BY student_index, metric').then(({ rows }) => rows),
    pool.query('SELECT * FROM published_results ORDER BY student_index').then(({ rows }) => rows),
  ]);
  await admin.getByRole('checkbox', { name: 'Show names' }).setChecked(false);
  await admin.getByRole('checkbox', { name: 'Show index numbers' }).setChecked(false);
  await admin.getByRole('button', { name: 'Save visibility settings' }).click();
  await admin.getByRole('status').filter({ hasText: 'Rank list visibility updated.' }).waitFor();
  for (const route of ['/rankings', '/streams/cyber-security', '/streams/ice', '/streams/main', '/streams/dse']) {
    const html = await (await studentContext.request.get(base + route)).text();
    assert.ok(indices.every((index) => !html.includes(index)), `Hidden indices must be absent from ${route}`);
    assert.ok(names.every((name) => !html.includes(name)), `Hidden names must be absent from ${route}`);
    if (release) assertReleaseIdentitiesHidden(html);
  }
  const after = await Promise.all([
    pool.query('SELECT * FROM published_cohort_ranks ORDER BY student_index, metric').then(({ rows }) => rows),
    pool.query('SELECT * FROM published_results ORDER BY student_index').then(({ rows }) => rows),
  ]);
  assert.deepEqual(after, before);
  assert.deepEqual(await state(), final);
  if (release) console.log('Verified 200 live and final rows across four criteria and all seven release routes.');
  console.log('Verified the full lifecycle, stale readiness and previews, concurrent writes and transitions, rollback, fixed publication and final views.');
} finally {
  await browser.close();
  await pool.end();
}
