import Link from 'next/link';
import { startPage, type CurrentAccount } from '@/server/account';

export function AccessDenied({ account }: { account: CurrentAccount }) {
  return (
    <section className="max-w-[65ch] space-y-4">
      <h1>You don’t have permission to access this page or make this change.</h1>
      <Link className="button-secondary" href={startPage(account)}>Back to your start page</Link>
    </section>
  );
}
