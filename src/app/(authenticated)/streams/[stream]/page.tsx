import Link from 'next/link';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { AccessDenied } from '@/components/access-denied';
import { streamNames, streamSlugs, type Stream, type StreamCriterion } from '@/domain/standings';
import { formatCohortDate } from '@/domain/lifecycle';
import { requireAccount } from '@/server/account';
import { readStreamRankings } from '@/server/rankings';
import { logSubmissionFailure } from '@/server/submission-errors';
import { RankResults } from '../../rankings/results';
import { StreamRankingsLinks } from '../../rankings/stream-links';
import { StreamCriterionControl } from './criterion';

export const metadata = { title: 'Stream rankings' };

export default async function StreamPage({ params, searchParams }: PageProps<'/streams/[stream]'>) {
  const account = await requireAccount();
  if (!account.studentIndex) return <AccessDenied account={account} />;
  const { stream: slug } = await params;
  if (!Object.hasOwn(streamSlugs, slug)) notFound();
  const stream = streamSlugs[slug as keyof typeof streamSlugs];
  const criterion = (await searchParams).criterion === 'cgpa_3' ? 'cgpa_3' : 'selection_gpa';
  return <Suspense fallback={<p role="status">Loading stream rankings…</p>}>
    <StreamContent stream={stream} criterion={criterion} />
  </Suspense>;
}

async function StreamContent({ stream, criterion }: { stream: Stream; criterion: StreamCriterion }) {
  const results = await readStreamRankings(stream, criterion).catch(() => {
    logSubmissionFailure('read-stream-rankings');
    return null;
  });
  const published = results?.status === 'Published';
  const showRankings = published || results?.status === 'Open';
  return <div className="space-y-6">
    <Link href="/rankings" className="text-link inline-flex min-h-11 items-center text-sm">Back to cohort rankings</Link>
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-rule pb-4">
      <h1>{streamNames[stream]} rankings</h1>
      {showRankings && stream !== 'Main' && <StreamCriterionControl criterion={results.criterion} />}
    </header>
    {!results && <section className="space-y-4">
      <p role="alert">We couldn’t load the stream rankings. Try again.</p>
      <form><input type="hidden" name="criterion" value={criterion} /><button className="button-secondary">Try again</button></form>
    </section>}
    {results?.status === 'Setup' && <p>Rankings will appear once submissions open.</p>}
    {results?.status === 'Closed' && <p>Stream rankings will appear once the final results are published.</p>}
    {showRankings && <>
      <StreamRankingsLinks active={stream} counts={results.streamCounts} />
      <div className="space-y-2 text-sm text-secondary">
        {published
          ? <span className="inline-block rounded-badge bg-success-surface px-2 py-1 text-[0.8125rem] font-medium text-success">Published results</span>
          : <span className="inline-block rounded-badge bg-info-surface px-2 py-1 text-[0.8125rem] font-medium text-info">Live estimates</span>}
        {!published && <p>This list shows students currently estimated to place in {streamNames[stream]}.</p>}
        {results.publishedAt && <p>Published on <time dateTime={results.publishedAt}>{formatCohortDate(results.publishedAt)}</time></p>}
        <p>{stream === 'Main' ? 'Ranked by Semester 3 CGPA' : 'When applications exceed available seats, the estimator uses this score to rank applicants.'}</p>
        <p>Placements are unofficial estimates based on student submissions.</p>
        <p>GPAs are shown to two decimal places. Ranks use the full calculated values.</p>
      </div>
      {results.rows.length ? <RankResults {...results} view={stream === 'Main' ? 'main' : 'specialist'} />
        : <p>{published ? `No students were placed in ${streamNames[stream]}.`
          : `No students are currently estimated to place in ${streamNames[stream]}.`}</p>}
    </>}
  </div>;
}
