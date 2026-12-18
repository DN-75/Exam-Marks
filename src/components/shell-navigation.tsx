'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef, type ReactNode } from 'react';

export type NavigationLink = { href: string; label: string };

export function ShellNavigation({ links, signOut }: {
  links: readonly NavigationLink[];
  signOut: ReactNode;
}) {
  const pathname = usePathname();
  const mobileMenu = useRef<HTMLDetailsElement>(null);

  function renderLinks() {
    return links.map(({ href, label }) => {
      const current = pathname === href;

      return (
        <li key={href}>
          <Link
            href={href}
            aria-current={current ? 'page' : undefined}
            className="flex min-h-11 items-center px-3 hover:text-accent aria-[current=page]:font-medium aria-[current=page]:text-accent aria-[current=page]:underline aria-[current=page]:underline-offset-8"
            onClick={() => { if (mobileMenu.current) mobileMenu.current.open = false; }}
          >
            {label}
          </Link>
        </li>
      );
    });
  }

  return (
    <>
      <nav aria-label="Main navigation" className="hidden items-center gap-2 md:flex">
        <ul className="flex items-center">{renderLinks()}</ul>
        {signOut}
      </nav>
      <details
        ref={mobileMenu}
        className="relative shrink-0 md:hidden"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && mobileMenu.current?.open) {
            mobileMenu.current.open = false;
            mobileMenu.current.querySelector('summary')?.focus();
          }
        }}
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-control border border-control-border px-3 font-medium [&::-webkit-details-marker]:hidden">
          Menu
        </summary>
        <nav aria-label="Main navigation" className="absolute right-0 z-10 mt-2 w-44 rounded-control border border-rule bg-surface p-1">
          <ul>{renderLinks()}</ul>
          {signOut}
        </nav>
      </details>
    </>
  );
}
