import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getCurrentAccount, startPage } from '@/server/account';

export default async function HomePage() {
  await connection();
  let account;
  try {
    account = await getCurrentAccount();
  } catch {
    console.error({ operation: 'resolve-start-page', outcome: 'failed', correlationId: randomUUID() });
    return (
      <main id="main-content" className="page-width space-y-4 py-10" tabIndex={-1}>
        <p role="alert">We couldn’t open your start page. Try again.</p>
        <form action="/">
          <button type="submit" className="button-secondary">Try again</button>
        </form>
      </main>
    );
  }
  redirect(startPage(account));
}
