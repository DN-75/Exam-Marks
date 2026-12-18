import Link from 'next/link';

export default function NotFound() {
  return <section className="space-y-4">
    <h1>Stream not found. Choose a stream from the cohort rankings.</h1>
    <Link href="/rankings" className="button-secondary">Back to cohort rankings</Link>
  </section>;
}
