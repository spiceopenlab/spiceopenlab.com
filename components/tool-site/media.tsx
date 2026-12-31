import { Picture } from '@spiceopenlab/ui/picture';
import type { SpotlightItem } from '@spiceopenlab/ui/spotlight';
import { Terminal } from '@spiceopenlab/ui/terminal';
import { VideoLoop } from '@spiceopenlab/ui/video-loop';
import type { ReactNode } from 'react';
import { type MediaEntry, mediaById, mediaOf } from '../../content/media';
import type { LivePart, Project, ProjectMedia, TerminalCapture } from '../../content/project';
import { ThaliLive, ThaliModes, ThaliTokens } from '../thali-live';
import { MEDIA_RATIO } from './look';

// What a tool's site shows is a real run or Thali's own parts, never a stand-in: a file is drawn only when `content/media.ts`
// holds it for that tool (`mediaOf`), and a hero, a spotlight item or a tile whose file is not there yet draws no media at all.

/** The 16:10 shape as a CSS aspect ratio, for a still's frame. */
const ASPECT = '16 / 10';

/**
 * A tool's file of `content/media.ts` by its id, only if the list holds it for that tool and it can be drawn: a still, or a clip
 * with its poster (the loop's first frame, shown before it plays, under reduced motion and when it fails).
 */
export function fileOf(project: Pick<Project, 'slug'>, id: string): MediaEntry | undefined {
  const entry = mediaById(id, mediaOf(project.slug));
  return entry && (entry.kind === 'still' || entry.poster) ? entry : undefined;
}

/**
 * A file of `fileOf` as the site shows it: a clip as the kit's VideoLoop over its poster (`priority` for the one above the fold),
 * a still as the kit's Picture; each fills its box at 16:10.
 */
export function FileView({ entry, priority = false }: { entry: MediaEntry; priority?: boolean }) {
  if (entry.kind === 'clip')
    return <VideoLoop src={entry.src} poster={{ src: entry.poster ?? '', alt: entry.alt }} ratio={MEDIA_RATIO} priority={priority} />;
  return (
    <Picture
      src={entry.src}
      alt={entry.alt}
      aspect={ASPECT}
      fit="cover"
      imageProps={{ width: entry.width, height: entry.height }}
    />
  );
}

/**
 * The box of a Spotlight: 16:10 once one of its media is a recorded file, which has no height until it loads. Live parts and
 * terminals have a height of their own, so a box of those alone takes it and shows them whole at every width.
 */
export function boxRatio(media: readonly Pick<ProjectMedia, 'kind'>[]): number | 'auto' {
  return media.every(({ kind }) => kind === 'live' || kind === 'terminal') ? 'auto' : MEDIA_RATIO;
}

/** Thali's live parts, by their id. */
export function LiveView({ id }: { id: LivePart }) {
  if (id === 'thali-tokens') return <ThaliTokens />;
  if (id === 'thali-modes') return <ThaliModes />;
  return <ThaliLive />;
}

/** A terminal capture as the kit's Terminal, still, named by what ran it. */
export function CaptureView({ terminal, label }: { terminal: TerminalCapture; label: string }) {
  return <Terminal lines={terminal.lines} label={`${label}: a real run of ${terminal.capturedWith}`} />;
}

/** What a spotlight item or a tile shows, or nothing when its file is not in the tool's media yet. */
export function mediaNode(project: Pick<Project, 'slug'>, media: ProjectMedia, label: string): ReactNode {
  if (media.kind === 'live') return <LiveView id={media.id} />;
  if (media.kind === 'terminal')
    return media.terminal.lines.length > 0 ? <CaptureView terminal={media.terminal} label={label} /> : null;
  const entry = fileOf(project, media.id);
  return entry ? <FileView entry={entry} /> : null;
}

/**
 * The Spotlight's items: each of the tool's spotlights whose media the site can draw, in order. While a file is not recorded yet
 * its item is left out rather than shown with an empty box; with its media pending, a tool has none.
 */
export function spotlightItemsOf(project: Project): SpotlightItem[] {
  return (project.spotlights ?? []).flatMap((spotlight) => {
    const media = mediaNode(project, spotlight.media, spotlight.title);
    return media ? [{ id: spotlight.id, title: spotlight.title, description: spotlight.description, media }] : [];
  });
}
