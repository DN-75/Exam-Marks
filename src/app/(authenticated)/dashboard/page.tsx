import { AccessDenied } from '@/components/access-denied';
import { requireAccount } from '@/server/account';
import { readStudentDashboard } from '@/server/student-results';
import { logSubmissionFailure } from '@/server/submission-errors';
import Link from 'next/link';
import { GradeEditor } from './grade-editor';
import { PlacementLabel } from '@/components/placement-label';
import { streamNames } from '@/domain/standings';
import { StreamForm } from './stream-form';
import { formatCohortDate } from '@/domain/lifecycle';
import { gradeLabel } from '@/domain/grades';
import { SelectionGpas } from './selection-gpas';

export const metadata = { title: 'Dashboard' };

export default async function DashboardPage({ searchParams }: PageProps<'/dashboard'>) {
  const account = await requireAccount();
  if (!account.studentIndex) return <AccessDenied account={account} />;

  const data = await readStudentDashboard().catch(() => {
    logSubmissionFailure('read-dashboard');
    return null;
  });
  const { edit, saved, streamSaved } = await searchParams;
  if (!data) return <section className="space-y-4"><h1>Dashboard</h1>
    <p role="alert">We couldn’t load your dashboard. Try again.</p>
    <form action="/dashboard"><button className="button-secondary">Try again</button></form>
  </section>;

  const revision = data.revision;
  const awaiting = Object.values(data.grades).includes(null);
  const closed = data.status === 'Closed' || data.status === 'Published';

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-rule pb-4">
        <h1>Dashboard</h1>
        <span className={`rounded-badge px-2 py-1 text-[0.8125rem] font-medium ${
          { Setup: 'bg-surface-muted text-secondary', Open: 'bg-info-surface text-info', Closed: 'bg-warning-surface text-warning', Published: 'bg-success-surface text-success' }[data.status]
        }`}>{data.status}</span>
      </header>
      {saved === '1' && <p role="status" className="rounded-control bg-success-surface p-3 text-sm text-success">Grades saved. Your GPAs have been updated.</p>}
      {closed && <p className="rounded-control bg-warning-surface p-3 text-sm text-warning">Submissions are closed. Your grades and stream choice are now read-only.</p>}
      <div className="grid items-start gap-6 lg:grid-cols-12">
          <section aria-label="Your GPAs and ranks" className="rounded-panel border border-rule bg-surface p-4 sm:p-6 lg:col-span-8">
            <dl className="figures">
              <div className="mb-5">
                <dt className="text-sm font-medium text-secondary">Current GPA (CGPA)</dt>
                <dd className={data.current ? 'mt-1 text-[2.25rem] leading-10 font-semibold md:text-[2.75rem] md:leading-12' : 'mt-1 text-xl text-muted'}>{data.current ?? 'Unavailable'}</dd>
              </div>
              {(data.status === 'Open' || data.status === 'Published') && <div className="flex items-center justify-between gap-3 border-t border-rule py-3 text-sm">
                <dt>Cohort rank</dt><dd className="font-medium">{data.cohortRank ?? 'Unavailable'}</dd>
              </div>}
              {data.semesters.map((gpa, index) => <div key={index} className="flex items-center justify-between gap-3 border-t border-rule py-3 text-sm">
                <dt>Semester {index + 1} GPA</dt><dd className={gpa ? 'font-medium' : 'text-muted'}>{gpa ?? 'Unavailable'}</dd>
              </div>)}
            </dl>
            <section aria-labelledby="current-gpa-calculation" className="space-y-2 border-t border-rule py-4 text-sm">
              <h2 id="current-gpa-calculation" className="text-base">How Current GPA is calculated</h2>
              <p className="figures font-medium">(Semester 1 GPA + Semester 2 GPA + Semester 3 GPA) ÷ 3</p>
              <p className="text-secondary">Each semester has equal weight. We use the unrounded semester GPAs and round the result to two decimal places.</p>
              {data.current === null && <p className="text-secondary">All three semester GPAs are needed for this calculation.</p>}
            </section>
            {data.provisional && <section aria-labelledby="provisional-gpas" className="border-t border-rule pt-4">
              <h2 id="provisional-gpas" className="text-base">Provisional GPAs</h2>
              <p className="my-2 text-sm text-secondary">Based on your saved results so far. Provisional GPAs are for your reference.</p>
              <dl className="figures">
                {data.provisional.current !== null && <div className="flex items-center justify-between gap-3 py-2 text-sm">
                  <dt>Provisional Current GPA (CGPA)</dt><dd className="font-medium">{data.provisional.current}</dd>
                </div>}
                {data.provisional.semesters.map((gpa, index) => gpa !== null && <div key={index} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <dt>Provisional Semester {index + 1} GPA</dt><dd className="font-medium">{gpa}</dd>
                </div>)}
              </dl>
            </section>}
            {(data.status === 'Open' || data.status === 'Published') && <Link href="/rankings" className="text-link mt-1 inline-flex min-h-11 items-center text-sm">View cohort rankings</Link>}
          </section>
          <section aria-labelledby="stream-heading" className="min-w-0 space-y-4 rounded-panel border border-rule bg-surface p-4 sm:p-6 lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1">
            <h2 id="stream-heading">Your stream choice</h2>
            {streamSaved === '1' && <p role="status" className="rounded-control bg-success-surface p-3 text-sm text-success">Stream choice saved. Your estimate has been updated.</p>}
            {data.placement && <div className="space-y-2 border-y border-rule py-4">
              <p className="text-sm font-medium">{data.status === 'Published' ? 'Published placement' : 'Estimated placement'}</p>
              <PlacementLabel placement={data.placement} />
              {data.publishedAt && <p className="text-sm text-secondary">Published on <time dateTime={data.publishedAt}>{formatCohortDate(data.publishedAt)}</time></p>}
              {data.status === 'Open' && data.preference === null && <p className="text-sm text-secondary">You haven’t chosen a stream yet. Your current estimate uses Main.</p>}
              <p className="text-sm text-muted">Placements are unofficial estimates based on student submissions.</p>
            </div>}
            {data.status === 'Open'
              ? <StreamForm key={data.preference ?? ''} preference={data.preference} />
              : <p className="text-sm text-secondary">{data.preference ? streamNames[data.preference] : 'Unavailable'}</p>}
            {data.status === 'Closed' && <p className="text-sm text-secondary">The final rankings are awaiting publication.</p>}
          </section>
          <SelectionGpas scores={data.selectionGpas} communicationSkills={data.communicationSkills} />
          <section className="rounded-panel border border-rule bg-surface p-4 sm:p-6 lg:col-span-8 lg:col-start-1">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2>Your grades</h2>
              {revision !== null && edit !== '1' && <Link className="button-secondary" href="/dashboard?edit=1">Edit grades</Link>}
            </div>
            <p className="mb-4 text-sm text-secondary">Your individual grades are visible only to you.</p>
            {awaiting && <p className="mb-5 text-sm text-secondary">{closed
              ? 'The affected complete GPAs and ranks are unavailable because these results were still awaiting release when submissions closed.'
              : 'Enter released grades before submissions close so we can calculate the affected complete GPAs and ranks.'}</p>}
            {edit === '1' && revision !== null ? <GradeEditor key={revision} modules={data.modules} grades={data.grades} revision={revision} />
              : <dl className="text-sm">{data.modules.map(({ code, name, semesters }) => (
                <div key={code} className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 border-t border-rule py-3">
                  <dt><span className="figures mr-2 text-muted">{code}</span>{name}
                    <span className="block text-[0.8125rem] text-muted">{semesters.length > 1 ? `Semesters ${semesters.join(' and ')}` : `Semester ${semesters[0]}`}</span>
                  </dt>
                  <dd className="text-right font-medium">{gradeLabel(data.grades[code] ?? 'Awaiting result')}</dd>
                </div>
              ))}</dl>}
          </section>
      </div>
    </div>
  );
}
