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
import { PROJECTS, projectHref } from '../content/projects';
import type { LabSite, Site } from '../content/sites';
import { ToolHeader } from './tool-site/header';

/** A path with one trailing slash, as the static export serves it. */
const withSlash = (path: string) => (path.endsWith('/') ? path : `${path}/`);

/** www's header links: the three projects' pages. */
function linksOf(): { id: string; label: string; href: string }[] {
  return PROJECTS.map((project) => ({ id: projectHref(project), label: project.name, href: projectHref(project) }));
}

/**
 * The header of the host this build is for: on a tool's own host its own header (`ToolHeader`: its sections, the lab, and its
 * call); on www the lab's. The host comes from the layout as a prop.
 */
export function HeaderNav({ site }: { site: Site }) {
  if (site.project) return <ToolHeader project={site.project} />;
  return <LabHeaderNav site={site} />;
}

/**
 * www's header, from the kit's parts alone: the lab's name home, the projects, and the light/dark switch. Under 48rem the kit
 * folds the links and the switch into its drawer, with its focus trap and Escape. A client island: the current page is read from
 * the address.
 */
function LabHeaderNav({ site }: { site: LabSite }) {
  const pathname = withSlash(usePathname() ?? '/');
  const [open, setOpen] = useState(false);
  const items = linksOf();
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
        label="Projects"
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
