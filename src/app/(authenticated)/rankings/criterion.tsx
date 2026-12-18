'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { metricLabels, parseMetric, type Metric } from '@/domain/standings';

export function RankCriterion({ metric }: { metric: Metric }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [requested, setRequested] = useState(metric);
  return <form action="/rankings" className="w-full space-y-2 sm:w-64">
    <label htmlFor="rank-metric" className="block text-sm font-medium">Rank by</label>
    <select id="rank-metric" name="metric" className="form-control" value={pending ? requested : metric}
      onChange={(event) => {
        const next = parseMetric(event.target.value);
        setRequested(next);
        startTransition(() => router.push(`/rankings?metric=${next}`, { scroll: false }));
      }}>
      {Object.entries(metricLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select>
    <noscript><button className="button-secondary" type="submit">Rank by</button></noscript>
    <span className="sr-only" role="status">{pending ? 'Loading cohort rankings…' : metricLabels[metric]}</span>
  </form>;
}
