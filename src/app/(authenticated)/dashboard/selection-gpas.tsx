import type { Offering } from '@/domain/grades';
import { streamNames, type Specialist } from '@/domain/standings';

const calculations: Record<Specialist, string> = {
  'Cyber Security': 'Add up grade points × credits for CS modules in Semesters 1–3, then divide by their total included credits.',
  ICE: 'Add up grade points × credits for CS modules in Semesters 2–3, then divide by their total included credits.',
  DSE: 'Add the unrounded Semester 1 and Semester 2 GPAs and divide by 2. Each semester has equal weight.',
};

const streams: Specialist[] = ['Cyber Security', 'ICE', 'DSE'];

export function SelectionGpas({ scores, communicationSkills }: {
  scores: Record<Specialist, string | null>;
  communicationSkills: Pick<Offering, 'semester' | 'credits'>[];
}) {
  const communicationCredits = communicationSkills.map(({ semester, credits }) =>
    `${credits} ${credits === 1 ? 'credit' : 'credits'} in Semester ${semester}`).join(' and ');
  return (
    <section aria-labelledby="selection-gpas" className="rounded-panel border border-rule bg-surface p-4 sm:p-6 lg:col-span-8 lg:col-start-1">
      <h2 id="selection-gpas">Your stream selection GPAs</h2>
      <dl className="mt-4">
        {streams.map((stream) => (
          <div key={stream} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-t border-rule py-3">
            <dt className="text-sm font-medium">{streamNames[stream]}</dt>
            <dd className="col-start-2 row-start-1 text-right text-sm font-semibold figures">{scores[stream] ?? 'Unavailable'}</dd>
            <dd className="col-span-2 text-sm text-secondary">{calculations[stream]}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t border-rule pt-3 text-sm text-secondary">
        For the CS calculations, Communication Skills (CS2953) counts for {communicationCredits}.
        Medical absence keeps the module’s credits at zero points. N and W credits are excluded.
      </p>
      {streams.some((stream) => scores[stream] === null) && (
        <p className="mt-2 text-sm text-secondary">
          A score is unavailable when a required result is pending or a required calculation has no included credits.
        </p>
      )}
    </section>
  );
}

