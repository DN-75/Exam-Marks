import 'server-only';
import type { PoolClient } from 'pg';
import { formatGpa } from '@/domain/gpa';
import type { Metric, PendingReason, Placement, Stream } from '@/domain/standings';

export type PublicationPlacement = { assigned_stream: Stream | null; pending_reason: PendingReason | null };
export function storedPlacement(row: PublicationPlacement): Placement {
  if (row.assigned_stream) return { stream: row.assigned_stream, pendingReason: null };
  if (row.pending_reason) return { stream: null, pendingReason: row.pending_reason };
  throw new Error('Published result is missing its placement.');
}

export function formatStoredGpa(numerator: string | null, denominator: string | null) {
  return formatGpa(numerator === null || denominator === null ? null : {
    numerator: BigInt(numerator), denominator: BigInt(denominator),
  });
}

export async function readPublishedStudent(client: PoolClient, index: string) {
  const { rows } = await client.query<PublicationPlacement & {
    metric: Metric; gpa_numerator: string | null; gpa_denominator: string | null;
    cohort_rank: number | null; preferred_stream: Stream | null; published_at: Date;
  }>(`
    SELECT r.assigned_stream, r.pending_reason, r.preferred_stream, s.published_at,
      m.metric, m.gpa_numerator, m.gpa_denominator, m.cohort_rank
    FROM published_results r
    JOIN published_snapshots s USING (cohort_id)
    JOIN published_cohort_ranks m USING (cohort_id, student_index)
    WHERE r.cohort_id = 1 AND r.student_index = $1
  `, [index]);
  const first = rows[0];
  if (rows.length !== 4) throw new Error('The published grade metrics are incomplete.');
  const formatted = new Map(rows.map((row) => [row.metric, formatStoredGpa(row.gpa_numerator, row.gpa_denominator)]));
  return {
    current: formatted.get('cgpa_3') ?? null, semesters: (['sgpa_1', 'sgpa_2', 'sgpa_3'] as const).map((key) => formatted.get(key) ?? null),
    cohortRank: rows.find(({ metric }) => metric === 'cgpa_3')?.cohort_rank ?? null,
    placement: storedPlacement(first), preference: first.preferred_stream, publishedAt: first.published_at.toISOString(),
  };
}
