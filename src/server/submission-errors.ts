import { randomUUID } from 'node:crypto';

export type SubmissionError = {
  code: 'INVALID_INPUT' | 'REGISTRATION_UNAVAILABLE' | 'SUBMISSIONS_CLOSED' | 'RATE_LIMITED'
    | 'INTERNAL_ERROR' | 'GRADE_FORM_STALE' | 'AUTH_REQUIRED' | 'FORBIDDEN' | 'ACCOUNT_NOT_FOUND'
    | 'STATE_CONFLICT' | 'READINESS_CHANGED';
  message: string;
  fieldErrors?: Record<string, string>;
};

export function submissionError(code: SubmissionError['code'], fieldErrors?: Record<string, string>): SubmissionError {
  const messages = {
    INVALID_INPUT: 'Check the highlighted fields and try again.',
    REGISTRATION_UNAVAILABLE: 'This index number is unavailable for registration. Check your index number or sign in if you already have an account.',
    SUBMISSIONS_CLOSED: 'Submissions are closed. Students with accounts can still view their results.',
    RATE_LIMITED: 'Too many registration attempts from this connection. Wait a few minutes and try again.',
    INTERNAL_ERROR: 'Something went wrong. Try again.',
    GRADE_FORM_STALE: 'Your grades changed since you opened this form. Reload the saved grades, then review and reapply your changes.',
    AUTH_REQUIRED: 'Sign in to continue.',
    FORBIDDEN: 'You don’t have permission to access this page or make this change.',
    ACCOUNT_NOT_FOUND: 'We couldn’t find a registered student with that index number. Check the index number and try again.',
    STATE_CONFLICT: 'The submission status has changed. Review the current status and available actions.',
    READINESS_CHANGED: 'The submission counts have changed. Review the updated counts before closing.',
  };
  return { code, message: messages[code], fieldErrors };
}

export function logSubmissionFailure(operation: string) {
  console.error({ operation, outcome: 'failed', correlationId: randomUUID() });
}
