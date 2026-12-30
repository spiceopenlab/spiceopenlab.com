import type { ReactNode } from 'react';
import { SiteTheme, TYPE_CREDIT } from '../app/theme';
import type { Site } from '../content/sites';
import { HeaderNav } from './header-nav';
import { SiteFooter } from './site-footer';

/**
 * One host's frame, as the layout draws it around every page: the host's theme from the header down, the header, the page in the
 * one `main`, and the footer. The layout resolves the host once (`siteOf`, on the server) and hands it here; the client parts
 * take it as a prop and never read `SITE`.
 */
export function SiteShell({ site, children }: { site: Site; children: ReactNode }) {
  return (
    <SiteTheme theme={site.theme}>
      <HeaderNav site={site} />
      <main id="main">{children}</main>
      <SiteFooter site={site} credit={TYPE_CREDIT} />
    </SiteTheme>
  );
}
