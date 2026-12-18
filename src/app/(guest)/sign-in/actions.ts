'use server';

import { AuthError, CredentialsSignin } from 'next-auth';
import { normalizeLoginIdentifier, validPassword } from '@/domain/credentials';
import { signIn } from '@/server/auth';
import { getCurrentAccount, startPage } from '@/server/account';
import { redirect } from 'next/navigation';
import { signInMessage, type SignInState } from './messages';

export async function signInWithCredentials(_: SignInState, form: FormData): Promise<SignInState> {
  const account = await getCurrentAccount();
  if (account) redirect(startPage(account));

  const loginIdentifier = form.get('loginIdentifier');
  const password = form.get('password');
  try {
    await signIn('credentials', {
      loginIdentifier: typeof loginIdentifier === 'string' ? loginIdentifier : '',
      password: typeof password === 'string' ? password : '',
      redirectTo: '/',
    });
  } catch (error) {
    if (error instanceof CredentialsSignin) {
      const result: SignInState = { message: signInMessage(error.code) };
      if (error.code === 'invalid_input') {
        if (typeof loginIdentifier !== 'string' || !normalizeLoginIdentifier(loginIdentifier)) {
          result.loginError = 'Enter your index number or admin login.';
        }
        if (!validPassword(password)) {
          result.passwordError = password ? 'Enter a password with 8 to 128 characters.' : 'Enter your password.';
        }
      }
      return result;
    }
    if (error instanceof AuthError) return { message: signInMessage('internal_error') };
    throw error;
  }
  return { message: signInMessage('internal_error') };
}
