'use client';

import { SiteFooter as KitSiteFooter } from '@spiceopenlab/ui/site-footer';
import { Stack } from '@spiceopenlab/ui/stack';
import { Text } from '@spiceopenlab/ui/text';
import NextLink from 'next/link';
import { LAB } from '../content/lab';
import { PROJECTS, projectHref } from '../content/projects';
import type { Site } from '../content/sites';

/**
 * The footer, drawn by the kit's SiteFooter: the host's name and its line, the projects and the lab, the legal line, and the
 * theme's type credit when it has one. Its project links are the way around the site without JavaScript, when the header's drawer
 * cannot open. On a tool's own host its name and one line lead, its own link is its home, and the lab's pages are linked on www.
 * A client module, as it hands the kit the router's link; the host comes from the layout as a prop.
 */
export function SiteFooter({ site, credit }: { site: Site; credit: string | null }) {
  /** A page of the lab's site: its path on www, its full address on a tool's own host. */
  const labPage = (path: string) => (site.project ? new URL(path, LAB.origin).href : path);
  return (
    <KitSiteFooter
      brand={
        <Stack as="span" gap={2}>
          <Text as="span" face="display" weight="semibold">
            {site.name}
          </Text>
          <Text as="span" size="small" tone="muted">
            {site.project ? site.project.oneLine : LAB.footer.tagline}
          </Text>
        </Stack>
      }
      columns={[
        {
          title: 'Projects',
          links: PROJECTS.map((project) => ({
            label: project.name,
            href: project.slug === site.project?.slug ? '/' : labPage(projectHref(project)),
          })),
        },
        {
          title: 'The lab',
          links: [
            { label: LAB.about.title, href: labPage(`/#${LAB.about.id}`) },
            { label: 'SPICE Open Lab on GitHub', href: LAB.next.follow.href, external: true },
            { label: LAB.next.spice.label, href: LAB.next.spice.href, external: true },
          ],
        },
      ]}
      headingLevel={2}
      legal={LAB.footer.legal}
      renderLink={(entry, props) => <NextLink href={entry.href} {...props} />}
      bottom={
        credit === null ? undefined : (
          <Text as="span" size="small" tone="muted">
            {credit}
          </Text>
        )
      }
    />
  );
}
