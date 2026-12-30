import { Link } from '@spiceopenlab/ui/link';
import { Page } from '@spiceopenlab/ui/page';
import { Stack } from '@spiceopenlab/ui/stack';
import { SystemPage } from '@spiceopenlab/ui/system-page';
import type { Metadata } from 'next';
import NextLink from 'next/link';
import { LAB } from '../content/lab';
import { PROJECTS, projectHref } from '../content/projects';
import { siteOf } from '../content/sites';

export function generateMetadata(): Metadata {
  return {
    title: 'Page not found',
    description: `This page does not exist on ${siteOf().name}.`,
  };
}

/**
 * The not-found page: the kit's not-found wall with its way home. On www, a link to each project; on a tool's own host, a link to
 * the lab, as the lab's project pages are not on it.
 */
export default function NotFound() {
  const site = siteOf();
  if (site.project)
    return (
      <Page>
        <SystemPage
          kind="not-found"
          title="This page is not here"
          description={`The address may be mistyped, or the page has moved. Go home to ${site.name}, or to the lab.`}
          homeHref="/"
        >
          <Stack as="nav" aria-label={LAB.name} gap={2} align="center">
            <Link variant="standalone" asChild>
              <NextLink href={`${LAB.origin}/`}>{LAB.name}</NextLink>
            </Link>
          </Stack>
        </SystemPage>
      </Page>
    );
  return (
    <Page>
      <SystemPage
        kind="not-found"
        title="This page does not exist"
        description="The address may be mistyped, or the page has moved. Go home, or open one of the projects."
        homeHref="/"
      >
        <Stack as="nav" aria-label="Projects" gap={2} align="center">
          {PROJECTS.map((project) => (
            <Link key={project.slug} variant="standalone" asChild>
              <NextLink href={projectHref(project)}>{project.name}</NextLink>
            </Link>
          ))}
        </Stack>
      </SystemPage>
    </Page>
  );
}
