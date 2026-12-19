import { readFile } from 'node:fs/promises';
import { provisionInitialAdmin } from '../src/db/initial-admin.ts';
import { hashPassword } from '../src/server/password.ts';
import { requireEnvironment, runOperator } from './operator.ts';

const synthetic = process.argv.includes('--synthetic');

await runOperator(async (client) => {
  const curriculum = await readFile(new URL('../db/seeds/curriculum.sql', import.meta.url), 'utf8');
  await client.query('SELECT pg_advisory_xact_lock(384124, 2)');
  const { rows: [cohort] } = await client.query<{ status: string }>('SELECT status FROM cohort WHERE id = 1 FOR UPDATE');
  if (cohort?.status === 'Published' || cohort?.status === 'Closed') {
    throw new Error('Seed the curriculum only while the cohort is in Setup or Open.');
  }
  await client.query(curriculum);

  const { rows: [counts] } = await client.query<{ modules: number; offerings: number; credits: number[] }>(`
    SELECT (SELECT count(*)::int FROM modules) AS modules,
      (SELECT count(*)::int FROM module_offerings) AS offerings,
      ARRAY(SELECT sum(gpa_credits)::int FROM module_offerings GROUP BY semester ORDER BY semester) AS credits
  `);
  if (counts.modules !== 21 || counts.offerings !== 21 || counts.credits.join(',') !== '14,17,25') {
    throw new Error('The database does not match the approved 21 modules, 21 offerings, and credit totals of 14, 17, 25.');
  }
  if (!synthetic) return 'Seeded 21 modules, 21 offerings, and semester credit totals 14, 17, 25.';

  const { rows: [existing] } = await client.query<{ unfamiliar: boolean }>(`
    SELECT EXISTS (SELECT 1 FROM roster_entries WHERE index_number NOT IN ('249901A', '249902B', '249903C'))
      OR EXISTS (SELECT 1 FROM accounts WHERE student_index IS NULL AND login_identifier <> 'SYNTHETIC-ADMIN') AS unfamiliar
  `);
  if (existing.unfamiliar) {
    throw new Error('Use a separate synthetic database in Setup or Open.');
  }

  const [studentHash, adminHash] = await Promise.all([
    hashPassword(requireEnvironment('SYNTHETIC_STUDENT_PASSWORD')),
    hashPassword(requireEnvironment('SYNTHETIC_ADMIN_PASSWORD')),
  ]);
  const roster = await readFile(new URL('../db/seeds/synthetic.sql', import.meta.url), 'utf8');
  await client.query(roster);
  await client.query(`
    WITH student AS (
      INSERT INTO accounts (login_identifier, student_index, display_name, password_hash)
      VALUES ('249901A', '249901A', 'Synthetic Student', $1)
      ON CONFLICT (student_index) DO NOTHING
      RETURNING student_index
    )
    INSERT INTO student_grades (student_index, module_code, grade)
    SELECT student_index, modules.code, CASE WHEN code = 'EL1030' THEN NULL ELSE 'B+'::grade_code END
    FROM student CROSS JOIN modules
  `, [studentHash]);
  await provisionInitialAdmin(client, 'SYNTHETIC-ADMIN', 'Synthetic Admin', adminHash);
  await client.query(`
    UPDATE cohort SET status = 'Open', status_revision = status_revision + 1 WHERE id = 1 AND status = 'Setup'
  `);

  return 'Seeded the curriculum, synthetic roster and two synthetic accounts.';
});
