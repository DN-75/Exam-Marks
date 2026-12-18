import type { PendingReason, Stream } from './standings.ts';

export const readinessKeys = ['rosterSize', 'registeredStudents', 'missingPreferenceStudents', 'awaitingResultEntries'] as const;
export type Readiness = Record<(typeof readinessKeys)[number], number>;
export type PublicationPreview = {
  includedStudents: number;
  assignedCounts: Record<Stream, number>;
  pendingCounts: Record<PendingReason, number>;
};
export type Transition = 'close' | 'reopen' | 'publish';

export function formatCohortDate(iso: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Colombo' }).format(new Date(iso));
}
