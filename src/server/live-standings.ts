import 'server-only';
import type { PoolClient } from 'pg';
import { allocatePlacements, computeScores, rankScores, type Metric, type Stream, type StreamCriterion } from '@/domain/standings';
import type { Grade, Offering } from '@/domain/grades';
import { readOfferings } from '@/db/submissions';

export async function loadStandings(client: PoolClient, offerings?: Offering[], showNames = false) {
  const catalog = offerings ?? await readOfferings(client);
  const { rows } = await client.query<{ index: string; name: string | null; preference: Stream | null; grades: Record<string, Grade | null> }>(`
    SELECT a.student_index AS index, CASE WHEN $1 THEN a.display_name END AS name, p.stream AS preference,
      coalesce(g.entries, '{}'::jsonb) AS grades
    FROM accounts a
    LEFT JOIN stream_preferences p ON p.student_index = a.student_index
    LEFT JOIN LATERAL (
      SELECT jsonb_object_agg(module_code, grade) AS entries
      FROM student_grades WHERE student_index = a.student_index
    ) g ON true
    WHERE a.student_index IS NOT NULL ORDER BY a.student_index
  `, [showNames]);
  const students = rows.map(({ grades, ...student }) => ({
    ...student, ...computeScores(catalog, new Map(Object.entries(grades)), student.preference),
  }));
  const placements = allocatePlacements(students);
  return {
    students,
    placements,
    rank: (metric: Metric) => rankScores(students, ({ scores }) => scores[metric]),
    rankStream: (stream: Stream, criterion: StreamCriterion) => {
      const assigned = students.filter(({ index }) => placements.get(index)?.stream === stream);
      return rankScores(assigned, ({ scores, selection }) => criterion === 'selection_gpa' && stream !== 'Main'
        ? selection : scores.cgpa_3);
    },
  };
}
