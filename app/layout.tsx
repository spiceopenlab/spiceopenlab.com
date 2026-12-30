import { ThemeScript } from '@spiceopenlab/ui/theme-provider';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SiteShell } from '../components/site-shell';
import { siteOf } from '../content/sites';
import { MODE, STORAGE_KEY } from './theme';

/** The host's own name, address and words: its titles, its canonical base and its share card. */
export function generateMetadata(): Metadata {
  const site = siteOf();
  return {
    metadataBase: new URL(site.origin),
    title: { default: site.title, template: `%s · ${site.name}` },
    description: site.description,
    applicationName: site.name,
    alternates: { canonical: '/' },
    openGraph: { siteName: site.name, title: site.title, description: site.description, type: 'website', url: '/' },
    twitter: { card: 'summary', title: site.title, description: site.description },
    robots: { index: true, follow: true },
  };
}

/**
 * The document of every page: the host this build is for (`SITE`, resolved here once, on the server) gives `<html>` its theme and
 * the pre-paint script its defaults, and goes to the shell, and through it to every part, as a prop.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  const site = siteOf();
  return (
    <html lang="en" data-sp-theme={site.theme} data-sp-mode={MODE} suppressHydrationWarning>
      <head>
        <ThemeScript storageKey={STORAGE_KEY} theme={site.theme} mode={MODE} />
      </head>
      <body>
        <SiteShell site={site}>{children}</SiteShell>
      </body>
    </html>
  );
}
