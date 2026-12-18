import 'server-only';
import { headers } from 'next/headers';
import { getCurrentAccount } from './account';
import { database } from './database';
import { admitCredentialAttempt } from './credential-throttle';
import { hashPassword } from './password';
import { logSubmissionFailure, submissionError } from './submission-errors';
import { validPassword } from '@/domain/credentials';
import { groupModules, parseGrades } from '@/domain/grades';
import { transaction } from '@/db/connection';
import { lockCohort, readOfferings, writeGrades, type CohortStatus } from '@/db/submissions';

export async function readRegistrationForm() {
  const db = database();
  const { rows: [cohort] } = await db.query<{ status: CohortStatus }>('SELECT status FROM cohort WHERE id = 1');
  if (!cohort) throw new Error('Cohort has not been seeded.');
  return { status: cohort.status, modules: cohort.status === 'Open' ? groupModules(await readOfferings(db)) : [] };
}

async function eligible(index: string) {
  const result = await database().query(`
    SELECT 1 FROM roster_entries r WHERE r.index_number = $1
      AND NOT EXISTS (SELECT 1 FROM accounts a WHERE a.student_index = r.index_number)
  `, [index]);
  return result.rowCount === 1;
}

export async function registerStudent(form: FormData) {
  try {
    if (await getCurrentAccount()) return submissionError('FORBIDDEN');
    const configured = process.env.REGISTRATION_RATE_LIMIT ?? '240';
    const limit = Number(configured);
    if (!/^\d+$/.test(configured) || !Number.isInteger(limit) || limit < 1 || limit > 2147483647) throw new Error('Invalid registration rate limit.');
    if (!await admitCredentialAttempt('registration', await headers(), limit)) return submissionError('RATE_LIMITED');

    const rawName = form.get('name');
    const rawIndex = form.get('indexNumber');
    const password = form.get('password');
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    const index = typeof rawIndex === 'string' ? rawIndex.trim() : '';
    const { status, modules } = await readRegistrationForm();
    if (status !== 'Open') return submissionError('SUBMISSIONS_CLOSED');

    const grades = parseGrades(form, modules);
    const errors = grades.fieldErrors;
    if (!name || name.includes('\0')) errors.name = 'Enter your name.';
    if (!index) errors.indexNumber = 'Enter your index number.';
    else if (!/^[0-9]{6}[A-Za-z]$/.test(index)) errors.indexNumber = 'Enter an index number with six digits followed by a letter.';
    if (!validPassword(password)) errors.password = password ? 'Enter a password with 8 to 128 characters.' : 'Enter a password.';
    if (!grades.valid || Object.keys(errors).length || !validPassword(password)) return submissionError('INVALID_INPUT', errors);

    const normalized = index.toUpperCase();
    if (!await eligible(normalized)) return submissionError('REGISTRATION_UNAVAILABLE');
    const hash = await hashPassword(password);
    return await transaction(database(), async (client) => {
      if (await lockCohort(client) !== 'Open') return submissionError('SUBMISSIONS_CLOSED');
      const inserted = await client.query(`
        INSERT INTO accounts (login_identifier, student_index, display_name, password_hash)
        SELECT index_number, index_number, $2, $3 FROM roster_entries WHERE index_number = $1
        ON CONFLICT DO NOTHING RETURNING id
      `, [normalized, name, hash]);
      if (!inserted.rowCount) return submissionError('REGISTRATION_UNAVAILABLE');
      await writeGrades(client, normalized, grades.entries);
      return null;
    });
  } catch {
    logSubmissionFailure('register-student');
    return submissionError('INTERNAL_ERROR');
  }
}
