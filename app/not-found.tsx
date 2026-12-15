import { Link } from '@spiceopenlab/ui/link';
import { Page } from '@spiceopenlab/ui/page';
import { Stack } from '@spiceopenlab/ui/stack';
import { SystemPage } from '@spiceopenlab/ui/system-page';
import type { Metadata } from 'next';
import NextLink from 'next/link';
import { LAB } from '../content/lab';
import { PROJECTS, projectHref } from '../content/projects';

export const metadata: Metadata = {
  title: 'Page not found',
  description: `This page does not exist on ${LAB.name}.`,
};

/** The not-found page: the kit's not-found wall with its way home, and a link to each project. */
export default function NotFound() {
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
