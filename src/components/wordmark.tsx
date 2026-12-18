import Link from 'next/link';

export const appName = 'CSE 24 Stream Placement Estimator';

export function Wordmark() {
  return <Link className="wordmark" href="/">{appName}</Link>;
}
