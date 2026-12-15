import { Button } from '@spiceopenlab/ui/button';
import { Columns } from '@spiceopenlab/ui/columns';
import { Grid } from '@spiceopenlab/ui/grid';
import { Heading } from '@spiceopenlab/ui/heading';
import { Hero } from '@spiceopenlab/ui/hero';
import { Icon } from '@spiceopenlab/ui/icon';
import { Page } from '@spiceopenlab/ui/page';
import { Row } from '@spiceopenlab/ui/row';
import { Section } from '@spiceopenlab/ui/section';
import { Stack } from '@spiceopenlab/ui/stack';
import { Text } from '@spiceopenlab/ui/text';
import type { Metadata } from 'next';
import { AgentSession } from '../components/agent-session';
import { LabNextStep } from '../components/next-step';
import { ProjectCard } from '../components/project-card';
import { LAB } from '../content/lab';
import { PROJECTS } from '../content/projects';

export const metadata: Metadata = {
  title: { absolute: LAB.title },
  description: LAB.description,
  alternates: { canonical: '/' },
  openGraph: { siteName: LAB.name, title: LAB.title, description: LAB.description, type: 'website', url: '/' },
  twitter: { card: 'summary', title: LAB.title, description: LAB.description },
};

/**
 * The index: the AI team's tools in the open, beside an agent at work with them on the brand band; the three tools as cards;
 * how the team works; about the lab; and what to do next.
 */
export default function IndexPage() {
  return (
    <Page>
      <Stack gap={12}>
        <Hero
          band
          bleed
          size="poster"
          variant="split"
          kicker={LAB.kicker}
          title={LAB.headline}
          lede={LAB.lede}
          actions={
            <Row gap={3} wrap>
              <Button asChild variant="secondary">
                <a href={LAB.actions.projects.href}>{LAB.actions.projects.label}</a>
              </Button>
              <Button asChild variant="outline">
                <a href={LAB.actions.github.href} rel="noopener">
                  {LAB.actions.github.label}
                </a>
              </Button>
            </Row>
          }
          media={<AgentSession />}
        />
        <Section id={LAB.projects.id} title={LAB.projects.title} headingLevel={2}>
          <Grid as="ul" cols={3} min="field">
            {PROJECTS.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </Grid>
        </Section>
        <Section title={LAB.howWeWork.title} headingLevel={2}>
          <Columns cols={3} as="ul">
            {LAB.howWeWork.points.map((point) => (
              <Stack key={point.title} as="li" gap={2}>
                <Icon name={point.icon} size={24} tone="brand" />
                <Heading level={3}>{point.title}</Heading>
                <Text tone="muted">{point.body}</Text>
              </Stack>
            ))}
          </Columns>
        </Section>
        <Section id={LAB.about.id} title={LAB.about.title} headingLevel={2}>
          <Stack gap={4} measure="prose">
            {LAB.about.paragraphs.map((paragraph) => (
              <Text key={paragraph}>{paragraph}</Text>
            ))}
          </Stack>
        </Section>
        <LabNextStep projects={PROJECTS} />
      </Stack>
    </Page>
  );
}
