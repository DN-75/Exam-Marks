'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { GradeFields } from '@/components/grade-fields';
import { awaitingOption, type Grade, type Module } from '@/domain/grades';
import { saveGradeAction } from './actions';

export function GradeEditor({ modules, grades, revision }: {
  modules: Module[];
  grades: Record<string, Grade | null>;
  revision: number;
}) {
  const [state, action, pending] = useActionState(saveGradeAction, null);
  const [values, setValues] = useState(() => Object.fromEntries(
    Object.entries(grades).map(([code, grade]) => [code, grade ?? awaitingOption]),
  ));
  const form = useRef<HTMLFormElement>(null);
  const summary = useRef<HTMLParagraphElement>(null);
  const stale = state?.code === 'GRADE_FORM_STALE';

  useEffect(() => {
    if (state) (form.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? summary.current)?.focus();
  }, [state]);

  return (
    <form action={action} ref={form} onReset={(event) => event.preventDefault()} className="space-y-5">
      <input type="hidden" name="gradeRevision" value={revision} />
      {state && <p ref={summary} role="alert" tabIndex={-1} className="rounded-control bg-danger-surface p-3 text-sm text-danger">{state.message}</p>}
      {stale && <button type="button" className="button-secondary" onClick={() => window.location.reload()}>Reload saved grades</button>}
      <GradeFields modules={modules} values={values} errors={state?.fieldErrors}
        onChange={(code, value) => setValues((previous) => ({ ...previous, [code]: value }))} />
      <button type="submit" className="button-primary" disabled={pending || stale || state?.code === 'SUBMISSIONS_CLOSED'}>
        {pending ? 'Saving grades…' : 'Save grades'}
      </button>
    </form>
  );
}
