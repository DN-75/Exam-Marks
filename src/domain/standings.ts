import type { Grade, Offering } from './grades.ts';
import { averageGpa, calculateGpas, weightedGpa, type Gpa } from './gpa.ts';

export const streamNames = {
  DSE: 'Data Science & Engineering (DSE)',
  'Cyber Security': 'Cyber Security',
  ICE: 'Integrated Computer Engineering (ICE)',
  Main: 'Main',
} as const;
export type Stream = keyof typeof streamNames;
export type Specialist = Exclude<Stream, 'Main'>;
export const streamSlugs = { dse: 'DSE', 'cyber-security': 'Cyber Security', ice: 'ICE', main: 'Main' } as const;
export type StreamCriterion = 'selection_gpa' | 'cgpa_3';
export const capacities: Record<Specialist, number> = { DSE: 72, 'Cyber Security': 16, ICE: 25 };
export type PendingReason = 'cutoff_tie' | 'selection_gpa_unavailable';
export type Placement = { stream: Stream; pendingReason: null } | { stream: null; pendingReason: PendingReason };

export const metricLabels = {
  sgpa_1: 'Semester 1 GPA', sgpa_2: 'Semester 2 GPA', sgpa_3: 'Semester 3 GPA', cgpa_3: 'Current GPA (CGPA)',
} as const;
export type Metric = keyof typeof metricLabels;
export type Scores = Record<Metric, Gpa | null>;
export type Applicant = { index: string; preference: Stream | null; selection: Gpa | null };

export function isStream(value: unknown): value is Stream {
  return typeof value === 'string' && Object.hasOwn(streamNames, value);
}

export function parseMetric(value: unknown): Metric {
  return typeof value === 'string' && Object.hasOwn(metricLabels, value) ? value as Metric : 'cgpa_3';
}

export function compareGpa(left: Gpa, right: Gpa) {
  const delta = left.numerator * right.denominator - right.numerator * left.denominator;
  return delta > 0n ? 1 : delta < 0n ? -1 : 0;
}

export function rankScores<T>(entries: readonly T[], score: (entry: T) => Gpa | null) {
  const sorted = entries.map((entry) => ({ entry, gpa: score(entry) })).sort((a, b) => {
    if (!a.gpa) return b.gpa ? 1 : 0;
    return b.gpa ? compareGpa(b.gpa, a.gpa) : -1;
  });
  let prior: Gpa | null = null;
  let rank = 0;
  return sorted.map(({ entry, gpa }, index) => {
    if (!gpa) return { entry, gpa, rank: null };
    if (!prior || compareGpa(gpa, prior) !== 0) rank = index + 1;
    prior = gpa;
    return { entry, gpa, rank };
  });
}

export function calculateSelectionGpa(
  stream: Specialist,
  offerings: Offering[],
  grades: ReadonlyMap<string, Grade | null>,
  semesters: readonly (Gpa | null)[],
): Gpa | null {
  if (stream === 'DSE') return averageGpa(semesters.slice(0, 2));
  const firstSemester = stream === 'ICE' ? 2 : 1;
  return weightedGpa(offerings.filter(({ code, semester }) => code.startsWith('CS') && semester >= firstSemester), grades);
}

export function computeScores(offerings: Offering[], grades: ReadonlyMap<string, Grade | null>, preference: Stream | null) {
  const { semesters, current } = calculateGpas(offerings, grades);
  const scores: Scores = { sgpa_1: semesters[0], sgpa_2: semesters[1], sgpa_3: semesters[2], cgpa_3: current };
  const selection = preference && preference !== 'Main' ? calculateSelectionGpa(preference, offerings, grades, semesters) : null;
  return { scores, selection };
}

export function allocatePlacements(applicants: readonly Applicant[]) {
  const placements = new Map<string, Placement>();
  for (const student of applicants) placements.set(student.index, { stream: 'Main', pendingReason: null });
  for (const [stream, capacity] of Object.entries(capacities) as [Specialist, number][]) {
    const requests = applicants.filter(({ preference }) => preference === stream);
    if (requests.length <= capacity) {
      for (const student of requests) placements.set(student.index, { stream, pendingReason: null });
      continue;
    }
    const ranked = rankScores(requests, ({ selection }) => selection);
    const cutoff = ranked[capacity - 1];
    const next = ranked[capacity];
    const tiedRank = cutoff.rank !== null && cutoff.rank === next.rank ? cutoff.rank : null;
    for (const { entry, rank } of ranked) {
      if (rank === null) placements.set(entry.index, { stream: null, pendingReason: 'selection_gpa_unavailable' });
      else if (rank === tiedRank) placements.set(entry.index, { stream: null, pendingReason: 'cutoff_tie' });
      else if (rank <= capacity) placements.set(entry.index, { stream, pendingReason: null });
    }
  }
  return placements;
}
