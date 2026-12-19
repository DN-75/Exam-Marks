import { PlacementLabel } from '@/components/placement-label';
import type { RankRow, StreamRankRow } from '@/server/rankings';

type Row = RankRow | StreamRankRow;
type ResultProps = {
  rows: Row[]; showNames: boolean; showIndexNumbers: boolean;
  view?: 'live' | 'published' | 'specialist' | 'main';
};

function Identity({ row }: { row: Row }) {
  return row.isViewer ? <strong className="font-semibold text-accent">You</strong> : <>Student</>;
}

export function RankResults({ rows, showNames, showIndexNumbers, view = 'live' }: ResultProps) {
  const hidden = !showNames && !showIndexNumbers;
  const specialist = view === 'specialist';
  const gpaLabel = specialist || view === 'main' ? 'Semester 3 CGPA' : 'GPA';
  const placementLabel = view === 'published' ? 'Stream placement' : 'Estimated stream';
  return <>
    <div className="hidden overflow-hidden rounded-panel border border-rule bg-surface md:block">
      <table aria-label="Student rankings" className="w-full table-fixed border-collapse text-sm">
        <thead className="bg-surface-muted text-left text-[0.8125rem] text-secondary">
          <tr>
            <th scope="col" className="w-24 p-3 text-right font-medium">Rank</th>
            {hidden && <th scope="col" className="p-3 font-medium">Student</th>}
            {showNames && <th scope="col" className="p-3 font-medium">Name</th>}
            {showIndexNumbers && <th scope="col" className="p-3 font-medium">Index number</th>}
            {specialist && <th scope="col" className="w-32 p-3 text-right font-medium">Selection GPA</th>}
            <th scope="col" className={`p-3 text-right font-medium ${specialist || view === 'main' ? 'w-36' : 'w-24'}`}>{gpaLabel}</th>
            {(view === 'live' || view === 'published') && <th scope="col" className="w-[33%] p-3 font-medium">{placementLabel}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => <tr key={row.key} data-viewer={row.isViewer || undefined}
            className={`h-12 border-t border-rule ${row.isViewer ? 'bg-viewer-surface shadow-[inset_2px_0_var(--color-accent)]' : ''}`}>
            <td className="figures p-3 text-right">{row.rank ?? 'Unavailable'}</td>
            {hidden && <td className="p-3"><Identity row={row} /></td>}
            {showNames && <td className="p-3 wrap-anywhere">{row.name}{row.isViewer && <> · <Identity row={row} /></>}</td>}
            {showIndexNumbers && <td className="figures p-3 wrap-anywhere">{row.indexNumber}{!showNames && row.isViewer && <> · <Identity row={row} /></>}</td>}
            {specialist && 'selection' in row && <td className="figures p-3 text-right">{row.selection ?? 'Unavailable'}</td>}
            <td className="figures p-3 text-right">{row.gpa ?? 'Unavailable'}</td>
            {'placement' in row && <td className="p-3"><PlacementLabel placement={row.placement} /></td>}
          </tr>)}
        </tbody>
      </table>
    </div>
    <ul className="overflow-hidden rounded-panel border border-rule bg-surface md:hidden" aria-label="Rankings">
      {rows.map((row) => <li key={row.key} data-viewer={row.isViewer || undefined}
        className={`border-b border-rule p-3 text-sm last:border-0 ${row.isViewer ? 'bg-viewer-surface shadow-[inset_2px_0_var(--color-accent)]' : ''}`}>
        <dl className="space-y-2">
          <div className="figures flex items-start justify-between gap-3">
            <div className="flex flex-wrap gap-2"><dt className="text-muted">Rank</dt><dd className="font-medium">{row.rank ?? 'Unavailable'}</dd></div>
            {!specialist && <div className="flex flex-wrap justify-end gap-x-2 text-right"><dt className="text-muted">{gpaLabel}</dt><dd className="font-medium">{row.gpa ?? 'Unavailable'}</dd></div>}
          </div>
          {(row.isViewer || hidden) && <div><dt className="sr-only">Student</dt><dd><Identity row={row} /></dd></div>}
          {showNames && <div><dt className="text-[0.8125rem] text-muted">Name</dt><dd className="wrap-anywhere">{row.name}</dd></div>}
          {showIndexNumbers && <div><dt className="text-[0.8125rem] text-muted">Index number</dt><dd className="figures">{row.indexNumber}</dd></div>}
          {specialist && 'selection' in row && <div className="figures grid grid-cols-2 gap-3 border-t border-rule pt-2">
            <div><dt className="text-[0.8125rem] text-muted">Selection GPA</dt><dd className="font-medium">{row.selection ?? 'Unavailable'}</dd></div>
            <div><dt className="text-[0.8125rem] text-muted">{gpaLabel}</dt><dd className="font-medium">{row.gpa ?? 'Unavailable'}</dd></div>
          </div>}
          {'placement' in row && <div><dt className="mb-1 text-[0.8125rem] text-muted">{placementLabel}</dt><dd><PlacementLabel placement={row.placement} /></dd></div>}
        </dl>
      </li>)}
    </ul>
  </>;
}
