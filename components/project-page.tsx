import { Columns } from '@spiceopenlab/ui/columns';
import { Heading } from '@spiceopenlab/ui/heading';
import { Hero } from '@spiceopenlab/ui/hero';
import { Page } from '@spiceopenlab/ui/page';
import { Row } from '@spiceopenlab/ui/row';
import { Section } from '@spiceopenlab/ui/section';
import { Stack } from '@spiceopenlab/ui/stack';
import { Text } from '@spiceopenlab/ui/text';
import type { Project } from '../content/project';
import { AgentSession } from './agent-session';
import { KitSpecimens } from './kit-specimens';
import { ProjectNextStep } from './next-step';
import { ProjectMark } from './project-mark';
import { StatusTag } from './status-tag';

/**
 * A project's home page, in this order: what it is (its mark and status over the title, the one line, on the brand band beside
 * the project at work in an example agent session), who it is for, what it does, how it works, who builds it, and what to do next.
 */
export function ProjectPage({ project }: { project: Project }) {
  return (
    <Page>
      <Stack gap={12}>
        <Hero
          band
          bleed
          size="poster"
          variant="split"
          media={<AgentSession project={project} />}
          kicker={
            <Row as="span" gap={3} align="center" wrap>
              <ProjectMark project={project} size="xl" />
              <StatusTag status={project.status} />
            </Row>
          }
          title={project.name}
          lede={
            <>
              <Text as="span" block size="inherit" tone="default">
                {project.oneLine}
              </Text>
              <Text as="span" block size="body">
                {project.audience}
              </Text>
            </>
          }
        />
        <Section title="What it does" headingLevel={2} description={project.summary}>
          <Columns cols={project.features.length % 3 === 0 ? 3 : 2} as="ul">
            {project.features.map((feature) => (
              <Stack key={feature.title} as="li" gap={2}>
                <Heading level={3}>{feature.title}</Heading>
                <Text tone="muted">{feature.body}</Text>
              </Stack>
            ))}
          </Columns>
        </Section>
        <Section title="How it works" headingLevel={2}>
          <Stack as="ol" marker="decimal" gap={3} measure="prose">
            {project.howItWorks.map((step) => (
              <Text key={step} as="li">
                {step}
              </Text>
            ))}
          </Stack>
        </Section>
        {project.slug === 'design-system' && <KitSpecimens />}
        <Section title="Who builds it" headingLevel={2}>
          <Text measure="prose">{project.builtBy}</Text>
        </Section>
        <ProjectNextStep project={project} />
      </Stack>
    </Page>
  );
}
