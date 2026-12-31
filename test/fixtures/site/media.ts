// Stand-in media entries for the tests: the files they name are not in public/media/, and no test reads them. They let a tool's
// site, its content check and its first load be exercised before (and after) the real recordings are in content/media.ts.
import type { MediaEntry, MediaTool } from '../../../content/media';

const clip = (tool: MediaTool, what: string, alt: string, address: string): MediaEntry => ({
  id: `${tool}-${what}`,
  tool,
  kind: 'clip',
  src: `/media/${tool}/${tool}-${what}.mp4`,
  poster: `/media/${tool}/${tool}-${what}-poster.webp`,
  width: 1280,
  height: 800,
  alt,
  recordedWith: 'tabrika 0.6.4',
  recordedOn: '2026-12-16',
  address,
});

const still = (tool: MediaTool, what: string, alt: string): MediaEntry => ({
  id: `${tool}-${what}`,
  tool,
  kind: 'still',
  src: `/media/${tool}/${tool}-${what}.webp`,
  width: 960,
  height: 600,
  alt,
  recordedWith: 'tabrika 0.6.4',
  recordedOn: '2026-12-16',
});

/** What Tabrika's site shows, as the media table lists it. */
export const TABRIKA_MEDIA: readonly MediaEntry[] = [
  clip('tabrika', 'hero', "An agent's background tab opens Tabrika's README and its latest release.", 'github.com/spiceopenlab/tabrika'),
  clip('tabrika', 'tab', 'Clicks answered at once in a background tab on example.com.', 'example.com'),
  still('tabrika', 'group', "A browser window with the agents' tab group collapsed at the end of the tab strip."),
];

/** What Pepper's site shows once its media are recorded. */
export const PEPPER_MEDIA: readonly MediaEntry[] = [
  clip('pepper', 'hero', 'An example folder published to a local Pepper, then its page opening.', 'localhost:8787'),
  still('pepper', 'page', 'The published example page, in the browser.'),
  still('pepper', 'share', 'The share dialog with ada@example.com as a viewer and an end date.'),
  still('pepper', 'app', "An example page with a form and its table, from Pepper's app template."),
];

/**
 * The hero clip of the content check's example projects, whose slug is no tool's: the check reads the list by id and by the
 * slug, never by the tool's name, so the entry's `tool` is the example's.
 */
export const EXAMPLE_MEDIA: readonly MediaEntry[] = [
  { ...clip('tabrika', 'hero', 'The example project at work, as its hero clip shows it.', 'example.com'), id: 'example-hero', tool: 'example' as MediaTool },
];

/** Every stand-in entry, in one list. */
export const FIXTURE_MEDIA: readonly MediaEntry[] = [...TABRIKA_MEDIA, ...PEPPER_MEDIA, ...EXAMPLE_MEDIA];
