import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@spiceopenlab/ui/card';
import { Columns } from '@spiceopenlab/ui/columns';
import { Grid, GridItem } from '@spiceopenlab/ui/grid';
import { Icon } from '@spiceopenlab/ui/icon';
import { Lede } from '@spiceopenlab/ui/lede';
import { LogoStrip } from '@spiceopenlab/ui/logo-strip';
import { Page } from '@spiceopenlab/ui/page';
import { ScreenFrame } from '@spiceopenlab/ui/screen-frame';
import { Section } from '@spiceopenlab/ui/section';
import { Spotlight } from '@spiceopenlab/ui/spotlight';
import { Stack } from '@spiceopenlab/ui/stack';
import { Terminal } from '@spiceopenlab/ui/terminal';
import { Text } from '@spiceopenlab/ui/text';
import { Time } from '@spiceopenlab/ui/time';
import { FEATURE_SPAN, LIMITS, type Project, type ProjectFeature, type TerminalCapture } from '../../content/project';
import { GetIt, ToolHero } from './hero';
import { lookOf } from './look';
import { boxRatio, mediaNode, spotlightItemsOf } from './media';

/** Works with: the names in words, only for 4 to 8 of them (fewer look thin, and the strip is left out). */
function WorksWith({ project }: { project: Project }) {
  const names = project.worksWith ?? [];
  if (names.length < LIMITS.worksWithMin || names.length > LIMITS.worksWithMax) return null;
  return (
    <Stack gap={4}>
      {/* The stack stretches the strip to the column: the strip lays its marks out by its own width (a row, or three to a row in a
          narrow column), and a centred stack would shrink it to its widest mark, one a row. */}
      <Text size="small" tone="muted" align="center">
        Works with
      </Text>
      <LogoStrip label={`${project.name} works with`} motion="still">
        {names}
      </LogoStrip>
    </Stack>
  );
}

/** What it does: its summary, then the Spotlight of its three features with real media (none while its media are pending). */
function WhatItDoes({ project }: { project: Project }) {
  const items = spotlightItemsOf(project);
  return (
    <Section title="What it does" headingLevel={2}>
      <Stack gap={8}>
        <Lede>{project.summary}</Lede>
        {items.length > 0 && (
          <Spotlight
            items={items}
            mode={lookOf(project.slug).spotlight}
            ratio={boxRatio((project.spotlights ?? []).map(({ media }) => media))}
            label={`What ${project.name} does`}
          />
        )}
      </Stack>
    </Section>
  );
}

/** A tile's columns and rows in the bento, by its size. Its rows are always named: a cell with them has its card fill it. */
function spanOf(feature: ProjectFeature) {
  const { cols, rows } = FEATURE_SPAN[feature.size];
  return { span: cols === 2 ? 2 : undefined, rows: rows === 2 ? 2 : 1 } as const;
}

/** One feature as a lit tile: its icon, its title and its words; the first tile may hold a still or Thali's live parts. */
function Tile({ project, feature }: { project: Project; feature: ProjectFeature }) {
  const media = feature.media ? mediaNode(project, feature.media, feature.title) : null;
  return (
    <Card light>
      <CardHeader>
        <Stack gap={3}>
          <Icon name={feature.icon} size={24} tone="brand" />
          <CardTitle>{feature.title}</CardTitle>
        </Stack>
      </CardHeader>
      <CardContent>
        <Stack gap={4}>
          <CardDescription>{feature.body}</CardDescription>
          {media}
        </Stack>
      </CardContent>
    </Card>
  );
}

/**
 * Features, a bento: the kit's Grid of three columns with rows of a tile's height, each feature a lit Card in a cell of its size
 * (`one` a cell, `wide` two columns, `tall` two rows, `big` both), in the content's order; one column on a phone.
 */
function Features({ project }: { project: Project }) {
  return (
    <Section id="features" title="Features" headingLevel={2} entrance>
      <Grid as="ul" cols={3} min="tile" rowMin="tile">
        {project.features.map((feature) => (
          <GridItem key={feature.title} as="li" {...spanOf(feature)}>
            <Tile project={project} feature={feature} />
          </GridItem>
        ))}
      </Grid>
    </Section>
  );
}

/**
 * The line above the terminal: what ran it and on which day (the kit's Time, in one locale so the server's words are the
 * browser's); on a coming-soon tool, that it is the version SPICE used that day, which readers can run once the tool opens.
 */
function RunLine({ project, terminal }: { project: Project; terminal: TerminalCapture }) {
  return (
    <Text size="small" tone="muted">
      {`A real run of ${terminal.capturedWith}, on `}
      <Time value={terminal.capturedOn} mode="dateLong" locale="en-GB" />
      {project.status === 'open'
        ? '.'
        : `: the version SPICE used that day. You can run it yourself once ${project.name} opens.`}
    </Text>
  );
}

/** How it works: its steps in order, beside a real run of the tool, typed once as it comes into view. */
function HowItWorks({ project }: { project: Project }) {
  const steps = (
    <Stack as="ol" marker="decimal" gap={3} measure="prose">
      {project.howItWorks.map((step) => (
        <Text key={step} as="li">
          {step}
        </Text>
      ))}
    </Stack>
  );
  const terminal = project.terminal;
  return (
    <Section id="how" title="How it works" headingLevel={2} entrance>
      {terminal && terminal.lines.length > 0 ? (
        <Columns cols={2}>
          {steps}
          <Stack gap={3}>
            <RunLine project={project} terminal={terminal} />
            <ScreenFrame kind="terminal" title={terminal.capturedWith} ratio="auto">
              <Terminal
                lines={terminal.lines}
                play="type"
                copy={project.status === 'open'}
                label={`${project.name}, a real run`}
              />
            </ScreenFrame>
          </Stack>
        </Columns>
      ) : (
        steps
      )}
    </Section>
  );
}

/** Who it is for, and who built it. */
function WhoAndBy({ project }: { project: Project }) {
  return (
    <Columns cols={2}>
      <Section title="Who it is for" headingLevel={2} entrance>
        <Text measure="prose">{project.audience}</Text>
      </Section>
      <Section title="Who built it" headingLevel={2} entrance>
        <Text measure="prose">{project.builtBy}</Text>
      </Section>
    </Columns>
  );
}

/**
 * A tool's own site, at `/` of its host, in its theme from the header down (the shell's): the billboard, works with, what it
 * does, its features, how it works, who it is for and who built it, and the closing call. A coming-soon tool shows no repository,
 * licence or install line anywhere; while its media are pending, no hero media, spotlight or terminal, and its words, bento and
 * steps stay.
 */
export function ToolSite({ project }: { project: Project }) {
  return (
    <Page padded={false}>
      <Stack gap="landing">
        <ToolHero project={project} look={lookOf(project.slug)} />
        <WorksWith project={project} />
        <WhatItDoes project={project} />
        <Features project={project} />
        <HowItWorks project={project} />
        <WhoAndBy project={project} />
        <GetIt project={project} />
      </Stack>
    </Page>
  );
}
