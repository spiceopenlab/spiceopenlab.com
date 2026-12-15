import { Grid } from '@spiceopenlab/ui/grid';
import { Hero } from '@spiceopenlab/ui/hero';
import { Page } from '@spiceopenlab/ui/page';
import { Section } from '@spiceopenlab/ui/section';
import { Stack } from '@spiceopenlab/ui/stack';
import { Text } from '@spiceopenlab/ui/text';
import type { Metadata } from 'next';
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

/** The index: what the lab is, every project as a card, about the lab, and what to do next. */
export default function IndexPage() {
  return (
    <Page>
      <Stack gap={12}>
        <Hero size="poster" kicker={LAB.kicker} title={LAB.name} lede={LAB.lede} />
        <Section title="Projects" headingLevel={2}>
          <Grid as="ul" cols={3} min="field">
            {PROJECTS.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </Grid>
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
