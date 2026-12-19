import Link from 'next/link';
import { streamNames, streamSlugs, type Stream } from '@/domain/standings';
import type { StreamCounts } from '@/server/rankings';

const tabLabels: Record<Stream, string> = {
  DSE: 'DSE',
  'Cyber Security': 'Cyber Security',
  ICE: 'ICE',
  Main: 'Main',
};

export function StreamRankingsLinks({ active, counts }: { active?: Stream; counts: StreamCounts }) {
  return (
    <nav aria-labelledby="stream-rankings-heading" className="@container space-y-2">
      <h2 id="stream-rankings-heading">Stream rankings</h2>
      <ul className="grid grid-cols-2 gap-1 rounded-panel border border-rule bg-surface-muted p-1 @min-[36rem]:grid-cols-4">
        {Object.entries(streamSlugs).map(([slug, stream]) => {
          const count = counts[stream] ?? 0;
          const countId = 'stream-student-count-' + slug;
          const selected = stream === active;
          return (
            <li key={slug} className="min-w-0">
              <Link
                className={`flex min-h-11 items-center justify-between gap-2 rounded-control border-b-2 px-2 py-2 text-sm font-medium hover:bg-surface hover:text-ink sm:px-3 ${selected ? 'border-accent bg-surface text-ink' : 'border-transparent text-secondary'}`}
                href={'/streams/' + slug}
                aria-label={streamNames[stream]}
                aria-describedby={countId}
                aria-current={selected ? 'page' : undefined}
              >
                <span>{tabLabels[stream]}</span>
                <span id={countId} className={`figures shrink-0 rounded-badge px-2 py-0.5 text-xs font-semibold ${selected ? 'bg-viewer-surface text-accent' : 'bg-surface text-ink'}`}>
                  {count}<span className="sr-only"> {count === 1 ? 'student' : 'students'}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

