import { provisionInitialAdmin } from '../src/db/initial-admin.ts';
import { normalizeLoginIdentifier, studentIndexPattern } from '../src/domain/credentials.ts';
import { hashPassword } from '../src/server/password.ts';
import { requireEnvironment, runOperator } from './operator.ts';

await runOperator(async (client) => {
  const login = normalizeLoginIdentifier(requireEnvironment('INITIAL_ADMIN_LOGIN'));
  if (!login || studentIndexPattern.test(login)) throw new Error('Use an admin login outside the student index format.');
  const name = requireEnvironment('INITIAL_ADMIN_NAME').trim();
  if (!name || name.includes('\0')) throw new Error('Enter an initial admin display name.');
  const hash = await hashPassword(requireEnvironment('INITIAL_ADMIN_PASSWORD'));
  return await provisionInitialAdmin(client, login, name, hash)
    ? 'Created the initial admin.' : 'The initial admin already exists.';
});
