import { Code } from '@spiceopenlab/ui/code';
import { Link } from '@spiceopenlab/ui/link';
import { Section } from '@spiceopenlab/ui/section';
import { Stack } from '@spiceopenlab/ui/stack';
import { Text } from '@spiceopenlab/ui/text';
import { LAB } from '../content/lab';
import type { OpenProject, Project } from '../content/project';

/** The lab's two ways to follow along: its GitHub organisation and SPICE. No form, no tracking. */
function FollowLinks() {
  return (
    <Stack gap={2} align="start">
      <Link variant="standalone" icon="git-branch" href={LAB.next.follow.href} external>
        {LAB.next.follow.label}
      </Link>
      <Link variant="standalone" href={LAB.next.spice.href} external>
        {LAB.next.spice.label}
      </Link>
    </Stack>
  );
}

/** An open project's next step: its install command, its repository and its licence. */
function GetStarted({ project }: { project: OpenProject }) {
  return (
    <Section title="Get started" headingLevel={2} entrance>
      <Stack gap={4}>
        <Code prompt label="Install">
          {project.install}
        </Code>
        <Link variant="standalone" icon="git-branch" href={project.repository} external>
          {`${project.name} on GitHub`}
        </Link>
        <Text tone="muted">{`Licence: ${project.licence}`}</Text>
      </Stack>
    </Section>
  );
}

/** What a reader does next on a project's page: get it once it is open, follow the lab until then. */
export function ProjectNextStep({ project }: { project: Project }) {
  if (project.status === 'open') return <GetStarted project={project} />;
  return (
    <Section title={LAB.next.title} headingLevel={2} entrance>
      <Stack gap={4}>
        <Text>{LAB.next.comingSoon}</Text>
        <FollowLinks />
      </Stack>
    </Section>
  );
}

/** The index's closing section: where the code is, and the lab's two links. */
export function LabNextStep({ projects }: { projects: readonly Project[] }) {
  const allComingSoon = projects.every((project) => project.status === 'coming-soon');
  return (
    <Section title={LAB.next.title} headingLevel={2} entrance>
      <Stack gap={4}>
        <Text>{allComingSoon ? LAB.next.comingSoon : LAB.next.someOpen}</Text>
        <FollowLinks />
      </Stack>
    </Section>
  );
}
