import { Card, CardContent, CardDescription, CardHeader, CardLink, CardTitle } from '@spiceopenlab/ui/card';
import { Row } from '@spiceopenlab/ui/row';
import { Stack } from '@spiceopenlab/ui/stack';
import { ThemeProvider } from '@spiceopenlab/ui/theme-provider';
import NextLink from 'next/link';
import type { Project } from '../content/project';
import { projectHref } from '../content/projects';
import { ProjectMark } from './project-mark';
import { StatusTag } from './status-tag';

/**
 * One project on the index, in its own theme (the kit's ThemeProvider, keeping the reader's mode), edged in that theme's brand
 * line: its mark and status, its name
 * as the card's link, and its one line. The list item holds the theme's scope, so the list stays a list.
 */
export function ProjectCard({ project }: { project: Project }) {
  return (
    <Stack as="li">
      <ThemeProvider theme={project.slug}>
        <Card tone="brand">
          <CardHeader>
            <Row gap={3} justify="between" align="center" wrap>
              <ProjectMark project={project} size="xl" />
              <StatusTag status={project.status} />
            </Row>
            <CardTitle>
              <CardLink asChild>
                <NextLink href={projectHref(project)}>{project.name}</NextLink>
              </CardLink>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CardDescription>{project.oneLine}</CardDescription>
          </CardContent>
        </Card>
      </ThemeProvider>
    </Stack>
  );
}
