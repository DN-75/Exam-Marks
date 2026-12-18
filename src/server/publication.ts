import 'server-only';
import type { PoolClient } from 'pg';
import { loadStandings } from './live-standings';
import { metricLabels, rankScores, streamNames, type Metric, type Placement, type Stream } from '@/domain/standings';
import type { PublicationPreview } from '@/domain/lifecycle';

type Standings = Awaited<ReturnType<typeof loadStandings>>;

function requirePlacement(standings: Standings, index: string): Placement {
  const placement = standings.placements.get(index);
  if (!placement) throw new Error('A student is missing from the allocation.');
  return placement;
}

export function summarizePublication(standings: Standings): PublicationPreview {
  const totals: PublicationPreview = {
    includedStudents: standings.students.length,
    assignedCounts: { DSE: 0, 'Cyber Security': 0, ICE: 0, Main: 0 },
    pendingCounts: { cutoff_tie: 0, selection_gpa_unavailable: 0 },
  };
  for (const { index } of standings.students) {
    const result = requirePlacement(standings, index);
    if (result.stream) totals.assignedCounts[result.stream]++;
    else totals.pendingCounts[result.pendingReason]++;
  }
  return totals;
}

export async function writePublication(client: PoolClient, adminId: string) {
  const standings = await loadStandings(client);
  const selectionRanks = new Map<string, number | null>();
  const cgpaRanks = new Map<string, number | null>();
  for (const stream of Object.keys(streamNames) as Stream[]) {
    const assigned = standings.students.filter(({ index }) => requirePlacement(standings, index).stream === stream);
    for (const { entry, rank } of rankScores(assigned, ({ scores }) => scores.cgpa_3)) cgpaRanks.set(entry.index, rank);
    if (stream !== 'Main') {
      for (const { entry, rank } of rankScores(assigned, ({ selection }) => selection)) selectionRanks.set(entry.index, rank);
    }
  }

  const results = standings.students.map(({ index, preference, selection, scores }) => {
    const placement = requirePlacement(standings, index);
    const cgpaRank = cgpaRanks.get(index) ?? null;
    if (cgpaRank !== null && (!placement.stream || !scores.cgpa_3)) throw new Error('Invalid stream CGPA rank.');
    return {
      student_index: index, preferred_stream: preference, assigned_stream: placement.stream, pending_reason: placement.pendingReason,
      selection_gpa_numerator: selection?.numerator.toString() ?? null,
      selection_gpa_denominator: selection?.denominator.toString() ?? null,
      stream_selection_rank: selectionRanks.get(index) ?? null, stream_cgpa_rank: cgpaRank,
    };
  });
  const metrics = (Object.keys(metricLabels) as Metric[]).flatMap((metric) => standings.rank(metric).map(({ entry, gpa, rank }) => ({
    student_index: entry.index, metric, cohort_rank: rank,
    gpa_numerator: gpa?.numerator.toString() ?? null, gpa_denominator: gpa?.denominator.toString() ?? null,
  })));

  const { rows: [snapshot] } = await client.query<{ published_at: Date }>(
    'INSERT INTO published_snapshots (cohort_id, published_by) VALUES (1, $1) RETURNING published_at', [adminId],
  );
  await client.query(`
    INSERT INTO published_results (cohort_id, student_index, preferred_stream, assigned_stream, pending_reason,
      selection_gpa_numerator, selection_gpa_denominator, stream_selection_rank, stream_cgpa_rank)
    SELECT 1, r.* FROM jsonb_to_recordset($1::jsonb) AS r(student_index text, preferred_stream stream,
      assigned_stream stream, pending_reason pending_reason, selection_gpa_numerator bigint,
      selection_gpa_denominator bigint, stream_selection_rank smallint, stream_cgpa_rank smallint)
  `, [JSON.stringify(results)]);
  await client.query(`
    INSERT INTO published_cohort_ranks (cohort_id, student_index, metric, cohort_rank, gpa_numerator, gpa_denominator)
    SELECT 1, r.* FROM jsonb_to_recordset($1::jsonb) AS r(student_index text, metric cohort_rank_metric,
      cohort_rank smallint, gpa_numerator bigint, gpa_denominator bigint)
  `, [JSON.stringify(metrics)]);
  return snapshot.published_at.toISOString();
}
