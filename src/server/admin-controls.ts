import 'server-only';
import { transaction } from '@/db/connection';
import { getCurrentAccount } from './account';
import { database } from './database';
import { logSubmissionFailure, submissionError } from './submission-errors';
import type { CohortStatus } from '@/db/submissions';
import type { PublicationPreview } from '@/domain/lifecycle';
import { readReadiness } from './cohort-lifecycle';
import { loadStandings } from './live-standings';
import { summarizePublication } from './publication';

type AdminControls = { status: CohortStatus; statusRevision: number; closedAt: Date | null; publishedAt: Date | null; showNames: boolean; showIndexNumbers: boolean };

export async function readAdminControls() {
  const account = await getCurrentAccount();
  if (!account?.isAdmin) return null;
  return transaction(database(), async (client) => {
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const { rows: [controls] } = await client.query<AdminControls>(`
      SELECT status, status_revision AS "statusRevision", closed_at AS "closedAt", s.published_at AS "publishedAt",
        show_names AS "showNames", show_index_numbers AS "showIndexNumbers"
      FROM cohort LEFT JOIN published_snapshots s ON s.cohort_id = cohort.id
      WHERE cohort.id = 1 AND EXISTS (SELECT 1 FROM accounts WHERE id = $1 AND is_admin)
    `, [account.id]);
    if (!controls) return null;
    let preview: PublicationPreview | null = null;
    if (controls.status === 'Closed') {
      await client.query('SAVEPOINT preview');
      try {
        preview = summarizePublication(await loadStandings(client));
      } catch {
        await client.query('ROLLBACK TO SAVEPOINT preview');
        logSubmissionFailure('read-publication-preview');
      }
      await client.query('RELEASE SAVEPOINT preview');
    }
    return {
      ...controls, closedAt: controls.closedAt?.toISOString() ?? null,
      publishedAt: controls.publishedAt?.toISOString() ?? null,
      readiness: controls.status === 'Open' ? await readReadiness(client) : null, preview,
    };
  });
}

export async function saveRankVisibility(showNames: unknown, showIndexNumbers: unknown) {
  try {
    const account = await getCurrentAccount();
    if (!account) return submissionError('AUTH_REQUIRED');
    if (!account.isAdmin) return submissionError('FORBIDDEN');
    if (typeof showNames !== 'boolean' || typeof showIndexNumbers !== 'boolean') return submissionError('INVALID_INPUT');
    const result = await database().query(`
      UPDATE cohort SET show_names = $1, show_index_numbers = $2
      WHERE id = 1 AND EXISTS (SELECT 1 FROM accounts WHERE id = $3 AND is_admin)
    `, [showNames, showIndexNumbers, account.id]);
    return result.rowCount ? null : submissionError('FORBIDDEN');
  } catch {
    logSubmissionFailure('save-rank-visibility');
    return submissionError('INTERNAL_ERROR');
  }
}

export async function promoteStudent(input: unknown) {
  try {
    const account = await getCurrentAccount();
    if (!account) return submissionError('AUTH_REQUIRED');
    if (!account.isAdmin) return submissionError('FORBIDDEN');
    const index = typeof input === 'string' ? input.trim() : '';
    if (!index || !/^[0-9]{6}[A-Za-z]$/.test(index)) return submissionError('INVALID_INPUT', {
      indexNumber: index ? 'Enter an index number with six digits followed by a letter.' : 'Enter your index number.',
    });

    const indexNumber = index.toUpperCase();
    return await transaction(database(), async (client) => {
      const actor = await client.query('SELECT id FROM accounts WHERE id = $1 AND is_admin', [account.id]);
      if (!actor.rowCount) return submissionError('FORBIDDEN');
      const { rows: [target] } = await client.query<{ is_admin: boolean }>(`
        SELECT is_admin FROM accounts WHERE student_index = $1 FOR UPDATE
      `, [indexNumber]);
      if (!target) return submissionError('ACCOUNT_NOT_FOUND');
      if (!target.is_admin) await client.query('UPDATE accounts SET is_admin = true WHERE student_index = $1', [indexNumber]);
      return { indexNumber, alreadyAdmin: target.is_admin };
    });
  } catch {
    logSubmissionFailure('promote-student');
    return submissionError('INTERNAL_ERROR');
  }
}
