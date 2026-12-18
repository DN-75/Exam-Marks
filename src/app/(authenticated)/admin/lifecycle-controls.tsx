'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import type { CohortStatus } from '@/db/submissions';
import { formatCohortDate, readinessKeys, type PublicationPreview, type Readiness, type Transition } from '@/domain/lifecycle';
import { streamNames, type Stream } from '@/domain/standings';
import { lifecycleAction } from './actions';

const copy = {
  close: { title: 'Close submissions', pending: 'Closing submissions…', prompt: 'Review the counts before closing. While submissions are closed, students can’t register or edit grades or stream choices. You can reopen submissions before publishing.' },
  reopen: { title: 'Reopen submissions', pending: 'Reopening submissions…', prompt: 'Students will be able to register and edit grades and stream choices again. Close submissions again to get a new publication preview.' },
  publish: { title: 'Publish final rankings', pending: 'Publishing final rankings…', prompt: 'Publish the fixed cohort and stream rankings, including pending placements. Published GPAs, ranks, and placements are permanent.' },
};

function CountRows({ rows }: { rows: [string, number | string][] }) {
  return <dl className="border-t border-rule text-sm">
    {rows.map(([title, value]) => <div key={title} className="flex justify-between gap-4 border-b border-rule py-2">
      <dt>{title}</dt><dd className="figures shrink-0 text-right font-medium">{value}</dd>
    </div>)}
  </dl>;
}

function ReadinessRows({ counts }: { counts: Readiness }) {
  return <CountRows rows={[
    ['Registered students', `${counts.registeredStudents} of ${counts.rosterSize}`],
    ['Students without a stream choice', counts.missingPreferenceStudents],
    ['Module results awaiting release', counts.awaitingResultEntries],
  ]} />;
}

function PreviewRows({ preview }: { preview: PublicationPreview }) {
  return <CountRows rows={[
    ['Students included', preview.includedStudents],
    ...(Object.keys(streamNames) as Stream[]).map((stream): [string, number] => [streamNames[stream], preview.assignedCounts[stream]]),
    ['Pending due to a cutoff tie', preview.pendingCounts.cutoff_tie],
    ['Pending due to an unavailable selection GPA', preview.pendingCounts.selection_gpa_unavailable],
  ]} />;
}

export function LifecycleControls({ status, statusRevision, closedAt, publishedAt, readiness, preview }: {
  status: CohortStatus; statusRevision: number; closedAt: string | null; publishedAt: string | null;
  readiness: Readiness | null; preview: PublicationPreview | null;
}) {
  const [state, submit, pending] = useActionState(lifecycleAction, null);
  const [operation, setOperation] = useState<Transition>('close');
  const dialog = useRef<HTMLDialogElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const messages = copy[operation];

  useEffect(() => {
    if (!state) return;
    dialog.current?.close();
    feedback.current?.focus();
  }, [state]);

  function open(next: Transition, button: HTMLButtonElement) {
    trigger.current = button;
    setOperation(next);
    dialog.current?.showModal();
  }

  return <div className="space-y-4">
    {state && <p ref={feedback} tabIndex={-1} role={state.error ? 'alert' : 'status'}
      className={`rounded-control p-3 text-sm ${state.error ? 'bg-danger-surface text-danger' : 'bg-success-surface text-success'}`}>{state.message}</p>}
    <p className={`inline-flex rounded-badge px-2 py-1 text-[0.8125rem] font-medium ${{
      Open: 'bg-info-surface text-info', Setup: 'bg-surface-muted text-secondary',
      Closed: 'bg-warning-surface text-warning', Published: 'bg-success-surface text-success',
    }[status]}`}>{status}</p>
    {status === 'Setup' && <p className="text-sm">Submissions haven’t opened yet.</p>}
    {status === 'Open' && readiness && <div className="space-y-3">
      <h3 className="font-semibold">Submission counts</h3>
      <ReadinessRows counts={readiness} />
      <p className="text-sm text-secondary">Students without a stream choice will default to Main.</p>
      <button className="button-secondary" onClick={(event) => open('close', event.currentTarget)}>Close submissions</button>
    </div>}
    {status === 'Closed' && <div className="space-y-3">
      {closedAt && <p className="text-sm text-secondary">Closed on <time dateTime={closedAt}>{formatCohortDate(closedAt)}</time></p>}
      <h3 className="font-semibold">Placement preview</h3>
      {preview ? <>
        <PreviewRows preview={preview} />
        {preview.includedStudents === 0 && <p className="text-sm">This publication would include no student results.</p>}
      </> : <div className="space-y-3">
        <p role="alert">We couldn’t load the placement preview. Try again before publishing.</p>
        <form action="/admin"><button className="button-secondary">Try again</button></form>
      </div>}
      <div className="flex flex-wrap gap-3">
        <button className="button-secondary" onClick={(event) => open('reopen', event.currentTarget)}>Reopen submissions</button>
        {preview && <button className="button-primary" onClick={(event) => open('publish', event.currentTarget)}>Publish final rankings</button>}
      </div>
    </div>}
    {status === 'Published' && publishedAt && <p className="text-sm text-secondary">Published on <time dateTime={publishedAt}>{formatCohortDate(publishedAt)}</time></p>}
    <dialog ref={dialog} aria-labelledby="transition-heading" aria-describedby="transition-description"
      onCancel={(event) => { if (pending) event.preventDefault(); }}
      onClose={() => { if (trigger.current?.isConnected && !feedback.current) trigger.current.focus(); }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl overflow-y-auto rounded-dialog bg-surface p-5 text-ink shadow-dialog backdrop:bg-ink/45 sm:p-6">
      <form action={submit} className="space-y-4">
        <h2 id="transition-heading">{messages.title}</h2>
        <p id="transition-description" className="text-sm text-secondary">{messages.prompt}</p>
        <input type="hidden" name="operation" value={operation} />
        <input type="hidden" name="statusRevision" value={statusRevision} />
        {operation === 'close' && readiness && <>
          <ReadinessRows counts={readiness} />
          {readinessKeys.map((key) => <input type="hidden" name={key} value={readiness[key]} key={key} />)}
        </>}
        {operation === 'publish' && preview && <PreviewRows preview={preview} />}
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="button-secondary" autoFocus disabled={pending} onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="submit" disabled={pending}
            className={operation === 'close' ? 'min-h-11 rounded-control bg-danger-surface px-4 py-2 font-medium text-danger enabled:hover:underline disabled:opacity-75' : 'button-primary'}>
            {pending ? messages.pending : messages.title}
          </button>
        </div>
      </form>
    </dialog>
  </div>;
}
