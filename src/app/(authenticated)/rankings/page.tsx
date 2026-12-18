import { AccessDenied } from '@/components/access-denied';
import { parseMetric, streamNames, streamSlugs } from '@/domain/standings';
import { formatCohortDate } from '@/domain/lifecycle';
import Link from 'next/link';
import { requireAccount } from '@/server/account';
import { readCohortRankings } from '@/server/rankings';
import { logSubmissionFailure } from '@/server/submission-errors';
import { RankCriterion } from './criterion';
import { RankResults } from './results';

export const metadata = { title: 'Cohort rankings' };

export default async function RankingsPage({ searchParams }: PageProps<'/rankings'>) {
  const account = await requireAccount();
  if (!account.studentIndex) return <AccessDenied account={account} />;
  const metric = parseMetric((await searchParams).metric);
  const results = await readCohortRankings(metric).catch(() => {
    logSubmissionFailure('read-cohort-rankings');
    return null;
  });
  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
      <h1>Cohort rankings</h1>
      {(results?.status === 'Open' || results?.status === 'Published') && <RankCriterion metric={metric} />}
    </header>
    {!results && <section className="space-y-4">
      <p role="alert">We couldn’t load the cohort rankings. Try again.</p>
      <form action="/rankings"><input type="hidden" name="metric" value={metric} /><button className="button-secondary">Try again</button></form>
    </section>}
    {results?.status === 'Setup' && <p>Rankings will appear once submissions open.</p>}
    {results?.status === 'Closed' && <p>Submissions are closed. Check back once the final rankings are published.</p>}
    {(results?.status === 'Open' || results?.status === 'Published') && <>
      <div className="space-y-2 text-sm text-secondary">
        {results.status === 'Published'
          ? <span className="inline-block rounded-badge bg-success-surface px-2 py-1 text-[0.8125rem] font-medium text-success">Published results</span>
          : <span className="inline-block rounded-badge bg-info-surface px-2 py-1 text-[0.8125rem] font-medium text-info">Live estimates</span>}
        {results.publishedAt && <p>Published on <time dateTime={results.publishedAt}>{formatCohortDate(results.publishedAt)}</time></p>}
        <p>Placements are unofficial estimates based on student submissions.</p>
        <p>GPAs are shown to two decimal places. Ranks use the full calculated values.</p>
      </div>
      {results.status === 'Published' && <nav aria-labelledby="stream-rankings-heading" className="space-y-2">
        <h2 id="stream-rankings-heading">Stream rankings</h2>
        <ul className="flex flex-wrap gap-x-5">
          {Object.entries(streamSlugs).map(([slug, stream]) => <li key={slug}>
            <Link className="text-link inline-flex min-h-11 items-center text-sm" href={`/streams/${slug}`}>{streamNames[stream]}</Link>
          </li>)}
        </ul>
      </nav>}
      {results.rows.length ? <RankResults {...results} view={results.status === 'Published' ? 'published' : 'live'} />
        : <p>{results.status === 'Published' ? 'No student results were included in this publication.' : 'No rankings yet. They will appear when students submit their grades.'}</p>}
    </>}
  </div>;
}
