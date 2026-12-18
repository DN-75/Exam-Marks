'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { saveGrades } from '@/server/student-results';
import type { SubmissionError } from '@/server/submission-errors';
import { saveStreamPreference } from '@/server/stream-preference';

export async function saveGradeAction(_: SubmissionError | null, form: FormData) {
  const error = await saveGrades(form);
  if (error) return error;
  revalidatePath('/dashboard');
  revalidatePath('/rankings');
  redirect('/dashboard?saved=1');
}

export async function saveStreamAction(_: SubmissionError | null, form: FormData) {
  const error = await saveStreamPreference(form.get('stream'));
  if (error) return error;
  revalidatePath('/dashboard');
  revalidatePath('/rankings');
  redirect('/dashboard?streamSaved=1');
}
