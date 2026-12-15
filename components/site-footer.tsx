'use client';

import { SiteFooter as KitSiteFooter } from '@spiceopenlab/ui/site-footer';
import { Stack } from '@spiceopenlab/ui/stack';
import { Text } from '@spiceopenlab/ui/text';
import NextLink from 'next/link';
import { LAB } from '../content/lab';
import { PROJECTS, projectHref } from '../content/projects';

/**
 * The footer, drawn by the kit's SiteFooter: the lab's name and its line, the projects and the lab, the legal line, and the theme's type credit when it has
 * one. Its project links are the way around the site without JavaScript, when the header's drawer cannot open. A client
 * module, as it hands the kit the router's link.
 */
export function SiteFooter({ credit }: { credit: string | null }) {
  return (
    <KitSiteFooter
      brand={
        <Stack as="span" gap={2}>
          <Text as="span" face="display" weight="semibold">
            {LAB.name}
          </Text>
          <Text as="span" size="small" tone="muted">
            {LAB.footer.tagline}
          </Text>
        </Stack>
      }
      columns={[
        {
          title: 'Projects',
          links: PROJECTS.map((project) => ({ label: project.name, href: projectHref(project) })),
        },
        {
          title: 'The lab',
          links: [
            { label: LAB.about.title, href: `/#${LAB.about.id}` },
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
