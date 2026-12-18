'use server';

import { revalidatePath } from 'next/cache';
import { promoteStudent, saveRankVisibility } from '@/server/admin-controls';
import { submissionError, type SubmissionError } from '@/server/submission-errors';
import { transitionCohort } from '@/server/cohort-lifecycle';

export type AdminFormState = { message: string; error?: SubmissionError };

export async function visibilityAction(_: AdminFormState | null, form: FormData): Promise<AdminFormState> {
  function checkbox(name: string) {
    const values = form.getAll(name);
    return values.length === 0 ? false : values.length === 1 && values[0] === 'true' ? true : undefined;
  }
  const error = await saveRankVisibility(checkbox('showNames'), checkbox('showIndexNumbers'));
  if (error) return { message: error.message, error };
  revalidatePath('/admin');
  revalidatePath('/rankings');
  return { message: 'Rank list visibility updated.' };
}

export async function promotionAction(_: AdminFormState | null, form: FormData): Promise<AdminFormState> {
  const indices = form.getAll('indexNumber');
  const result = await promoteStudent(indices.length === 1 ? indices[0] : null);
  if ('code' in result) return { message: result.message, error: result };
  revalidatePath('/admin');
  return { message: result.alreadyAdmin
    ? `${result.indexNumber} already has admin access.`
    : `Admin access granted to ${result.indexNumber}.` };
}

export async function lifecycleAction(_: AdminFormState | null, form: FormData): Promise<AdminFormState> {
  const choices = form.getAll('operation');
  const operation = choices.length === 1 ? choices[0] : null;
  if (operation !== 'close' && operation !== 'reopen' && operation !== 'publish') {
    const error = submissionError('INVALID_INPUT');
    return { message: error.message, error };
  }
  const result = await transitionCohort(operation, form);
  if ('code' in result) {
    if (result.code === 'STATE_CONFLICT' || result.code === 'READINESS_CHANGED') revalidatePath('/admin');
    return { message: result.message, error: result };
  }
  for (const route of ['/admin', '/dashboard', '/register', '/rankings']) revalidatePath(route);
  revalidatePath('/streams/[stream]', 'page');
  return { message: {
    close: 'Submissions closed. Review the placement preview before publishing.',
    reopen: 'Submissions reopened.',
    publish: 'Final rankings published.',
  }[operation] };
}
