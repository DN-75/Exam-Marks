import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentAccount, startPage } from '@/server/account';
import { readRegistrationForm } from '@/server/registration';
import { logSubmissionFailure } from '@/server/submission-errors';
import { RegisterForm } from './form';

export const metadata = { title: 'Create your account' };

export default async function RegisterPage() {
  const account = await getCurrentAccount();
  if (account) redirect(startPage(account));
  const data = await readRegistrationForm().catch(() => {
    logSubmissionFailure('read-registration');
    return null;
  });
  return (
    <div className="grid items-start gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:gap-10">
      <section className="space-y-4 border-t border-rule pt-6">
        <h1>Create your account</h1>
        {data?.status === 'Open' && <>
          <p>Enter your details and grades for Semesters 1–3. Use the grades on your results sheet.</p>
          <p className="border-y border-rule py-4 text-sm text-secondary">Signed-in classmates can see your GPA, rank and estimated or published placement. Your index number is shown by default. Admins choose whether names and index numbers appear. Only you can see your individual module results.</p>
          <p className="text-sm text-secondary">This estimator supports the standard Semester 1–3 modules. If your transcript uses a different module set, its results are outside this release.</p>
          <p className="text-sm text-secondary">If a module grade has yet to be released, select Awaiting result. You can enter the grade while submissions are open. Any complete GPA or rank that needs it will show as Unavailable. Your dashboard can show a provisional GPA from the grades you’ve entered.</p>
        </>}
        <p className="text-sm">Already have an account? <Link href="/sign-in" className="text-link inline-flex min-h-11 items-center">Sign in</Link></p>
      </section>
      {data?.status === 'Open' && <RegisterForm modules={data.modules} />}
      {data && data.status !== 'Open' && <p className="border-t border-rule pt-6" role="status">
        {data.status === 'Setup' ? 'Registration hasn’t opened yet. Check back later.' : 'Registration is closed. If you already have an account, you can sign in.'}
      </p>}
      {!data && <section className="space-y-3 border-t border-rule pt-6">
        <p role="alert">We couldn’t load the module list. Try again.</p>
        <form action="/register"><button className="button-secondary">Try again</button></form>
      </section>}
    </div>
  );
}
