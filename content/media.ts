// The tool sites' media: clips and stills of real runs, one entry each, served from `public/media/<tool>/` and encoded there by
// `scripts/media/encode.mjs` from a raw recording or screenshot kept outside the repository. A clip is an MP4 with a WebP poster
// beside it; a still is a WebP. Every file under `public/media/` is named by an entry, and each tool's host serves its own folder
// alone. A terminal capture and Thali's live parts are not files: they live in the tool's content file, beside what shows them.

/** The tools whose sites show media, each a folder of `public/media/`. */
export const MEDIA_TOOLS = ['pepper', 'tabrika', 'thali'] as const;

export type MediaTool = (typeof MEDIA_TOOLS)[number];

export type MediaKind = 'clip' | 'still';

export type MediaEntry = {
  /** `<tool>-<what>`, the file's name without its extension: what a hero, a spotlight or a tile names. */
  id: string;
  /** The tool it shows: its host alone serves it. */
  tool: MediaTool;
  kind: MediaKind;
  /** The file: `/media/<tool>/<id>.mp4` for a clip, `/media/<tool>/<id>.webp` for a still. */
  src: string;
  /** A clip's poster, `/media/<tool>/<id>-poster.webp`: shown before it plays, under reduced motion and when it fails. */
  poster?: string;
  /** Its size in pixels, 16:10: 1280 × 800, or 960 × 600 when its frames came at scale 1. */
  width: number;
  height: number;
  /** What it shows, for a reader who cannot see it: 10 to 140 characters. */
  alt: string;
  /** The tool and version that recorded it, `<name> <semver>`. */
  recordedWith: string;
  /** The day it was recorded, `YYYY-MM-DD`. */
  recordedOn: string;
  /** The address its tab showed, the words of a browser frame's bar: a public page, example.com or localhost. */
  address?: string;
};

/**
 * Every clip and still the sites show. An entry is added with its files, once its recording is made and watched whole; a
 * tool's content that names an id this list lacks fails the content check, so a site never ships a missing file.
 */
export const MEDIA: readonly MediaEntry[] = [];

export const MEDIA_LIMITS = {
  /** The widths a clip, a poster or a still is encoded at; its height is 10/16 of it. */
  widths: [1280, 960],
  clipsPerTool: 2,
  altMin: 10,
  altMax: 140,
  clipSeconds: 12,
  clipBytes: 2_500_000,
  pictureBytes: 150_000,
  toolBytes: 6_000_000,
  totalBytes: 15_000_000,
} as const;

/** `<name> <semver>`: what a recording or a terminal capture came from (`tabrika 0.6.4`, `@spiceopenlab/ui 0.91.4`). */
export const NAME_VERSION =
  /^(?:@[a-z0-9][a-z0-9._-]*\/)?[A-Za-z0-9][A-Za-z0-9._-]* (?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/** The latest calendar day anywhere on Earth (UTC+14), so a capture made today in any time zone is never "after" the build. */
export function latestToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 14 * 3_600_000).toISOString().slice(0, 10);
}

/** A real day, written `YYYY-MM-DD`. */
export function isDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** The sites, the only spiceopenlab.com names a capture may show. */
const SITE_HOSTS = new Set([
  'www.spiceopenlab.com',
  'pepper.spiceopenlab.com',
  'tabrika.spiceopenlab.com',
  'thali.spiceopenlab.com',
]);

/** The public example hosts a recording may show, each with its subdomains. */
const EXAMPLE_HOSTS = ['example.com', 'iana.org'];

const URL_HOST = /\b[a-z][a-z0-9+.-]*:\/\/([^\s/?#]+)([^\s]*)/gi;
const BARE_HOST =
  /(?<![\w.@/:-])((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|org|net|io|dev|ai|co|work|page|site|xyz|cloud|info|tech|team|link|mu))(?![\w-])(\/[^\s]*)?/gi;

/** Every host a line names, with the path after it: from an address (`https://host/path`) or a bare name (`github.com/x`). */
export function hostsIn(text: string): { host: string; path: string }[] {
  const found: { host: string; path: string }[] = [];
  const rest = text.replace(URL_HOST, (_match, authority: string, path: string) => {
    const host = authority.replace(/^.*@/, '').replace(/:\d*$/, '');
    found.push({ host: host.toLowerCase().replace(/\.$/, ''), path });
    return ' ';
  });
  for (const match of rest.matchAll(BARE_HOST))
    found.push({ host: (match[1] ?? '').toLowerCase().replace(/\.$/, ''), path: match[2] ?? '' });
  return found;
}

/**
 * Whether a capture may show this host: localhost, example.com and iana.org (and their subdomains), the four sites, and
 * GitHub under `github.com/spiceopenlab` alone.
 */
export function isPublicHost(host: string, path = ''): boolean {
  if (host === 'localhost' || SITE_HOSTS.has(host)) return true;
  if (EXAMPLE_HOSTS.some((example) => host === example || host.endsWith(`.${example}`))) return true;
  if (host === 'github.com' || host === 'www.github.com') return /^\/spiceopenlab(?:[/?#]|$)/i.test(path);
  return false;
}

/** The hosts of a line that a capture may not show. */
export function privateHostsIn(text: string): string[] {
  return hostsIn(text)
    .filter(({ host, path }) => !isPublicHost(host, path))
    .map(({ host, path }) => `${host}${path}`);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const isTool = (value: unknown): value is MediaTool => (MEDIA_TOOLS as readonly unknown[]).includes(value);

/** One entry's problems, each naming its id; the files themselves are read by the media test. */
function checkEntry(entry: unknown, index: number, today: string): string[] {
  if (!isRecord(entry)) return [`media #${index + 1} is not an entry`];
  const id = isText(entry.id) ? entry.id : `#${index + 1}`;
  const problems: string[] = [];
  const say = (problem: string) => problems.push(`media ${id}: ${problem}`);
  if (!isTool(entry.tool)) say(`tool "${String(entry.tool)}" must be one of ${MEDIA_TOOLS.join(', ')}`);
  const tool = isTool(entry.tool) ? entry.tool : '<tool>';
  if (typeof entry.id !== 'string' || !entry.id.startsWith(`${tool}-`) || !/^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(entry.id))
    say(`its id must be "${tool}-" and words in kebab case`);
  if (entry.kind === 'clip') {
    if (entry.src !== `/media/${tool}/${id}.mp4`) say(`a clip's src must be /media/${tool}/${id}.mp4`);
    if (entry.poster !== `/media/${tool}/${id}-poster.webp`) say(`a clip's poster must be /media/${tool}/${id}-poster.webp`);
  } else if (entry.kind === 'still') {
    if (entry.src !== `/media/${tool}/${id}.webp`) say(`a still's src must be /media/${tool}/${id}.webp`);
    if (entry.poster !== undefined) say('a still has no poster');
  } else say(`kind "${String(entry.kind)}" must be clip or still`);
  const widths: readonly unknown[] = MEDIA_LIMITS.widths;
  if (!widths.includes(entry.width) || entry.height !== (Number(entry.width) * 10) / 16)
    say(`its size must be 1280 × 800 or 960 × 600, not ${String(entry.width)} × ${String(entry.height)}`);
  const alt = typeof entry.alt === 'string' ? entry.alt.trim() : '';
  if (alt.length < MEDIA_LIMITS.altMin || alt.length > MEDIA_LIMITS.altMax)
    say(`alt is ${alt.length} characters, ${MEDIA_LIMITS.altMin} to ${MEDIA_LIMITS.altMax} expected`);
  if (typeof entry.recordedWith !== 'string' || !NAME_VERSION.test(entry.recordedWith))
    say(`recordedWith "${String(entry.recordedWith)}" must be <name> <semver>`);
  if (!isDay(entry.recordedOn) || entry.recordedOn > today)
    say(`recordedOn "${String(entry.recordedOn)}" must be a day (YYYY-MM-DD) no later than today`);
  if (entry.address !== undefined) {
    if (!isText(entry.address)) say('address must be words');
    else for (const host of privateHostsIn(entry.address)) say(`address shows ${host}, which no capture may show`);
  }
  return problems;
}

/**
 * Every problem with a list of media entries, by what the entries say (the files are the media test's): the id, the files'
 * names, the 16:10 size, the alt's length, what recorded it and when, the address, an id used twice, and at most two clips a
 * tool. An empty list when they are sound.
 */
export function checkMedia(entries: readonly unknown[], today: string = latestToday()): string[] {
  const problems = entries.flatMap((entry, index) => checkEntry(entry, index, today));
  const seen = new Set<string>();
  const clips = new Map<string, number>();
  for (const entry of entries) {
    if (!isRecord(entry)) continue;
    if (typeof entry.id === 'string') {
      if (seen.has(entry.id)) problems.push(`media ${entry.id}: its id is used twice`);
      seen.add(entry.id);
    }
    if (entry.kind === 'clip') clips.set(String(entry.tool), (clips.get(String(entry.tool)) ?? 0) + 1);
  }
  for (const [tool, count] of clips)
    if (count > MEDIA_LIMITS.clipsPerTool)
      problems.push(`media of ${tool}: ${count} clips, at most ${MEDIA_LIMITS.clipsPerTool}`);
  return problems;
}

/** The entry of an id, if the list holds it. */
export function mediaById(id: string, media: readonly MediaEntry[] = MEDIA): MediaEntry | undefined {
  return media.find((entry) => entry.id === id);
}

/** A tool's entries, in the list's order. */
export function mediaOf(tool: string, media: readonly MediaEntry[] = MEDIA): readonly MediaEntry[] {
  return media.filter((entry) => entry.tool === tool);
}
