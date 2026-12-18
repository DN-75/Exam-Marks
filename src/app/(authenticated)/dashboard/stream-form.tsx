'use client';

import { useActionState, useState } from 'react';
import { streamNames, type Stream } from '@/domain/standings';
import { saveStreamAction } from './actions';

export function StreamForm({ preference }: { preference: Stream | null }) {
  const [value, setValue] = useState<string>(preference ?? '');
  const [state, submit, pending] = useActionState(saveStreamAction, null);
  return (
    <form action={submit} onReset={(event) => event.preventDefault()} className="space-y-3">
      {state && <p role="alert" className="rounded-control bg-danger-surface p-3 text-sm text-danger">
        {state.fieldErrors?.stream ?? state.message}
      </p>}
      <label className="block text-sm font-medium" htmlFor="preference">Choose a stream. You can change your choice until submissions close.</label>
      <select className="form-control" id="preference" name="stream" value={value} onChange={(event) => setValue(event.target.value)}
        aria-invalid={state?.fieldErrors?.stream ? true : undefined}>
        <option value="">Select a stream</option>
        {Object.entries(streamNames).map(([key, text]) => <option value={key} key={key}>{text}</option>)}
      </select>
      <button className="button-primary w-full" disabled={pending || state?.code === 'SUBMISSIONS_CLOSED'}>
        {pending ? 'Saving your stream choice…' : 'Save stream choice'}
      </button>
    </form>
  );
}
