import { ThemeScript } from '@spiceopenlab/ui/theme-provider';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { HeaderNav } from '../components/header-nav';
import { SiteFooter } from '../components/site-footer';
import { LAB } from '../content/lab';
import { MODE, SiteTheme, STORAGE_KEY, THEME, TYPE_CREDIT } from './theme';

export const metadata: Metadata = {
  metadataBase: new URL(LAB.origin),
  title: { default: LAB.title, template: `%s · ${LAB.name}` },
  description: LAB.description,
  applicationName: LAB.name,
  alternates: { canonical: '/' },
  openGraph: { siteName: LAB.name, title: LAB.title, description: LAB.description, type: 'website', url: '/' },
  twitter: { card: 'summary', title: LAB.title, description: LAB.description },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-sp-theme={THEME} data-sp-mode={MODE} suppressHydrationWarning>
      <head>
        <ThemeScript storageKey={STORAGE_KEY} theme={THEME} mode={MODE} />
      </head>
      <body>
        <SiteTheme>
          <HeaderNav />
          <main id="main">{children}</main>
          <SiteFooter credit={TYPE_CREDIT} />
        </SiteTheme>
      </body>
    </html>
  );
}
