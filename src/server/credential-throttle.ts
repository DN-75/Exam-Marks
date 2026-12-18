import 'server-only';
import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { database } from './database';

export async function admitCredentialAttempt(scope: 'sign-in' | 'registration', headers: Headers, limit: number) {
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error('AUTH_SECRET is required.');
  const forwarded = headers.get('x-vercel-forwarded-for')?.trim() ?? '';
  const source = process.env.VERCEL === '1' && isIP(forwarded) ? forwarded : 'local-or-unspecified';
  const key = createHmac('sha256', secret).update(`${scope}:${source}`).digest('hex');

  const result = await database().query(`
    WITH expired AS (
      SELECT bucket_key FROM credential_rate_limits
      WHERE expires_at <= statement_timestamp() AND bucket_key <> $1
      ORDER BY expires_at LIMIT 20 FOR UPDATE SKIP LOCKED
    ), cleanup AS (
      DELETE FROM credential_rate_limits USING expired
      WHERE credential_rate_limits.bucket_key = expired.bucket_key
    )
    INSERT INTO credential_rate_limits (bucket_key, attempt_count, expires_at)
    VALUES ($1, 1, statement_timestamp() + interval '5 minutes')
    ON CONFLICT (bucket_key) DO UPDATE SET
      attempt_count = CASE
        WHEN credential_rate_limits.expires_at <= statement_timestamp() THEN 1
        ELSE credential_rate_limits.attempt_count + 1 END,
      expires_at = CASE
        WHEN credential_rate_limits.expires_at <= statement_timestamp() THEN EXCLUDED.expires_at
        ELSE credential_rate_limits.expires_at END
    WHERE credential_rate_limits.expires_at <= statement_timestamp()
      OR credential_rate_limits.attempt_count < $2
    RETURNING attempt_count
  `, [key, limit]);
  return result.rowCount === 1;
}
