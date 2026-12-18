'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { GradeFields } from '@/components/grade-fields';
import type { Module } from '@/domain/grades';
import { registerAction } from './actions';

export function RegisterForm({ modules }: { modules: Module[] }) {
  const [error, action, pending] = useActionState(registerAction, null);
  const [name, setName] = useState('');
  const [index, setIndex] = useState('');
  const [grades, setGrades] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const password = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!error) return;
    if (password.current) password.current.value = '';
    (form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? summary.current)?.focus();
  }, [error]);

  const fields = error?.fieldErrors;
  return (
    <form action={action} ref={form} onReset={(event) => event.preventDefault()}
      className="min-w-0 space-y-8 rounded-panel border border-rule bg-surface p-4 sm:p-6">
      {error && <p ref={summary} tabIndex={-1} role="alert" className="rounded-control bg-danger-surface p-3 text-sm text-danger">{error.message}</p>}
      <div className="space-y-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium" htmlFor="name">Name</label>
          <input className="form-control" id="name" name="name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)}
            aria-invalid={fields?.name ? true : undefined} aria-describedby={fields?.name ? 'name-error' : undefined} />
          {fields?.name && <p id="name-error" className="text-sm text-danger">{fields.name}</p>}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium" htmlFor="index">Index number</label>
          <input className="form-control figures" id="index" name="indexNumber" autoComplete="username" spellCheck={false}
            value={index} onChange={(event) => setIndex(event.target.value)} aria-invalid={fields?.indexNumber ? true : undefined}
            aria-describedby={fields?.indexNumber ? 'index-help index-error' : 'index-help'} />
          <p id="index-help" className="text-sm text-muted">Enter six digits followed by a letter.</p>
          {fields?.indexNumber && <p id="index-error" className="text-sm text-danger">{fields.indexNumber}</p>}
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium" htmlFor="register-password">Password</label>
          <input ref={password} className="form-control" type="password" id="register-password" name="password" autoComplete="new-password"
            aria-invalid={fields?.password ? true : undefined} aria-describedby={fields?.password ? 'password-help register-password-error' : 'password-help'} />
          <p id="password-help" className="text-sm text-muted">Use 8 to 128 characters.</p>
          {fields?.password && <p id="register-password-error" className="text-sm text-danger">{fields.password}</p>}
        </div>
      </div>
      <div className="space-y-4">
        <h2>Grades for Semesters 1–3</h2>
        <GradeFields modules={modules} values={grades} errors={fields} onChange={(code, value) => setGrades((prev) => ({ ...prev, [code]: value }))} />
      </div>
      <button className="button-primary w-full sm:w-auto" type="submit" disabled={pending}>{pending ? 'Creating your account…' : 'Create account'}</button>
    </form>
  );
}
