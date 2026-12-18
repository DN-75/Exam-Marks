import '@fontsource-variable/instrument-sans';
import './globals.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { appName } from '@/components/wordmark';

export const metadata: Metadata = {
  title: { default: appName, template: `%s | ${appName}` },
  description: 'Placements are unofficial estimates based on student submissions.',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        {children}
      </body>
    </html>
  );
}
