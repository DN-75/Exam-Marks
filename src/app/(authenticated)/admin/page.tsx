import { AccessDenied } from '@/components/access-denied';
import { requireAccount } from '@/server/account';
import { readAdminControls } from '@/server/admin-controls';
import { logSubmissionFailure } from '@/server/submission-errors';
import { PromotionForm, VisibilityForm } from './forms';
import { LifecycleControls } from './lifecycle-controls';

export const metadata = { title: 'Admin' };

export default async function AdminPage() {
  const account = await requireAccount();
  if (!account.isAdmin) return <AccessDenied account={account} />;

  const controls = await readAdminControls().catch(() => {
    logSubmissionFailure('read-admin-controls');
    return null;
  });
  return <div className="space-y-6">
    <h1 className="border-b border-rule pb-4">Admin</h1>
    {!controls ? <section className="space-y-4">
      <p role="alert">We couldn’t load admin controls. Try again.</p>
      <form action="/admin"><button className="button-secondary">Try again</button></form>
    </section> : <>
      <section className="grid gap-4 border-b border-rule pb-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8">
        <div className="space-y-2"><h2>Rank list visibility</h2>
          <p className="max-w-[45ch] text-sm text-secondary">These settings apply to the cohort rankings and all stream rankings.</p>
        </div>
        <VisibilityForm showNames={controls.showNames} showIndexNumbers={controls.showIndexNumbers} />
      </section>
      <section className="grid gap-4 border-b border-rule pb-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8">
        <h2>Submissions and publication</h2>
        <LifecycleControls status={controls.status} statusRevision={controls.statusRevision}
          closedAt={controls.closedAt} publishedAt={controls.publishedAt} readiness={controls.readiness} preview={controls.preview} />
      </section>
      <section className="grid gap-4 pb-6 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-8">
        <div className="space-y-2"><h2>Grant admin access</h2>
          <p className="max-w-[45ch] text-sm text-secondary">Admins can close or reopen submissions, publish rankings, change rank list visibility, and grant admin access to other students.</p>
        </div>
        <PromotionForm />
      </section>
    </>}
  </div>;
}
