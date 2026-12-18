import 'server-only';
import type { PoolClient } from 'pg';
import { transaction } from '@/db/connection';
import type { CohortStatus } from '@/db/submissions';
import { readinessKeys, type Readiness, type Transition } from '@/domain/lifecycle';
import { getCurrentAccount } from './account';
import { database } from './database';
import { writePublication } from './publication';
import { logSubmissionFailure, submissionError } from './submission-errors';

export async function readReadiness(client: PoolClient) {
  const { rows: [counts] } = await client.query<Readiness>(`
    SELECT (SELECT count(*)::int FROM roster_entries) AS "rosterSize",
      (SELECT count(*)::int FROM accounts WHERE student_index IS NOT NULL) AS "registeredStudents",
      (SELECT count(*)::int FROM accounts a WHERE a.student_index IS NOT NULL AND NOT EXISTS
        (SELECT 1 FROM stream_preferences p WHERE p.student_index = a.student_index)) AS "missingPreferenceStudents",
      (SELECT count(*)::int FROM student_grades WHERE grade IS NULL) AS "awaitingResultEntries"
  `);
  return counts;
}

function readInteger(form: FormData, key: string, minimum: number) {
  const entries = form.getAll(key);
  const value = entries[0];
  if (entries.length !== 1 || typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const integer = Number(value);
  return Number.isSafeInteger(integer) && integer >= minimum && integer <= 2147483647 ? integer : null;
}

export async function transitionCohort(operation: Transition, form: FormData) {
  try {
    const account = await getCurrentAccount();
    if (!account) return submissionError('AUTH_REQUIRED');
    if (!account.isAdmin) return submissionError('FORBIDDEN');
    const revision = readInteger(form, 'statusRevision', 1);
    const reviewed = operation === 'close' ? readinessKeys.map((key) => readInteger(form, key, 0)) : [];
    if (revision === null || reviewed.includes(null)) return submissionError('INVALID_INPUT');

    return await transaction(database(), async (client) => {
      const { rows: [cohort] } = await client.query<{ status: CohortStatus; status_revision: number }>(
        'SELECT status, status_revision FROM cohort WHERE id = 1 FOR UPDATE',
      );
      const admin = await client.query('SELECT id FROM accounts WHERE id = $1 AND is_admin FOR SHARE', [account.id]);
      if (!admin.rowCount) return submissionError('FORBIDDEN');
      if (cohort?.status !== (operation === 'close' ? 'Open' : 'Closed') || cohort.status_revision !== revision) {
        return submissionError('STATE_CONFLICT');
      }
      if (operation === 'close') {
        const counts = await readReadiness(client);
        if (readinessKeys.some((key, index) => counts[key] !== reviewed[index])) return submissionError('READINESS_CHANGED');
      }

      const status = { close: 'Closed', reopen: 'Open', publish: 'Published' } as const;
      const publishedAt = operation === 'publish' ? await writePublication(client, account.id) : null;
      const { rows: [updated] } = await client.query<{ status: CohortStatus; status_revision: number; closed_at: Date | null }>(`
        UPDATE cohort SET status = $1, status_revision = status_revision + 1,
          closed_at = CASE $1::cohort_status WHEN 'Closed' THEN statement_timestamp() WHEN 'Open' THEN NULL ELSE closed_at END
        WHERE id = 1 RETURNING status, status_revision, closed_at
      `, [status[operation]]);
      return { status: updated.status, statusRevision: updated.status_revision, closedAt: updated.closed_at?.toISOString() ?? null, publishedAt };
    });
  } catch {
    logSubmissionFailure(operation);
    const error = submissionError('INTERNAL_ERROR');
    return operation === 'publish' ? { ...error, message: 'We couldn’t publish the final rankings. Try again.' } : error;
  }
}
