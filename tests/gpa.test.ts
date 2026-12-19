import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calculateGpas, calculateProvisionalGpas, formatGpa, weightedGpa } from '../src/domain/gpa.ts';
import type { Grade, Offering } from '../src/domain/grades.ts';

const offering = (code: string, semester: number, credits: number): Offering => ({ code, name: code, semester, credits });

test('weights credits, counts zero-point grades, and excludes N and W', () => {
  const offerings = [offering('A', 1, 3), offering('B', 1, 1), offering('C', 1, 3), offering('D', 1, 2)];
  const grades = new Map<string, Grade>([['A', 'A'], ['B', 'I-we'], ['C', 'N'], ['D', 'W']]);
  assert.equal(formatGpa(weightedGpa(offerings, grades)), '3.00');
  assert.equal(weightedGpa(offerings.slice(2), grades), null);
  grades.set('B', 'medical_absence');
  assert.equal(formatGpa(weightedGpa(offerings, grades)), '3.00');
  assert.throws(() => weightedGpa(offerings, new Map()), /missing/);
});

test('an unreleased shared result withholds both affected semesters and CGPA', () => {
  const offerings = [offering('SH', 1, 1), offering('SH', 2, 2), offering('S1', 1, 2), offering('S3', 3, 3)];
  const grades = new Map<string, Grade | null>([['SH', null], ['S1', 'B'], ['S3', 'A']]);
  let result = calculateGpas(offerings, grades);
  assert.deepEqual(result.semesters.map(formatGpa), [null, null, '4.00']);
  assert.equal(result.current, null);
  grades.set('SH', 'C');
  result = calculateGpas(offerings, grades);
  assert.deepEqual(result.semesters.map(formatGpa), ['2.67', '2.00', '4.00']);
  assert.equal(formatGpa(result.current), '2.89');
  assert.deepEqual(result.semesters[0], { numerator: 800n, denominator: 300n });
});

test('provisional GPAs skip awaiting results and average the semesters with included credits', () => {
  const offerings = [offering('SH', 1, 1), offering('SH', 2, 2), offering('S1', 1, 3), offering('S2', 2, 3), offering('S3', 3, 3)];
  const grades = new Map<string, Grade | null>([['SH', 'medical_absence'], ['S1', 'A'], ['S2', null], ['S3', 'N']]);
  const provisional = calculateProvisionalGpas(offerings, grades);
  assert.deepEqual(provisional.semesters.map(formatGpa), ['3.00', '0.00', null]);
  assert.equal(formatGpa(provisional.current), '1.50');
  assert.equal(calculateGpas(offerings, grades).current, null);
  assert.equal(calculateProvisionalGpas(offerings, new Map([...grades.keys()].map((code) => [code, null]))).current, null);
});

test('rounds exact values immediately below, at, and above a midpoint', () => {
  const values = [26649n, 26650n, 26651n].map((numerator) => formatGpa({ numerator, denominator: 10000n }));
  assert.deepEqual(values, ['2.66', '2.67', '2.67']);
});
