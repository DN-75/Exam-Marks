import { gradePoints, type Grade, type Offering } from './grades.ts';

export type Gpa = { numerator: bigint; denominator: bigint };

export function weightedGpa(offerings: Offering[], grades: ReadonlyMap<string, Grade | null>): Gpa | null {
  let credits = 0n;
  let points = 0n;
  for (const offering of offerings) {
    const grade = grades.get(offering.code);
    if (grade === undefined) throw new Error('A required grade entry is missing.');
    if (grade === null) return null;
    const gradeValue = gradePoints[grade];
    if (gradeValue === null) continue;
    credits += BigInt(offering.credits);
    points += BigInt(offering.credits) * BigInt(gradeValue);
  }
  return credits === 0n ? null : { numerator: points, denominator: credits * 100n };
}

export function averageGpa(gpas: readonly (Gpa | null)[]): Gpa | null {
  if (!gpas.length) return null;
  let sum = { numerator: 0n, denominator: 1n };
  for (const value of gpas) {
    if (value === null) return null;
    sum = {
      numerator: sum.numerator * value.denominator + value.numerator * sum.denominator,
      denominator: sum.denominator * value.denominator,
    };
  }
  return { numerator: sum.numerator, denominator: sum.denominator * BigInt(gpas.length) };
}

export function calculateGpas(offerings: Offering[], grades: ReadonlyMap<string, Grade | null>) {
  for (const { code } of offerings) if (!grades.has(code)) throw new Error('A required grade entry is missing.');
  const semesters = [1, 2, 3].map((semester) => weightedGpa(offerings.filter((row) => row.semester === semester), grades));
  return { semesters, current: averageGpa(semesters) };
}

export function calculateProvisionalGpas(offerings: Offering[], grades: ReadonlyMap<string, Grade | null>) {
  const { semesters } = calculateGpas(offerings.filter(({ code }) => grades.get(code) !== null), grades);
  return { semesters, current: averageGpa(semesters.filter((gpa) => gpa !== null)) };
}

export function formatGpa(gpa: Gpa | null): string | null {
  if (!gpa) return null;
  const rounded = (200n * gpa.numerator + gpa.denominator) / (2n * gpa.denominator);
  return `${rounded / 100n}.${String(rounded % 100n).padStart(2, '0')}`;
}
