'use server';

import { redirect } from 'next/navigation';
import { registerStudent } from '@/server/registration';
import type { SubmissionError } from '@/server/submission-errors';

export async function registerAction(_: SubmissionError | null, form: FormData) {
  const result = await registerStudent(form);
  if (result) return result;
  redirect('/sign-in?registered=1');
}
