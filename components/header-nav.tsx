'use client';

import { Link } from '@spiceopenlab/ui/link';
import { NavigationMenu } from '@spiceopenlab/ui/navigation-menu';
import { StickyBar } from '@spiceopenlab/ui/sticky-bar';
import { Text } from '@spiceopenlab/ui/text';
import { ThemeSwitch } from '@spiceopenlab/ui/theme-switch';
import { SkipLink } from '@spiceopenlab/ui/visually-hidden';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LAB } from '../content/lab';
import { PROJECTS, projectHref } from '../content/projects';
import type { Site } from '../content/sites';

/** A path with one trailing slash, as the static export serves it. */
const withSlash = (path: string) => (path.endsWith('/') ? path : `${path}/`);

/** The header's links on a host: on www, the three projects' pages; on a tool's own host, the lab's site, and no other tool's. */
function linksOf(site: Site): { id: string; label: string; href: string }[] {
  if (site.project) return [{ id: 'lab', label: LAB.name, href: `${LAB.origin}/` }];
  return PROJECTS.map((project) => ({ id: projectHref(project), label: project.name, href: projectHref(project) }));
}

/**
 * The whole header, from the kit's parts alone: the host's name home, its links, and the light/dark switch. Under 48rem the kit
 * folds the links and the switch into its drawer, with its focus trap and Escape. A client island: the current page is read from
 * the address, and the host comes from the layout as a prop.
 */
export function HeaderNav({ site }: { site: Site }) {
  const pathname = withSlash(usePathname() ?? '/');
  const [open, setOpen] = useState(false);
  const items = linksOf(site);
  const current = items.find((item) => item.href === pathname)?.id;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <StickyBar as="header">
      <SkipLink href="#main">Skip to content</SkipLink>
      <Link variant="subtle" asChild aria-current={pathname === '/' ? 'page' : undefined}>
        <NextLink href="/">
          <Text as="span" face="display" weight="semibold">
            {site.name}
          </Text>
        </NextLink>
      </Link>
      <NavigationMenu
        label={site.project ? 'Main' : 'Projects'}
        items={items}
        current={current}
        drawer="phone"
        foldBelow="md"
        drawerOpen={open}
        onDrawerOpenChange={setOpen}
        actions={<ThemeSwitch variant="mini" />}
        renderLink={(entry, props) => (
          <NextLink href={entry.href} aria-current={entry.href === current ? 'page' : undefined} {...props} />
        )}
      />
    </StickyBar>
  );
}
