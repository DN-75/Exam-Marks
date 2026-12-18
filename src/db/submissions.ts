import type { PoolClient } from 'pg';
import type { GradeEntry, Offering } from '../domain/grades.ts';

export type CohortStatus = 'Setup' | 'Open' | 'Closed' | 'Published';

export const offeringsSql = `
  SELECT m.code, m.name, o.semester, o.gpa_credits AS credits
  FROM module_offerings o JOIN modules m ON m.code = o.module_code
  ORDER BY o.semester, m.code
`;

export async function readOfferings(client: Pick<PoolClient, 'query'>) {
  const { rows } = await client.query<Offering>(offeringsSql);
  if (rows.length !== 23 || new Set(rows.map(({ code }) => code)).size !== 21) throw new Error('Curriculum is incomplete.');
  return rows;
}

export async function lockCohort(client: PoolClient) {
  const { rows: [row] } = await client.query<{ status: CohortStatus }>('SELECT status FROM cohort WHERE id = 1 FOR UPDATE');
  if (!row) throw new Error('Cohort has not been seeded.');
  return row.status;
}

export async function writeGrades(client: PoolClient, index: string, grades: GradeEntry[]) {
  await client.query(`
    INSERT INTO student_grades (student_index, module_code, grade)
    SELECT $1, code, grade FROM unnest($2::text[], $3::grade_code[]) AS grade_entries(code, grade)
    ON CONFLICT (student_index, module_code) DO UPDATE SET
      grade = EXCLUDED.grade, updated_at = statement_timestamp()
  `, [index, grades.map(({ moduleCode }) => moduleCode), grades.map(({ grade }) => grade)]);
}
