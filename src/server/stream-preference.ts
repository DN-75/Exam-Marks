import 'server-only';
import { transaction } from '@/db/connection';
import { lockCohort } from '@/db/submissions';
import { isStream } from '@/domain/standings';
import { getCurrentAccount } from './account';
import { database } from './database';
import { logSubmissionFailure, submissionError } from './submission-errors';

export async function saveStreamPreference(value: unknown) {
  try {
    const account = await getCurrentAccount();
    if (!account) return submissionError('AUTH_REQUIRED');
    if (!account.studentIndex) return submissionError('FORBIDDEN');
    if (!isStream(value)) return submissionError('INVALID_INPUT', { stream: 'Choose one stream.' });
    return await transaction(database(), async (client) => {
      if (await lockCohort(client) !== 'Open') return submissionError('SUBMISSIONS_CLOSED');
      const result = await client.query(`
        INSERT INTO stream_preferences (student_index, stream)
        SELECT student_index, $2 FROM accounts WHERE id = $1 AND student_index IS NOT NULL
        ON CONFLICT (student_index) DO UPDATE SET stream = EXCLUDED.stream, updated_at = statement_timestamp()
      `, [account.id, value]);
      return result.rowCount ? null : submissionError('FORBIDDEN');
    });
  } catch {
    logSubmissionFailure('save-stream-preference');
    return { ...submissionError('INTERNAL_ERROR'), message: 'We couldn’t save your stream choice. Try again.' };
  }
}
