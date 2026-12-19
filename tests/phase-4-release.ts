import assert from 'node:assert/strict';
import type { BrowserContext, Page } from 'playwright';
import type { PoolClient } from 'pg';

const studentName = 'Alexandria Chathurika Jayawardena Wijesinghe Chandrasekara Wickramasinghe Gunawardena Senanayake';
const indices = Array.from({ length: 178 }, (_, number) =>
  number === 0 ? '249903C' : '2496' + String(number % 100).padStart(2, '0') + (number < 100 ? 'D' : 'E'));

export async function addReleaseStudents(client: PoolClient, hash: string) {
  await client.query('INSERT INTO roster_entries (index_number) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING', [indices]);
  await client.query(
    'INSERT INTO accounts (login_identifier, student_index, display_name, password_hash) ' +
    'SELECT idx, idx, CASE WHEN n = 1 THEN $2 ELSE concat($3::text, n) END, $4 ' +
    'FROM unnest($1::text[]) WITH ORDINALITY AS fixture(idx, n)',
    [indices, studentName, 'Release Student ', hash],
  );
  await client.query(
    'INSERT INTO student_grades (student_index, module_code, grade) ' +
    "SELECT idx, code, (CASE WHEN n % 3 = 0 THEN 'C' WHEN n % 3 = 1 THEN 'B' ELSE 'B+' END)::grade_code " +
    'FROM unnest($1::text[]) WITH ORDINALITY AS fixture(idx, n) CROSS JOIN modules',
    [indices],
  );
  const { rows: [counts] } = await client.query(
    'SELECT (SELECT count(*)::int FROM roster_entries) AS roster, ' +
    '(SELECT count(*)::int FROM accounts WHERE student_index IS NOT NULL) AS students, ' +
    '(SELECT count(*)::int FROM student_grades) AS grades',
  );
  assert.deepEqual(counts, { roster: 200, students: 200, grades: 4200 });
}

const widths = [320, 390, 768, 1024, 1440];

async function reflow(page: Page, label: string) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), label + ' at ' + width + 'px');
  }
}

export async function checkReleaseRoutes(base: string, guest: BrowserContext, student: Page, admin: Page, rankings: Page) {
  const visitor = await guest.newPage();
  for (const route of ['/', '/dashboard', '/rankings', '/streams/main', '/admin']) {
    await visitor.goto(base + route);
    await visitor.waitForURL(base + '/sign-in');
  }
  await reflow(visitor, '/sign-in');
  await visitor.goto(base + '/register');
  await visitor.getByRole('heading', { name: 'Create your account' }).waitFor();
  await reflow(visitor, '/register');
  await visitor.close();

  for (const [page, expected] of [[student, '/dashboard'], [admin, '/admin']] as const) {
    await page.goto(base + '/');
    await page.waitForURL(base + expected);
    await reflow(page, expected);
  }
  const denial = 'You don’t have permission to access this page or make this change.';
  await rankings.goto(base + '/admin');
  await rankings.getByRole('heading', { name: denial }).waitFor();
  const standaloneAdmin = await admin.context().newPage();
  for (const route of ['/dashboard', '/rankings', '/streams/main']) {
    await standaloneAdmin.goto(base + route);
    await standaloneAdmin.getByRole('heading', { name: denial }).waitFor();
  }
  await standaloneAdmin.close();
}

export async function checkReleaseRanks(page: Page, base: string, published: boolean) {
  const views = [];
  for (const metric of ['cgpa_3', 'sgpa_1', 'sgpa_2', 'sgpa_3']) {
    await page.goto(base + '/rankings?metric=' + metric);
    await page.getByText(published ? 'Published results' : 'Live estimates', { exact: true }).waitFor();
    const rows = await page.getByRole('table', { name: 'Student rankings' }).locator('tbody tr').evaluateAll((elements) =>
      elements.map((element) => Array.from(element.querySelectorAll('td')).slice(0, 4).map((cell) => cell.textContent?.trim())));
    assert.equal(rows.length, 200, metric);
    assert.equal(new Set(rows.map((row) => row[2]?.split(' · ')[0])).size, 200, metric);
    assert.equal(rows[0][0], '1', metric);
    let priorRank = 0;
    let priorGpa = Infinity;
    for (const [index, [rank, , , gpa]] of rows.entries()) {
      if (rank === 'Unavailable') {
        assert.equal(gpa, 'Unavailable', metric);
        priorGpa = -Infinity;
        continue;
      }
      const currentRank = Number(rank);
      assert.ok(currentRank >= priorRank && Number(gpa) <= priorGpa, metric);
      assert.ok(currentRank === priorRank || currentRank === index + 1, metric);
      priorRank = currentRank;
      priorGpa = Number(gpa);
    }
    views.push(rows);
  }
  await reflow(page, '/rankings');
  await page.setViewportSize({ width: 320, height: 900 });
  const mobile = page.getByRole('list', { name: 'Rankings' });
  assert.equal(await mobile.getByRole('listitem').count(), 200);
  await mobile.getByText(studentName, { exact: true }).waitFor();
  await page.locator('main').evaluate((main) => { main.style.zoom = '2'; });
  await page.setViewportSize({ width: 640, height: 900 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Rankings reflow at 200% zoom');
  await page.locator('main').evaluate((main) => { main.style.zoom = ''; });
  await page.setViewportSize({ width: 1440, height: 900 });
  return views;
}

export function assertReleaseIdentitiesHidden(html: string) {
  assert.ok(indices.every((index) => !html.includes(index)));
  assert.ok(!html.includes(studentName));
  assert.ok(!html.includes('Release Student '));
}
