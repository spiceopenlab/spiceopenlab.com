'use client';

import { Avatar } from '@spiceopenlab/ui/avatar';
import { Button } from '@spiceopenlab/ui/button';
import { Link } from '@spiceopenlab/ui/link';
import { NavigationMenu, type NavigationMenuEntry } from '@spiceopenlab/ui/navigation-menu';
import { Row } from '@spiceopenlab/ui/row';
import { StickyBar } from '@spiceopenlab/ui/sticky-bar';
import { Text } from '@spiceopenlab/ui/text';
import { ThemeSwitch } from '@spiceopenlab/ui/theme-switch';
import { SkipLink } from '@spiceopenlab/ui/visually-hidden';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LAB } from '../../content/lab';
import type { Project } from '../../content/project';

/**
 * A section of the tool's one page: its anchor on the home page, the home page's anchor anywhere else (its not-found page), so
 * the header leads to it from every page of the host.
 */
const sectionHref = (pathname: string, id: string) => (pathname === '/' ? `#${id}` : `/#${id}`);

/** The tool site's own sections, then the lab's site: never another tool's. */
function linksOf(pathname: string): NavigationMenuEntry[] {
  return [
    { id: 'features', label: 'Features', href: sectionHref(pathname, 'features') },
    { id: 'how', label: 'How it works', href: sectionHref(pathname, 'how') },
    { id: 'get', label: 'Get it', href: sectionHref(pathname, 'get') },
    { id: 'lab', label: LAB.name, href: `${LAB.origin}/` },
  ];
}

/**
 * A tool's header, from the kit's parts alone: translucent over its billboard once the page scrolls under it; its mark and name
 * home; its sections and the lab; then, at the bar's end, its repository when it is open, one call (open: "Get it"; coming soon:
 * "Follow the lab") and the light/dark switch. Under 64rem the links and those actions fold into the kit's drawer. A client
 * island: the tool comes from the layout through the shell as a prop.
 */
export function ToolHeader({ project }: { project: Project }) {
  const pathname = usePathname() ?? '/';
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const call =
    project.status === 'open' ? (
      <Button asChild variant="primary" size="sm">
        <a href={sectionHref(pathname, 'get')} onClick={close}>
          Get it
        </a>
      </Button>
    ) : (
      <Button asChild variant="primary" size="sm">
        <a href={LAB.next.follow.href} rel="noopener">
          Follow the lab
        </a>
      </Button>
    );

  return (
    <StickyBar as="header" translucent>
      <SkipLink href="#main">Skip to content</SkipLink>
      <Link variant="subtle" asChild aria-current={pathname === '/' ? 'page' : undefined}>
        <NextLink href="/">
          <Row as="span" inline gap={2} align="center">
            <Avatar name={project.name} src={project.mark?.src} shape="square" size="sm" decorative />
            <Text as="span" face="display" weight="semibold">
              {project.name}
            </Text>
          </Row>
        </NextLink>
      </Link>
      <NavigationMenu
        label="Main"
        items={linksOf(pathname)}
        drawer="phone"
        foldBelow="lg"
        fill
        drawerOpen={open}
        onDrawerOpenChange={setOpen}
        actions={
          <>
            {project.status === 'open' && (
              <Button asChild variant="ghost" size="sm" icon="git-branch">
                <a href={project.repository} rel="noopener">
                  GitHub
                </a>
              </Button>
            )}
            {call}
            <ThemeSwitch variant="mini" />
          </>
        }
        renderLink={(entry, props) => <NextLink href={entry.href} {...props} />}
      />
    </StickyBar>
  );
}
