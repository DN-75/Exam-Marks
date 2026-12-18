import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { auth } from './auth';
import { database } from './database';

export type CurrentAccount = {
  id: string;
  studentIndex: string | null;
  isAdmin: boolean;
};

export const getCurrentAccount = cache(async (): Promise<CurrentAccount | null> => {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  const { rows: [account] } = await database().query<CurrentAccount>(`
    SELECT id, student_index AS "studentIndex", is_admin AS "isAdmin" FROM accounts WHERE id = $1
  `, [id]);
  return account ?? null;
});

export function startPage(account: CurrentAccount | null) {
  if (!account) return '/sign-in';
  return account.studentIndex ? '/dashboard' : '/admin';
}

export async function requireAccount() {
  const account = await getCurrentAccount();
  if (!account) redirect('/sign-in');
  return account;
}
