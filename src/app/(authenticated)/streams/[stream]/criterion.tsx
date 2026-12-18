'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { StreamCriterion } from '@/domain/standings';

const labels = { selection_gpa: 'Selection GPA', cgpa_3: 'Semester 3 CGPA' };

export function StreamCriterionControl({ criterion }: { criterion: StreamCriterion }) {
  const path = usePathname();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [requested, setRequested] = useState(criterion);
  return <form action={path} className="max-w-full">
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Rank by</legend>
      <div className="inline-flex max-w-full flex-wrap rounded-control border border-control-border bg-surface p-1">
        {(Object.keys(labels) as StreamCriterion[]).map((value) => (
          <label key={value} className="min-w-0 cursor-pointer">
            <input type="radio" name="criterion" value={value} className="peer sr-only" checked={(pending ? requested : criterion) === value}
              onChange={() => {
                setRequested(value);
                startTransition(() => router.push(`${path}?criterion=${value}`, { scroll: false }));
              }} />
            <span className="flex min-h-11 items-center rounded-control border-b-2 border-transparent px-3 text-sm peer-checked:border-accent peer-checked:bg-surface-muted peer-checked:font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent">{labels[value]}</span>
          </label>
        ))}
      </div>
    </fieldset>
    <noscript><button className="button-secondary" type="submit">Rank by</button></noscript>
    <span className="sr-only" role="status">{pending ? 'Loading stream rankings…' : labels[criterion]}</span>
  </form>;
}
