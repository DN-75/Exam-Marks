import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatGpa, type Gpa } from '../src/domain/gpa.ts';
import { allocatePlacements, capacities, computeScores, rankScores, type Specialist } from '../src/domain/standings.ts';
import type { Grade, Offering } from '../src/domain/grades.ts';

const gpa = (hundredths: number): Gpa => ({ numerator: BigInt(hundredths), denominator: 100n });
const offerings: Offering[] = [
  { code: 'CS1', semester: 1, credits: 2, name: 'One' },
  { code: 'EL1', semester: 1, credits: 1, name: 'Shared language' },
  { code: 'EL1', semester: 2, credits: 1, name: 'Shared language' },
  { code: 'CS2', semester: 2, credits: 2, name: 'Shared communication' },
  { code: 'CS2', semester: 3, credits: 1, name: 'Shared communication' },
  { code: 'CS3', semester: 3, credits: 1, name: 'Three' },
];

test('each stream uses the approved semesters, weights and fallback', () => {
  const grades = new Map<string, Grade | null>([['CS1', 'A'], ['EL1', 'B'], ['CS2', 'C'], ['CS3', 'A']]);
  const selection = (stream: Specialist | 'Main') => formatGpa(computeScores(offerings, grades, stream).selection);
  assert.deepEqual([selection('DSE'), selection('Cyber Security'), selection('ICE'), selection('Main')], ['3.00', '3.00', '2.50', null]);
  grades.set('EL1', null);
  assert.deepEqual([selection('DSE'), selection('Cyber Security'), selection('ICE')], [null, '3.00', '2.50']);
  grades.set('EL1', 'B');
  grades.set('CS1', null);
  assert.deepEqual([selection('DSE'), selection('Cyber Security'), selection('ICE')], [null, null, '2.50']);
});

test('each stream capacity applies cutoff ties, unavailable results and Main fallback', () => {
  assert.deepEqual(capacities, { DSE: 72, 'Cyber Security': 16, ICE: 25 });
  for (const [stream, seats] of Object.entries(capacities) as [Specialist, number][]) {
    const top = Array.from({ length: seats - 1 }, (_, index) => ({ index: String(index), preference: stream, selection: gpa(390) }));
    const cutoff = { index: 'tie-1', preference: stream, selection: gpa(300) };
    const unknown = { index: 'no-score', preference: stream, selection: null };
    assert.equal(allocatePlacements([...top, unknown]).get(unknown.index)?.stream, stream);
    const placements = allocatePlacements([...top, cutoff, { ...cutoff, index: 'tie-2' }, unknown,
      { ...cutoff, index: 'below', selection: gpa(299) }, { index: 'default', preference: null, selection: null }]);
    assert.equal([...placements.values()].filter((p) => p.stream === stream).length, seats - 1);
    assert.equal(placements.get('tie-1')?.pendingReason, 'cutoff_tie');
    assert.equal(placements.get('tie-2')?.pendingReason, 'cutoff_tie');
    assert.equal(placements.get('no-score')?.pendingReason, 'selection_gpa_unavailable');
    assert.equal(placements.get('below')?.stream, 'Main');
    assert.equal(placements.get('default')?.stream, 'Main');
  }
});

test('identical displays retain different exact ranks and equal fractions share a place', () => {
  const a = { numerator: 33001n, denominator: 10000n };
  const b = { numerator: 33002n, denominator: 10000n };
  const rows = rankScores([a, b, { numerator: 66004n, denominator: 20000n }, null], (value) => value);
  assert.deepEqual(rows.map(({ rank }) => rank), [1, 1, 3, null]);
  assert.deepEqual(rows.map(({ gpa: value }) => formatGpa(value)), ['3.30', '3.30', '3.30', null]);
});
