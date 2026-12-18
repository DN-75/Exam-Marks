import type { ReactNode } from 'react';
import { AuthenticatedShell } from '@/components/authenticated-shell';
import type { NavigationLink } from '@/components/shell-navigation';
import { requireAccount } from '@/server/account';
import { signOut } from '@/server/auth';

export default async function Layout({ children }: Readonly<{ children: ReactNode }>) {
  const account = await requireAccount();
  const links: NavigationLink[] = [];
  if (account.studentIndex) links.push({ href: '/dashboard', label: 'Dashboard' }, { href: '/rankings', label: 'Rankings' });
  if (account.isAdmin) links.push({ href: '/admin', label: 'Admin' });

  async function endSession() {
    'use server';
    await signOut({ redirectTo: '/sign-in' });
  }

  return (
    <AuthenticatedShell links={links} signOut={
      <form action={endSession}>
        <button className="block min-h-11 w-full px-3 text-left font-medium hover:text-accent" type="submit">Sign out</button>
      </form>
    }>
      {children}
    </AuthenticatedShell>
  );
}
