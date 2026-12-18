import type { ReactNode } from 'react';
import { ShellNavigation, type NavigationLink } from './shell-navigation';
import { Wordmark } from './wordmark';

export function AuthenticatedShell({ children, links, signOut }: {
  children: ReactNode;
  links: readonly NavigationLink[];
  signOut: ReactNode;
}) {
  return (
    <>
      <header className="border-b border-rule bg-surface">
        <div className="page-width flex min-h-16 items-center justify-between gap-4 py-2">
          <Wordmark />
          <ShellNavigation links={links} signOut={signOut} />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="page-width py-8 md:py-12">
        {children}
      </main>
    </>
  );
}
