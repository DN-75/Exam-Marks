import type { ReactNode } from 'react';
import { Wordmark } from '@/components/wordmark';

export default function GuestLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <>
      <header className="border-b border-rule bg-surface">
        <div className="page-width flex min-h-16 items-center py-2">
          <Wordmark />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="page-width py-10 md:py-16">
        {children}
      </main>
    </>
  );
}
