import { streamNames, type Placement, type Stream } from '@/domain/standings';

const streamClasses: Record<Stream, string> = {
  DSE: 'bg-dse-surface text-dse', 'Cyber Security': 'bg-cyber-surface text-cyber',
  ICE: 'bg-ice-surface text-ice', Main: 'bg-main-stream-surface text-main-stream',
};

export function PlacementLabel({ placement }: { placement: Placement }) {
  if (!placement.stream) return <div className="space-y-1">
    <span className="inline-block rounded-badge bg-warning-surface px-2 py-1 text-[0.8125rem] font-medium text-warning">Pending</span>
    <p className="max-w-[46ch] text-sm text-muted">{placement.pendingReason === 'cutoff_tie'
      ? 'Applicants are tied at the cutoff. The affected seats are unassigned.'
      : 'The selection GPA is unavailable.'}</p>
  </div>;
  return <span className={`inline-flex max-w-full items-baseline gap-2 rounded-badge px-2 py-1 text-[0.8125rem] leading-5 font-medium ${streamClasses[placement.stream]}`}>
    <span aria-hidden="true" className="size-2 shrink-0 self-center rounded-xs bg-current" />
    {streamNames[placement.stream]}
  </span>;
}
