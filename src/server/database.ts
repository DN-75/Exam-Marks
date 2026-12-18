import 'server-only';
import { createDatabase } from '@/db/connection';

const connection = globalThis as typeof globalThis & { estimatorDatabase?: ReturnType<typeof createDatabase> };

export function database() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required.');
  connection.estimatorDatabase ??= createDatabase(url);
  return connection.estimatorDatabase;
}
