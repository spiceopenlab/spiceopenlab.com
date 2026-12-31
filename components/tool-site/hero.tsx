import { Ambient } from '@spiceopenlab/ui/ambient';
import { Announcement } from '@spiceopenlab/ui/announcement';
import { Button } from '@spiceopenlab/ui/button';
import { Code } from '@spiceopenlab/ui/code';
import { Hero } from '@spiceopenlab/ui/hero';
import { Row } from '@spiceopenlab/ui/row';
import { ScreenFrame } from '@spiceopenlab/ui/screen-frame';
import { Section } from '@spiceopenlab/ui/section';
import type { ReactNode } from 'react';
import { LAB } from '../../content/lab';
import { heroOf, type OpenProject, type Project } from '../../content/project';
import { statusTag } from '../../content/status';
import { type ToolLook, MEDIA_RATIO } from './look';
import { FileView, fileOf, LiveView } from './media';

/** The lab's home, the way to the other two tools. */
const LAB_HOME = `${LAB.origin}/`;

/**
 * The news above the headline. Open: "Open source", its licence on GitHub, to its repository. Coming soon: "Coming soon", and the
 * lab on GitHub, as a coming-soon tool names no repository.
 */
function News({ project }: { project: Project }) {
  const badge = statusTag(project.status).label;
  if (project.status === 'open')
    return (
      <Announcement href={project.repository} badge={badge}>
        {`${project.licence} licence, on GitHub`}
      </Announcement>
    );
  return (
    <Announcement href={LAB.next.follow.href} badge={badge}>
      Follow the lab on GitHub
    </Announcement>
  );
}

/** An open tool's install command, as the kit's Code with its prompt sign and Copy. */
function Install({ project, label }: { project: OpenProject; label?: string }) {
  return (
    <Code prompt label={label} wrap>
      {project.install}
    </Code>
  );
}

/** Its repository, as an outline pill. */
function Repository({ project, children }: { project: OpenProject; children: ReactNode }) {
  return (
    <Button asChild variant="outline" size="lg" shape="pill" icon="git-branch">
      <a href={project.repository} rel="noopener">
        {children}
      </a>
    </Button>
  );
}

/** An open tool's two ways in, side by side: its install command, and its repository at a button's own height beside it. */
function WaysIn({ project, label, children }: { project: OpenProject; label?: string; children: ReactNode }) {
  return (
    <Row wrap gap={3} align="center" justify="center">
      <Install project={project} label={label} />
      <Repository project={project}>{children}</Repository>
    </Row>
  );
}

/**
 * The billboard's two actions. Open: its install command, then GitHub. Coming soon: what it does on this page, and the lab's
 * other tools; never an install line or a repository.
 */
function Actions({ project }: { project: Project }) {
  if (project.status === 'open')
    return <WaysIn project={project}>GitHub</WaysIn>;
  return (
    <>
      <Button asChild variant="primary" size="lg" shape="pill" iconEnd="arrow-down">
        <a href="#features">See it work</a>
      </Button>
      <Button asChild variant="outline" size="lg" shape="pill">
        <a href={LAB_HOME}>See the other tools</a>
      </Button>
    </>
  );
}

/**
 * The hero's media, in a lit window: Thali's live parts in an app window, whole at their own height and with no fade, as their
 * tabs sit at its foot; another tool's clip in a browser window that fades into the page, its bar the address the run used.
 * Nothing while its media are pending or its clip is not recorded yet.
 */
function heroMedia(project: Project): ReactNode {
  const media = heroOf(project);
  if (media?.kind === 'live')
    return (
      <ScreenFrame
        kind="app"
        title={project.name}
        label={`${project.name}'s own parts, rendered live`}
        light="glow"
        ratio="auto"
      >
        <LiveView id={media.id} />
      </ScreenFrame>
    );
  const entry = media ? fileOf(project, media.id) : undefined;
  if (!entry) return undefined;
  return (
    <ScreenFrame kind="browser" address={entry.address} light="glow" fade="bottom" ratio={MEDIA_RATIO}>
      <FileView entry={entry} priority />
    </ScreenFrame>
  );
}

/**
 * The tool's billboard: the stage hero over its own lit ground (Tabrika a grid, Pepper a mesh, Thali dots), with the news, its
 * headline (the page's one h1), its one line, two actions and the tool at work under them.
 */
export function ToolHero({ project, look }: { project: Project; look: ToolLook }) {
  return (
    <Ambient pattern={look.ground} bleed>
      <Hero
        variant="stage"
        size="billboard"
        announcement={<News project={project} />}
        title={project.headline}
        lede={project.oneLine}
        actions={<Actions project={project} />}
        media={heroMedia(project)}
      />
    </Ambient>
  );
}

/**
 * Get it, the closing call: a night band with one soft light round a centred hero. Open: its install command, its repository and
 * its licence. Coming soon: the code is private until it is ready, and one way to follow the lab.
 */
export function GetIt({ project }: { project: Project }) {
  const call =
    project.status === 'open' ? (
      <Hero
        headingLevel={2}
        size="poster"
        align="center"
        title={`Get ${project.name}`}
        lede={`Open source, under the ${project.licence} licence.`}
        actions={<WaysIn project={project} label="Install">{`${project.name} on GitHub`}</WaysIn>}
      />
    ) : (
      <Hero
        headingLevel={2}
        size="poster"
        align="center"
        kicker={project.name}
        title={statusTag(project.status).label}
        lede={LAB.next.comingSoon}
        actions={
          <Button asChild variant="secondary" size="lg" shape="pill" icon="git-branch">
            <a href={LAB.next.follow.href} rel="noopener">
              {LAB.next.follow.label}
            </a>
          </Button>
        }
      />
    );
  return (
    <Section id="get" variant="tint" tone="night">
      <Ambient pattern="glow" place="center">
        {call}
      </Ambient>
    </Section>
  );
}
