import 'server-only';
import { randomUUID } from 'node:crypto';
import { transaction } from '@/db/connection';
import type { CohortStatus } from '@/db/submissions';
import { formatGpa } from '@/domain/gpa';
import type { Metric, Placement, Stream, StreamCriterion } from '@/domain/standings';
import { getCurrentAccount } from './account';
import { database } from './database';
import { loadStandings } from './live-standings';
import { formatStoredGpa, storedPlacement, type PublicationPlacement } from './published-results';

type RankIdentity = {
  key: string; isViewer: boolean; name?: string; indexNumber?: string;
  rank: number | null; gpa: string | null;
};
export type RankRow = RankIdentity & { placement: Placement };
export type StreamRankRow = RankIdentity & { selection: string | null };
export type StreamCounts = Partial<Record<Stream, number>>;

function countStreams(placements: Iterable<Placement>): StreamCounts {
  const counts: StreamCounts = {};
  for (const { stream } of placements) {
    if (stream) counts[stream] = (counts[stream] ?? 0) + 1;
  }
  return counts;
}

type Visibility = { showNames: boolean; showIndexNumbers: boolean };
type RankCohort = Visibility & { status: CohortStatus; publishedAt: Date | null };
const cohortQuery = `
  SELECT status, show_names AS "showNames", show_index_numbers AS "showIndexNumbers", s.published_at AS "publishedAt"
  FROM cohort LEFT JOIN published_snapshots s ON s.cohort_id = cohort.id WHERE cohort.id = 1
`;

export function projectRankIdentity(visibility: Visibility, index: string, name: string | null, viewer: string) {
  return {
    key: randomUUID(), isViewer: index === viewer,
    ...(visibility.showNames && name !== null ? { name } : {}),
    ...(visibility.showIndexNumbers ? { indexNumber: index } : {}),
  };
}

export async function readCohortRankings(metric: Metric) {
  const viewer = (await getCurrentAccount())?.studentIndex;
  if (!viewer) return null;
  return transaction(database(), async (client) => {
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const { rows: [cohort] } = await client.query<RankCohort>(cohortQuery);
    if (!cohort) throw new Error('Cohort has not been seeded.');
    const rows: RankRow[] = [];
    if (cohort.status === 'Open') {
      const standings = await loadStandings(client, undefined, cohort.showNames);
      for (const { entry, rank, gpa } of standings.rank(metric)) {
        const placement = standings.placements.get(entry.index);
        if (!placement) throw new Error('Allocation did not include every student.');
        rows.push({ ...projectRankIdentity(cohort, entry.index, entry.name, viewer), rank, gpa: formatGpa(gpa), placement });
      }
    }
    if (cohort.status === 'Published') {
      const { rows: saved } = await client.query<PublicationPlacement & {
        index: string; name: string | null; cohort_rank: number | null; gpa_numerator: string | null; gpa_denominator: string | null;
      }>(`
        SELECT r.student_index AS index, CASE WHEN $2 THEN a.display_name END AS name,
          r.assigned_stream, r.pending_reason, m.cohort_rank, m.gpa_numerator, m.gpa_denominator
        FROM published_results r JOIN published_cohort_ranks m USING (cohort_id, student_index)
        JOIN accounts a ON a.student_index = r.student_index
        WHERE r.cohort_id = 1 AND m.metric = $1
        ORDER BY m.cohort_rank NULLS LAST, r.student_index
      `, [metric, cohort.showNames]);
      for (const row of saved) rows.push({
        ...projectRankIdentity(cohort, row.index, row.name, viewer), rank: row.cohort_rank,
        gpa: formatStoredGpa(row.gpa_numerator, row.gpa_denominator), placement: storedPlacement(row),
      });
    }
    return {
      ...cohort, publishedAt: cohort.publishedAt?.toISOString() ?? null, rows, metric,
      streamCounts: countStreams(rows.map(({ placement }) => placement)),
    };
  });
}

export async function readStreamRankings(stream: Stream, requested: StreamCriterion) {
  const viewer = (await getCurrentAccount())?.studentIndex;
  if (!viewer) return null;
  return transaction(database(), async (client) => {
    await client.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const { rows: [cohort] } = await client.query<RankCohort>(cohortQuery);
    if (!cohort) throw new Error('Cohort has not been seeded.');
    const criterion = stream === 'Main' ? 'cgpa_3' : requested;
    let rows: StreamRankRow[] = [];
    let streamCounts: StreamCounts = {};
    if (cohort.status === 'Open') {
      const standings = await loadStandings(client, undefined, cohort.showNames);
      streamCounts = countStreams(standings.placements.values());
      rows = standings.rankStream(stream, criterion).map(({ entry, rank }) => ({
        ...projectRankIdentity(cohort, entry.index, entry.name, viewer), rank,
        gpa: formatGpa(entry.scores.cgpa_3),
        selection: stream === 'Main' ? null : formatGpa(entry.selection),
      }));
    }
    if (cohort.status === 'Published') {
      const { rows: saved } = await client.query<{
        index: string; name: string | null; rank: number | null; gpa_numerator: string | null; gpa_denominator: string | null;
        selection_gpa_numerator: string | null; selection_gpa_denominator: string | null;
      }>(`
        SELECT r.student_index AS index, CASE WHEN $2 THEN a.display_name END AS name,
          CASE WHEN $3 THEN r.stream_selection_rank ELSE r.stream_cgpa_rank END AS rank,
          m.gpa_numerator, m.gpa_denominator, r.selection_gpa_numerator, r.selection_gpa_denominator
        FROM published_results r JOIN published_cohort_ranks m USING (cohort_id, student_index)
        JOIN accounts a ON a.student_index = r.student_index
        WHERE r.cohort_id = 1 AND m.metric = 'cgpa_3' AND r.assigned_stream = $1
        ORDER BY rank NULLS LAST, r.student_index
      `, [stream, cohort.showNames, criterion === 'selection_gpa']);
      const totals = await client.query<{ stream: Stream; count: number }>(`
        SELECT assigned_stream AS stream, count(*)::int AS count
        FROM published_results WHERE cohort_id = 1 AND assigned_stream IS NOT NULL
        GROUP BY assigned_stream
      `);
      streamCounts = Object.fromEntries(totals.rows.map(({ stream, count }) => [stream, count]));
      rows = saved.map((row) => ({
        ...projectRankIdentity(cohort, row.index, row.name, viewer), rank: row.rank,
        gpa: formatStoredGpa(row.gpa_numerator, row.gpa_denominator),
        selection: formatStoredGpa(row.selection_gpa_numerator, row.selection_gpa_denominator),
      }));
    }
    return { ...cohort, publishedAt: cohort.publishedAt?.toISOString() ?? null, rows, criterion, streamCounts };
  });
}
