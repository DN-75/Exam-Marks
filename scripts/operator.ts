import type { PoolClient } from 'pg';
import { createDatabase, transaction } from '../src/db/connection.ts';

export function requireEnvironment(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Set ${name} before running this command.`);
  return value;
}

export async function runOperator(run: (client: PoolClient) => Promise<string>) {
  try {
    const pool = createDatabase(requireEnvironment('OPERATOR_DATABASE_URL'));
    try {
      console.log(await transaction(pool, run));
    } finally {
      await pool.end();
    }
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Operator command failed.');
    process.exitCode = 1;
  }
}
