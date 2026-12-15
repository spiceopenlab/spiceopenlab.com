import { Columns } from '@spiceopenlab/ui/columns';
import { Heading } from '@spiceopenlab/ui/heading';
import { Lede } from '@spiceopenlab/ui/lede';
import { Hero } from '@spiceopenlab/ui/hero';
import { Page } from '@spiceopenlab/ui/page';
import { Row } from '@spiceopenlab/ui/row';
import { Section } from '@spiceopenlab/ui/section';
import { Stack } from '@spiceopenlab/ui/stack';
import { Text } from '@spiceopenlab/ui/text';
import { ThemeProvider } from '@spiceopenlab/ui/theme-provider';
import type { Project } from '../content/project';
import { KitSpecimens } from './kit-specimens';
import { ProjectNextStep } from './next-step';
import { ProjectMark } from './project-mark';
import { StatusTag } from './status-tag';

/**
 * A project's home page, in this order: what it is (its mark and status over the title, the one line, on the brand band beside
 * the project at work in an example agent session), who it is for, what it does, how it works, who builds it, and what to do next.
 * The page wears the project's own theme (the kit's ThemeProvider, keeping the reader's mode); the lab's header and footer stay
 * in the site's.
 */
export function ProjectPage({ project }: { project: Project }) {
  return (
    <ThemeProvider theme={project.slug}>
      <Page>
        <Stack gap={12}>
          <Hero
            band
            bleed
            size="poster"
            kicker={
              <Row as="span" gap={3} align="center" wrap>
                <ProjectMark project={project} size="xl" />
                <StatusTag status={project.status} />
              </Row>
            }
            title={project.name}
            lede={
              <Stack as="span" gap={3}>
                <Text as="span" block size="inherit" tone="inherit">
                  {project.oneLine}
                </Text>
                <Text as="span" block size="body" tone="inherit">
                  {project.audience}
                </Text>
              </Stack>
            }
          />
          <Section title="What it does" headingLevel={2} entrance>
            <Stack gap={8}>
              <Lede>{project.summary}</Lede>
              <Columns cols={project.features.length % 3 === 0 ? 3 : 2} as="ul">
                {project.features.map((feature) => (
                  <Stack key={feature.title} as="li" gap={2}>
                    <Heading level={3}>{feature.title}</Heading>
                    <Text tone="muted">{feature.body}</Text>
                  </Stack>
                ))}
              </Columns>
            </Stack>
          </Section>
          <Section title="How it works" headingLevel={2} variant="tint" entrance>
            <Stack as="ol" marker="decimal" gap={3} measure="prose">
              {project.howItWorks.map((step) => (
                <Text key={step} as="li">
                  {step}
                </Text>
              ))}
            </Stack>
          </Section>
          {project.slug === 'thali' && <KitSpecimens />}
          <Section title="Who builds it" headingLevel={2} entrance>
            <Text measure="prose">{project.builtBy}</Text>
          </Section>
          <ProjectNextStep project={project} />
        </Stack>
      </Page>
    </ThemeProvider>
  );
}
