'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { signInWithCredentials } from './actions';
import type { SignInState } from './messages';

export function SignInForm({ initialMessage }: { initialMessage?: string }) {
  const initialState: SignInState = initialMessage ? { message: initialMessage } : {};
  const [state, action, pending] = useActionState(signInWithCredentials, initialState);
  const [identifier, setIdentifier] = useState('');
  const login = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const error = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.loginError) login.current?.focus();
    else if (state.passwordError) password.current?.focus();
    else if (state.message) error.current?.focus();
  }, [state]);

  return (
    <form action={action} className="mt-6 space-y-5">
      {state.message && <p ref={error} role="alert" tabIndex={-1} className="rounded-control bg-danger-surface px-3 py-2 text-sm text-danger">{state.message}</p>}
      <div className="space-y-2">
        <label htmlFor="login-identifier" className="block text-sm font-medium">Index number or admin login</label>
        <input
          ref={login} className="form-control" id="login-identifier" name="loginIdentifier" autoComplete="username"
          autoCapitalize="none" spellCheck={false} value={identifier} onChange={(event) => setIdentifier(event.target.value)}
          aria-invalid={state.loginError ? true : undefined} aria-describedby={state.loginError ? 'login-error' : undefined}
        />
        {state.loginError && <p id="login-error" className="text-sm text-danger">{state.loginError}</p>}
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="block text-sm font-medium">Password</label>
        <input
          ref={password} className="form-control" id="password" name="password" type="password" autoComplete="current-password"
          aria-invalid={state.passwordError ? true : undefined} aria-describedby={state.passwordError ? 'password-error' : undefined}
        />
        {state.passwordError && <p id="password-error" className="text-sm text-danger">{state.passwordError}</p>}
      </div>
      <button className="button-primary w-full" type="submit" disabled={pending}>
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  );
}
