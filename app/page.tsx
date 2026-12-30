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
import { LabNextStep } from '../components/next-step';
import { ProjectCard } from '../components/project-card';
import { ProjectPage } from '../components/project-page';
import { LAB } from '../content/lab';
import { PROJECTS } from '../content/projects';
import { siteOf } from '../content/sites';

/** The host's home page: its own title and words, at its own address. */
export function generateMetadata(): Metadata {
  const site = siteOf();
  return {
    title: { absolute: site.title },
    description: site.description,
    alternates: { canonical: '/' },
    openGraph: { siteName: site.name, title: site.title, description: site.description, type: 'website', url: '/' },
    twitter: { card: 'summary', title: site.title, description: site.description },
  };
}

/**
 * The home page of the host this build is for: on www the lab's index; on a tool's own host, that tool's project page, as www
 * draws it at its own path.
 */
export default function IndexPage() {
  const site = siteOf();
  if (site.project) return <ProjectPage project={site.project} />;
  return <LabIndex />;
}

/**
 * The lab's index: the AI team's tools in the open, on the brand band; the three tools as cards, each in its own theme; how the
 * team works, on a quiet band; about the lab, its title beside its words; and what to do next. Each section rises into place once
 * as it scrolls in (the kit's entrance: at once with no script or under reduced motion).
 */
function LabIndex() {
  return (
    <Page>
      <Stack gap={12}>
        <Hero
          band
          bleed
          size="poster"
          align="center"
          kicker={LAB.kicker}
          title={LAB.headline}
          lede={LAB.lede}
          actions={
            <Row gap={3} wrap>
              <Button asChild variant="secondary" size="lg" shape="pill" iconEnd="arrow-down">
                <a href={LAB.actions.projects.href}>{LAB.actions.projects.label}</a>
              </Button>
              <Button asChild variant="outline" size="lg" shape="pill" icon="git-branch">
                <a href={LAB.actions.github.href} rel="noopener">
                  {LAB.actions.github.label}
                </a>
              </Button>
            </Row>
          }
        />
        <Section id={LAB.projects.id} title={LAB.projects.title} headingLevel={2} entrance>
          <Grid as="ul" cols={3} min="field">
            {PROJECTS.map((project) => (
              <ProjectCard key={project.slug} project={project} />
            ))}
          </Grid>
        </Section>
        <Section title={LAB.howWeWork.title} headingLevel={2} variant="tint" entrance>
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
        <Section id={LAB.about.id} title={LAB.about.title} headingLevel={2} layout="annotated" entrance>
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
