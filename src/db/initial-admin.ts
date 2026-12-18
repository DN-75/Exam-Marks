import type { PoolClient } from 'pg';

export async function provisionInitialAdmin(client: PoolClient, login: string, name: string, hash: string) {
  const created = await client.query(`
    INSERT INTO accounts (login_identifier, display_name, password_hash, is_admin)
    VALUES ($1, $2, $3, true) ON CONFLICT ( (true) ) WHERE student_index IS NULL DO NOTHING
    RETURNING id
  `, [login, name, hash]);
  if (created.rowCount === 1) return true;

  const { rows: [existing] } = await client.query<{ login_identifier: string }>(`
    SELECT login_identifier FROM accounts WHERE student_index IS NULL
  `);
  if (existing?.login_identifier !== login) throw new Error('An initial admin with a different login already exists.');
  return false;
}
