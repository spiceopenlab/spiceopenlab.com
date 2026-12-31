// One project of SPICE Open Lab, as its card, its home page and its own site show it. A project is "coming-soon" until its
// repository is open: then, and only then, it names its repository, its licence and its install command. `checkProject` refuses
// anything else, so a private repository is never linked. Every clip, still and terminal line it shows comes from a real run
// (`content/media.ts` lists the files); a coming-soon tool whose media are not recorded yet says so with `mediaPending`.
import { ICON_NAMES, type IconName } from '@spiceopenlab/ui/icon';
import { isDay, latestToday, MEDIA, type MediaEntry, NAME_VERSION, privateHostsIn } from './media';

export type ProjectStatus = 'coming-soon' | 'open';

export const STATUSES: readonly ProjectStatus[] = ['coming-soon', 'open'];

/** A picture the site serves from `public/`. */
export type ProjectImage = { src: string; alt: string; width: number; height: number };

/**
 * A feature's tile in the bento (the kit's Grid of three columns, one on a phone): `one` a cell, `wide` two columns, `tall` two
 * rows, `big` two columns and two rows.
 */
export type FeatureSize = 'one' | 'wide' | 'tall' | 'big';

export const FEATURE_SIZES: readonly FeatureSize[] = ['one', 'wide', 'tall', 'big'];

/** Each size's columns and rows. */
export const FEATURE_SPAN: Readonly<Record<FeatureSize, { cols: 1 | 2; rows: 1 | 2 }>> = {
  one: { cols: 1, rows: 1 },
  wide: { cols: 2, rows: 1 },
  tall: { cols: 1, rows: 2 },
  big: { cols: 2, rows: 2 },
};

/** The tool whose own parts the site renders live, its examples never recorded. */
export const LIVE_TOOL = 'thali';

/**
 * Thali's parts, rendered live: `thali-live` one settings card above tabs that set its theme (the hero, the band and the first
 * tile), `thali-tokens` the card in the four themes, `thali-modes` the card in light and in dark.
 */
export const LIVE_PARTS = ['thali-live', 'thali-tokens', 'thali-modes'] as const;

export type LivePart = (typeof LIVE_PARTS)[number];

/** One line of a terminal capture, as the kit's Terminal draws it: a command, what it printed, or a note. */
export type CaptureLine = { kind: 'input' | 'output' | 'comment'; text: string };

/** A terminal session copied from a real run, with the tool and version that ran it and the day. */
export type TerminalCapture = {
  /** 2 to 12 lines of at most 80 characters, in order. */
  lines: readonly CaptureLine[];
  /** `<name> <semver>` of what ran. */
  capturedWith: string;
  /** `YYYY-MM-DD`. */
  capturedOn: string;
};

/** A clip or a still of `content/media.ts`, by its id: the same tool's. */
export type FileMedia = { kind: 'file'; id: string };

/** A terminal capture, its id the media table's (`<slug>-<what>`). */
export type TerminalMedia = { kind: 'terminal'; id: string; terminal: TerminalCapture };

/** Thali's own parts, rendered live (Thali alone). */
export type LiveMedia = { kind: 'live'; id: LivePart };

/** What a hero, a spotlight item or a tile shows. */
export type ProjectMedia = FileMedia | TerminalMedia | LiveMedia;

export type ProjectFeature = {
  title: string;
  body: string;
  /** Its tile in the bento. */
  size: FeatureSize;
  /** The kit Icon beside its title: a name of the kit's registry. */
  icon: IconName;
  /** A still or live parts, on the first tile alone (`wide`, `tall` or `big`). */
  media?: FileMedia | LiveMedia;
};

/** One item of the site's Spotlight. */
export type ProjectSpotlight = {
  /** Unique within the tool: the item's key. */
  id: string;
  /** At most 32 characters. */
  title: string;
  /** At most 160 characters. */
  description: string;
  media: ProjectMedia;
};

type ProjectBase = {
  /** The page's path segment, equal to the content file's name. */
  slug: string;
  /** The display name, the same on the card, the menu, the footer, the not-found page and the title: 24 characters at most. */
  name: string;
  /** Its site's headline, the hero's one `h1` and its band's: 12 to 32 characters. */
  headline: string;
  /** The card's words and the hero's lede: 90 characters at most. */
  oneLine: string;
  /** The page's description: 320 characters at most. */
  summary: string;
  /** Who it is for, in one sentence. */
  audience: string;
  /** What it does: three to six, each a short title and a sentence, in the bento's order. */
  features: readonly ProjectFeature[];
  /** How it works, in short steps. */
  howItWorks: readonly string[];
  /** Who builds it. */
  builtBy: string;
  /** Works with: 4 to 8 names in words, each named in the tool's own README, each at most 24 characters; under 4, none. */
  worksWith?: readonly string[];
  /** The project's mark, a PNG or an SVG under `public/projects/`; with none, the kit's Avatar draws the initials. */
  mark?: ProjectImage;
  /** A picture of the project at work. */
  preview?: ProjectImage;
};

/** Its media are on its site: its hero (`heroOf`), three spotlights and its terminal, each from a real run. */
type WithMedia = {
  mediaPending?: false;
  spotlights: readonly ProjectSpotlight[];
  /** How it works, run for real. */
  terminal: TerminalCapture;
};

/**
 * A coming-soon tool whose media are not recorded yet: its site shows its words, its bento and its steps, and no hero media,
 * spotlight or terminal; its media come in a PR of their own.
 */
type MediaPending = { mediaPending: true; spotlights?: never; terminal?: never };

export type ComingSoonProject = ProjectBase &
  (WithMedia | MediaPending) & {
    status: 'coming-soon';
    repository?: never;
    licence?: never;
    install?: never;
  };

export type OpenProject = ProjectBase &
  WithMedia & {
    status: 'open';
    /** Under https://github.com/spiceopenlab/. */
    repository: string;
    /** An SPDX licence id. */
    licence: string;
    /** The command that installs it. */
    install: string;
  };

export type Project = ComingSoonProject | OpenProject;

export const LIMITS = {
  name: 24,
  oneLine: 90,
  summary: 320,
  featuresMin: 3,
  featuresMax: 6,
  headlineMin: 12,
  headlineMax: 32,
  spotlights: 3,
  spotlightTitle: 32,
  spotlightDescription: 160,
  terminalLinesMin: 2,
  terminalLinesMax: 12,
  terminalLine: 80,
  worksWithMin: 4,
  worksWithMax: 8,
  worksWithName: 24,
} as const;

/** Where an open project's code lives. */
export const REPOSITORY = /^https:\/\/github\.com\/spiceopenlab\/[A-Za-z0-9._-]+$/;

/** The SPDX ids of the open-source licences a project may carry. */
export const SPDX_LICENCES: ReadonlySet<string> = new Set([
  '0BSD',
  'AGPL-3.0-only',
  'AGPL-3.0-or-later',
  'Apache-2.0',
  'BSD-2-Clause',
  'BSD-3-Clause',
  'CC0-1.0',
  'GPL-3.0-only',
  'GPL-3.0-or-later',
  'ISC',
  'LGPL-3.0-only',
  'LGPL-3.0-or-later',
  'MIT',
  'MPL-2.0',
  'Unlicense',
]);

/**
 * What a tool's hero shows: Thali's live parts, another tool's clip `<slug>-hero` of `content/media.ts`; nothing while its media
 * are pending.
 */
export function heroOf(project: Pick<Project, 'slug' | 'mediaPending'>): FileMedia | LiveMedia | undefined {
  if (project.mediaPending) return undefined;
  if (project.slug === LIVE_TOOL) return { kind: 'live', id: 'thali-live' };
  return { kind: 'file', id: `${project.slug}-hero` };
}

/**
 * The cells a bento leaves empty, its tiles placed as the kit's Grid places them: in source order, each at the first place after
 * the one before it where it fits (no dense packing), a span clamped to the columns; the last row counts, so 0 means every row is
 * full.
 */
export function bentoHoles(sizes: readonly FeatureSize[], cols: number): number {
  const rows: boolean[][] = [];
  const taken = (row: number, col: number) => rows[row]?.[col] === true;
  let row = 0;
  let col = 0;
  for (const size of sizes) {
    const width = Math.min(FEATURE_SPAN[size].cols, cols);
    const height = cols > 1 ? FEATURE_SPAN[size].rows : 1;
    for (;;) {
      if (col + width > cols) {
        row += 1;
        col = 0;
        continue;
      }
      let fits = true;
      for (let r = row; r < row + height && fits; r += 1)
        for (let c = col; c < col + width && fits; c += 1) if (taken(r, c)) fits = false;
      if (fits) break;
      col += 1;
    }
    for (let r = row; r < row + height; r += 1) {
      const cells = rows[r] ?? [];
      for (let c = col; c < col + width; c += 1) cells[c] = true;
      rows[r] = cells;
    }
    col += width;
  }
  let holes = 0;
  for (let r = 0; r < rows.length; r += 1) for (let c = 0; c < cols; c += 1) if (!taken(r, c)) holes += 1;
  return holes;
}

const MARK = /^\/projects\/[a-z0-9-]+\.(?:png|svg)$/;
const KIT_ICONS: ReadonlySet<string> = new Set(ICON_NAMES);
const TERMINAL_KINDS: ReadonlySet<unknown> = new Set(['input', 'output', 'comment']);
/** A command that would install, fetch or add a tool: never on a coming-soon tool. */
const GETS_IT = /\b(?:install|add|clone|brew)\b/i;
/** The one address a capture may hold an `@` in. */
const EXAMPLE_ADDRESS = /ada@example\.com/gi;
/** An email address: a person's inbox never shows in a capture (the brief's no-person's-data line). A ref such as `@e1` or a scoped package
 * such as `@spiceopenlab/ui` is no address. */
const EMAIL_ADDRESS = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isSize = (value: unknown): value is FeatureSize => (FEATURE_SIZES as readonly unknown[]).includes(value);
const isLivePart = (value: unknown): value is LivePart => (LIVE_PARTS as readonly unknown[]).includes(value);

function checkImage(value: unknown, what: string, say: (problem: string) => void, png: boolean) {
  if (value === undefined) return;
  if (!isRecord(value) || !isText(value.src) || typeof value.alt !== 'string') {
    say(`${what} needs a src and an alt`);
    return;
  }
  if (png && !MARK.test(value.src)) say(`${what} must be a PNG or an SVG under /projects/, not "${value.src}"`);
  if (!Number.isInteger(value.width) || !Number.isInteger(value.height)) say(`${what} needs its width and height`);
}

/** What the content check reads beside an entry: the media list and today's date. */
export type CheckContext = { media?: readonly MediaEntry[]; today?: string };

type Tool = { slug: string; status: unknown; install: unknown; media: readonly MediaEntry[]; today: string };

function checkTerminal(value: unknown, what: string, tool: Tool, say: (problem: string) => void) {
  if (!isRecord(value)) {
    say(`${what} needs its lines, capturedWith and capturedOn`);
    return;
  }
  const lines = Array.isArray(value.lines) ? value.lines : [];
  if (lines.length < LIMITS.terminalLinesMin || lines.length > LIMITS.terminalLinesMax)
    say(
      `${what} has ${lines.length} line${lines.length === 1 ? '' : 's'}, ${LIMITS.terminalLinesMin} to ${LIMITS.terminalLinesMax} expected`,
    );
  if (typeof value.capturedWith !== 'string' || !NAME_VERSION.test(value.capturedWith))
    say(`${what}'s capturedWith "${String(value.capturedWith)}" must be <name> <semver>`);
  if (!isDay(value.capturedOn) || value.capturedOn > tool.today)
    say(`${what}'s capturedOn "${String(value.capturedOn)}" must be a day (YYYY-MM-DD) no later than today`);
  const ownRepository = new RegExp(`github\\.com/spiceopenlab/${escapeRegExp(tool.slug)}(?![\\w.-])`, 'i');
  let firstInput: string | undefined;
  lines.forEach((line: unknown, index) => {
    const at = `${what} line ${index + 1}`;
    if (!isRecord(line) || !TERMINAL_KINDS.has(line.kind) || typeof line.text !== 'string') {
      say(`${at} needs a kind (input, output or comment) and its text`);
      return;
    }
    const text = line.text;
    if (line.kind !== 'output' && !isText(text)) say(`${at} is empty`);
    if (text.length > LIMITS.terminalLine) say(`${at} is ${text.length} characters, at most ${LIMITS.terminalLine}`);
    if (/\/Users\/|\/home\//.test(text)) say(`${at} holds a home folder's path`);
    if (EMAIL_ADDRESS.test(text.replace(EXAMPLE_ADDRESS, ''))) say(`${at} holds an email address other than ada@example.com`);
    for (const host of privateHostsIn(text)) say(`${at} shows ${host}, which no capture may show`);
    if (line.kind === 'input' && firstInput === undefined) firstInput = text;
    if (tool.status === 'coming-soon') {
      if (line.kind === 'input' && GETS_IT.test(text)) say(`${at} gets the tool (install, add, clone or brew) before it is open`);
      if (ownRepository.test(text)) say(`${at} names its repository before it is open`);
    }
  });
  if (tool.status === 'open' && what === 'terminal' && firstInput !== tool.install)
    say('terminal must open with its install command as its first input line');
}

function checkMediaRef(value: unknown, what: string, tool: Tool, say: (problem: string) => void, spotlight: boolean) {
  if (!isRecord(value)) {
    say(`${what} needs its media`);
    return;
  }
  if (value.kind === 'file') {
    const entry = tool.media.find((candidate) => candidate.id === value.id);
    if (!entry || entry.tool !== tool.slug)
      say(`${what} names media "${String(value.id)}", which content/media.ts does not hold for ${tool.slug}`);
    else if (!spotlight && entry.kind !== 'still') say(`${what} names the ${entry.kind} "${entry.id}": a tile holds a still`);
  } else if (value.kind === 'live') {
    if (tool.slug !== LIVE_TOOL) say(`${what} shows live parts, which ${LIVE_TOOL} alone shows`);
    else if (!isLivePart(value.id)) say(`${what} names live parts "${String(value.id)}", not one of ${LIVE_PARTS.join(', ')}`);
  } else if (value.kind === 'terminal' && spotlight) {
    if (typeof value.id !== 'string' || !value.id.startsWith(`${tool.slug}-`))
      say(`${what}'s terminal capture needs an id that starts "${tool.slug}-"`);
    checkTerminal(value.terminal, `${what}'s terminal`, tool, say);
  } else say(`${what}'s media must be a file of content/media.ts${spotlight ? ', a terminal capture' : ''} or live parts`);
}

function checkFeatures(features: readonly unknown[], tool: Tool, say: (problem: string) => void) {
  const sizes: FeatureSize[] = [];
  features.forEach((feature, index) => {
    if (!isRecord(feature)) return;
    const what = `feature "${isText(feature.title) ? feature.title : index + 1}"`;
    if (!isSize(feature.size)) say(`${what} needs a size: ${FEATURE_SIZES.join(', ')}`);
    else sizes.push(feature.size);
    if (feature.icon === undefined) say(`${what} needs a kit icon`);
    else if (typeof feature.icon !== 'string' || !KIT_ICONS.has(feature.icon))
      say(`${what}'s icon "${String(feature.icon)}" is not a name of the kit's icons`);
    if (feature.media === undefined) return;
    if (index !== 0 || feature.size === 'one') say(`${what} holds media, which the first tile alone may (wide, tall or big)`);
    else checkMediaRef(feature.media, what, tool, say, false);
  });
  if (sizes.length !== features.length) return;
  const large = sizes.filter((size) => size === 'big' || size === 'tall').length;
  if (large > 1 || (large === 1 && sizes[0] !== 'big' && sizes[0] !== 'tall'))
    say('at most one feature is big or tall, and it comes first');
  for (const cols of [2, 3]) {
    const holes = bentoHoles(sizes, cols);
    if (holes > 0) say(`the bento leaves ${holes} empty cells at ${cols} columns`);
  }
}

/** Every problem with one content entry, each line naming its file; an empty list when it is sound. */
export function checkProject(entry: unknown, file: string, context: CheckContext = {}): string[] {
  const problems: string[] = [];
  const say = (problem: string) => problems.push(`${file}: ${problem}`);
  if (!isRecord(entry)) return [`${file}: exports no project`];
  const slug = file.replace(/\.ts$/, '');
  if (entry.slug !== slug) say(`slug "${String(entry.slug)}" must equal the file's name, "${slug}"`);
  for (const key of ['name', 'oneLine', 'summary', 'audience', 'builtBy'] as const)
    if (!isText(entry[key])) say(`${key} must be words`);
  const text = (key: 'name' | 'oneLine' | 'summary') => (typeof entry[key] === 'string' ? entry[key] : '');
  if (text('name').length > LIMITS.name) say(`name is ${text('name').length} characters, at most ${LIMITS.name}`);
  if (text('oneLine').length > LIMITS.oneLine)
    say(`one line is ${text('oneLine').length} characters, at most ${LIMITS.oneLine}`);
  if (text('summary').length > LIMITS.summary)
    say(`summary is ${text('summary').length} characters, at most ${LIMITS.summary}`);
  const features = Array.isArray(entry.features) ? entry.features : [];
  if (features.length < LIMITS.featuresMin || features.length > LIMITS.featuresMax)
    say(`has ${features.length} features, ${LIMITS.featuresMin} to ${LIMITS.featuresMax} expected`);
  if (features.some((feature) => !isRecord(feature) || !isText(feature.title) || !isText(feature.body)))
    say('each feature needs a title and a body');
  if (!Array.isArray(entry.howItWorks) || entry.howItWorks.length === 0 || !entry.howItWorks.every(isText))
    say('how it works needs at least one step');
  checkImage(entry.mark, 'mark', say, true);
  checkImage(entry.preview, 'preview', say, false);
  if (entry.status === 'open') {
    if (typeof entry.repository !== 'string' || !REPOSITORY.test(entry.repository))
      say('an open project needs a repository under https://github.com/spiceopenlab/');
    if (typeof entry.licence !== 'string' || !SPDX_LICENCES.has(entry.licence))
      say(`licence "${String(entry.licence)}" is not an SPDX id of an open-source licence`);
    if (!isText(entry.install)) say('an open project needs an install command');
  } else if (entry.status === 'coming-soon') {
    for (const key of ['repository', 'licence', 'install'] as const)
      if (entry[key] !== undefined) say(`a coming-soon project must not set ${key} until its repository is open`);
  } else say(`status "${String(entry.status)}" must be one of ${STATUSES.join(', ')}`);

  // The landing site: its headline, its works-with names, its bento, and its media, each from a real run.
  const headline = typeof entry.headline === 'string' ? entry.headline.trim() : '';
  if (headline.length < LIMITS.headlineMin || headline.length > LIMITS.headlineMax)
    say(`headline is ${headline.length} characters, ${LIMITS.headlineMin} to ${LIMITS.headlineMax} expected`);
  if (entry.worksWith !== undefined) {
    const names = Array.isArray(entry.worksWith) ? entry.worksWith : [];
    if (names.length < LIMITS.worksWithMin || names.length > LIMITS.worksWithMax)
      say(`works with ${names.length} names, ${LIMITS.worksWithMin} to ${LIMITS.worksWithMax} expected (under 4, none)`);
    if (!names.every((name) => isText(name) && name.length <= LIMITS.worksWithName))
      say(`each works-with name must be words of at most ${LIMITS.worksWithName} characters`);
  }
  const media = context.media ?? MEDIA;
  const tool: Tool = { slug, status: entry.status, install: entry.install, media, today: context.today ?? latestToday() };
  checkFeatures(features, tool, say);
  if (entry.mediaPending !== undefined && typeof entry.mediaPending !== 'boolean') say('mediaPending must be true or absent');
  if (entry.mediaPending === true) {
    if (entry.status !== 'coming-soon') say('mediaPending is for a coming-soon tool alone: an open tool shows its media');
    if (entry.spotlights !== undefined) say('a tool with its media pending has no spotlights');
    if (entry.terminal !== undefined) say('a tool with its media pending has no terminal');
    if (features.some((feature) => isRecord(feature) && feature.media !== undefined))
      say('a tool with its media pending has no media on its tiles');
    const held = media.filter((item) => item.tool === slug).map((item) => item.id);
    if (held.length) say(`a tool with its media pending has no hero media, yet content/media.ts holds ${held.join(', ')}`);
    return problems;
  }
  const hero = heroOf({ slug, mediaPending: false });
  if (hero?.kind === 'file') {
    const entryOfHero = media.find((item) => item.id === hero.id);
    if (!entryOfHero || entryOfHero.tool !== slug || entryOfHero.kind !== 'clip')
      say(`its hero needs the clip "${hero.id}" in content/media.ts`);
  }
  const spotlights = Array.isArray(entry.spotlights) ? entry.spotlights : [];
  if (spotlights.length !== LIMITS.spotlights) say(`has ${spotlights.length} spotlights, ${LIMITS.spotlights} expected`);
  const ids = new Set<unknown>();
  spotlights.forEach((item: unknown, index) => {
    if (!isRecord(item)) {
      say(`spotlight ${index + 1} needs an id, a title, a description and its media`);
      return;
    }
    const what = `spotlight "${isText(item.id) ? item.id : index + 1}"`;
    if (!isText(item.id)) say(`${what} needs an id`);
    else if (ids.has(item.id)) say(`${what}'s id is used twice`);
    ids.add(item.id);
    if (!isText(item.title) || item.title.length > LIMITS.spotlightTitle)
      say(`${what}'s title must be words of at most ${LIMITS.spotlightTitle} characters`);
    if (!isText(item.description) || item.description.length > LIMITS.spotlightDescription)
      say(`${what}'s description must be words of at most ${LIMITS.spotlightDescription} characters`);
    checkMediaRef(item.media, what, tool, say, true);
  });
  checkTerminal(entry.terminal, 'terminal', tool, say);
  return problems;
}

/** Every problem with a set of content files: each entry's own, and a slug used twice. */
export function checkProjects(entries: readonly { file: string; project: unknown }[], context: CheckContext = {}): string[] {
  const problems = entries.flatMap(({ file, project }) => checkProject(project, file, context));
  const seen = new Map<string, string>();
  for (const { file, project } of entries) {
    if (!isRecord(project) || typeof project.slug !== 'string') continue;
    const first = seen.get(project.slug);
    if (first) problems.push(`${file}: slug "${project.slug}" is already used by ${first}`);
    else seen.set(project.slug, file);
  }
  return problems;
}
