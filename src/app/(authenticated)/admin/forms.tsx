'use client';

import { useActionState, useState } from 'react';
import { promotionAction, visibilityAction, type AdminFormState } from './actions';

function Feedback({ state }: { state: AdminFormState | null }) {
  if (!state) return null;
  return <p role={state.error ? 'alert' : 'status'} className={`rounded-control p-3 text-sm ${state.error ? 'bg-danger-surface text-danger' : 'bg-success-surface text-success'}`}>
    {state.message}
  </p>;
}

export function VisibilityForm({ showNames, showIndexNumbers }: { showNames: boolean; showIndexNumbers: boolean }) {
  const [state, submit, pending] = useActionState(visibilityAction, null);
  const [names, setNames] = useState(showNames);
  const [indices, setIndices] = useState(showIndexNumbers);
  return <form action={submit} onReset={(event) => event.preventDefault()} className="space-y-4">
    <fieldset>
      <legend className="sr-only">Rank list visibility</legend>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-rule py-2">
        <input type="checkbox" name="showNames" value="true" checked={names} onChange={(event) => setNames(event.target.checked)} className="size-4 accent-accent" /> Show names
      </label>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-rule py-2">
        <input type="checkbox" name="showIndexNumbers" value="true" checked={indices} onChange={(event) => setIndices(event.target.checked)} className="size-4 accent-accent" /> Show index numbers
      </label>
    </fieldset>
    <button className="button-primary" disabled={pending}>{pending ? 'Saving visibility settings…' : 'Save visibility settings'}</button>
    <Feedback state={state} />
  </form>;
}

export function PromotionForm() {
  const [state, submit, pending] = useActionState(promotionAction, null);
  const [index, setIndex] = useState('');
  const fieldError = state?.error?.fieldErrors?.indexNumber;
  return <form action={submit} onReset={(event) => event.preventDefault()} className="space-y-4">
    <div className="space-y-2">
      <label htmlFor="promote-index" className="block text-sm font-medium">Student index number</label>
      <input id="promote-index" className="form-control figures sm:max-w-60" name="indexNumber" value={index} spellCheck={false}
        onChange={(event) => setIndex(event.target.value)} aria-invalid={fieldError ? true : undefined}
        aria-describedby={fieldError ? 'promote-index-error' : undefined} />
      {fieldError && <p id="promote-index-error" className="text-sm text-danger">{fieldError}</p>}
    </div>
    <button className="button-primary" disabled={pending}>{pending ? 'Granting admin access…' : 'Grant admin access'}</button>
    <Feedback state={state} />
  </form>;
}
