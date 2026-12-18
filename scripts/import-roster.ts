import { readFile } from 'node:fs/promises';
import { normalizeRosterIndex } from '../src/domain/credentials.ts';
import { runOperator } from './operator.ts';

await runOperator(async (client) => {
  const file = process.argv[2];
  if (!file || process.argv.length !== 3) throw new Error('Supply a text file with one approved index per line.');

  const lines = (await readFile(file, 'utf8')).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const indices = new Set<string>();
  for (const line of lines) {
    const index = normalizeRosterIndex(line);
    if (!index || indices.has(index)) throw new Error('The roster has an invalid or duplicate index number.');
    indices.add(index);
  }
  if (indices.size !== 200) throw new Error('The approved roster must have exactly 200 distinct index numbers.');

  const { rows: [cohort] } = await client.query<{ status: string }>('SELECT status FROM cohort WHERE id = 1 FOR UPDATE');
  if (cohort?.status !== 'Setup') throw new Error('The roster can only be imported while the cohort is in Setup.');

  const { rows: [existing] } = await client.query<{ unapproved: boolean }>(`
    SELECT EXISTS (SELECT 1 FROM roster_entries WHERE index_number <> ALL($1::text[])) AS unapproved
  `, [[...indices]]);
  if (existing.unapproved) throw new Error('The existing roster contains index numbers absent from this import.');

  await client.query(`
    INSERT INTO roster_entries (index_number) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING
  `, [[...indices]]);
  return 'Approved roster contains 200 eligible index numbers.';
});
