import { Card, CardContent, CardDescription, CardHeader, CardLink, CardTitle } from '@spiceopenlab/ui/card';
import { Row } from '@spiceopenlab/ui/row';
import NextLink from 'next/link';
import type { Project } from '../content/project';
import { projectHref } from '../content/projects';
import { ProjectMark } from './project-mark';
import { StatusTag } from './status-tag';

/** One project on the index: its mark and status, its name as the card's link, and its one line. */
export function ProjectCard({ project }: { project: Project }) {
  return (
    <Card as="li">
      <CardHeader>
        <Row gap={3} justify="between" align="center" wrap>
          <ProjectMark project={project} size="lg" />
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
  );
}
