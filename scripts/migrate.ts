import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { runOperator } from './operator.ts';

await runOperator(async (client) => {
  const directory = new URL('../db/migrations/', import.meta.url);
  const files = (await readdir(directory)).filter((file) => /^\d{3}_[a-z_]+\.sql$/.test(file)).sort();

  await client.query('SELECT pg_advisory_xact_lock(384124, 1)');
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name text PRIMARY KEY,
    checksum text NOT NULL,
    applied_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`);
  const { rows } = await client.query<{ name: string; checksum: string }>('SELECT name, checksum FROM schema_migrations');
  const applied = new Map(rows.map(({ name, checksum }) => [name, checksum]));
  if (rows.some(({ name }) => !files.includes(name))) throw new Error('An applied migration file is missing.');

  let added = 0;
  for (const file of files) {
    const sql = (await readFile(new URL(file, directory), 'utf8')).replace(/\r\n/g, '\n');
    const checksum = createHash('sha256').update(sql).digest('hex');
    if (applied.has(file)) {
      if (applied.get(file) !== checksum) throw new Error(`Applied migration ${file} has changed.`);
      continue;
    }
    await client.query(sql);
    await client.query('INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)', [file, checksum]);
    added++;
  }
  return `Applied ${added} migration(s).`;
});
