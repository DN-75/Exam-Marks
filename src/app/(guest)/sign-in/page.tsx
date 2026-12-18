import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCurrentAccount, startPage } from '@/server/account';
import { SignInForm } from './form';
import { signInMessage } from './messages';

export const metadata = { title: 'Sign in' };

export default async function SignInPage({ searchParams }: PageProps<'/sign-in'>) {
  const account = await getCurrentAccount();
  if (account) redirect(startPage(account));
  const { error, code, registered } = await searchParams;
  const message = error === 'CredentialsSignin' ? signInMessage(typeof code === 'string' ? code : undefined) : undefined;

  return (
    <section className="mx-auto w-full max-w-[420px] border-t border-rule pt-8">
      <h1>Sign in</h1>
      <p className="mt-3 text-secondary">Students sign in with their index number and password.</p>
      {registered === '1' && <p className="mt-4 rounded-control bg-success-surface p-3 text-sm text-success" role="status">Your account is ready. Sign in with your index number and password.</p>}
      <SignInForm initialMessage={message} />
      <p className="mt-3 text-sm">Need an account? <Link href="/register" className="text-link inline-flex min-h-11 items-center">Register</Link></p>
    </section>
  );
}
