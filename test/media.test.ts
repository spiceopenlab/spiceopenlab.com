// @vitest-environment node
// The tool sites' media: `content/media.ts` and the files of `public/media/` (each entry's files exist, no file is unnamed, each
// clip is a plain MP4 and each poster and still a plain WebP, within their weights), then `scripts/media/encode.mjs`'s plans, which
// are read as arguments: no real encode runs here.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  checkMedia,
  hostsIn,
  isDay,
  isPublicHost,
  latestToday,
  MEDIA,
  MEDIA_LIMITS,
  MEDIA_TOOLS,
  mediaById,
  mediaOf,
  NAME_VERSION,
  privateHostsIn,
  type MediaEntry,
} from '../content/media';
import {
  blankUserData,
  cropScale,
  EncodeError,
  encodeArgs,
  encode,
  KINDS,
  LIMITS as ENCODE_LIMITS,
  parseArgs,
  rawDir,
  stripWebpMetadata,
  TOOLS,
  type EncodeOptions,
} from '../scripts/media/encode.mjs';
import { FIXTURE_MEDIA, PEPPER_MEDIA, TABRIKA_MEDIA } from './fixtures/site/media';
import { box, mp4Bytes, webpBytes } from './fixtures/site/media-bytes';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');

// ---- reading the files -----------------------------------------------------------------------------------------------------

type Box = { type: string; start: number; body: number; end: number };

/** The boxes of an MP4 between two offsets: each with its type and where its body and its end are. */
function boxesOf(bytes: Buffer, start = 0, end = bytes.length): Box[] {
  const found: Box[] = [];
  let at = start;
  while (at + 8 <= end) {
    let size = bytes.readUInt32BE(at);
    let head = 8;
    if (size === 1) {
      size = Number(bytes.readBigUInt64BE(at + 8));
      head = 16;
    } else if (size === 0) size = end - at;
    if (size < head || at + size > end) throw new Error(`a broken box at ${at}`);
    found.push({ type: bytes.toString('latin1', at + 4, at + 8), start: at, body: at + head, end: at + size });
    at += size;
  }
  return found;
}

const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf', 'mvex', 'moof', 'traf']);

/** Every box of the tree, the containers walked, each with the types of its parents. */
function walk(bytes: Buffer, start = 0, end = bytes.length, path: string[] = []): (Box & { path: string[] })[] {
  return boxesOf(bytes, start, end).flatMap((one) => [
    { ...one, path },
    ...(CONTAINERS.has(one.type) ? walk(bytes, one.body, one.end, [...path, one.type]) : []),
  ]);
}

type Mp4Facts = {
  /** The types of the file's first-level boxes, in order. */
  top: string[];
  /** Each track: its handler (`vide`, `soun`, …) and its header's size. */
  tracks: { handler: string; width: number; height: number }[];
  /** The movie header's creation time. */
  created: bigint | undefined;
  /** Every `udta` and `meta` box found anywhere. */
  userData: string[];
  bytes: number;
};

function mp4Facts(bytes: Buffer): Mp4Facts {
  const all = walk(bytes);
  const mvhd = all.find((one) => one.type === 'mvhd');
  let created: bigint | undefined;
  if (mvhd) created = bytes[mvhd.body] === 1 ? bytes.readBigUInt64BE(mvhd.body + 4) : BigInt(bytes.readUInt32BE(mvhd.body + 4));
  const tracks = all
    .filter((one) => one.type === 'trak')
    .map((trak) => {
      const inside = all.filter((one) => one.start > trak.start && one.end <= trak.end);
      const tkhd = inside.find((one) => one.type === 'tkhd');
      const hdlr = inside.find((one) => one.type === 'hdlr');
      const version = tkhd ? bytes[tkhd.body] : 0;
      const sizeAt = tkhd ? tkhd.body + (version === 1 ? 88 : 76) : 0;
      return {
        handler: hdlr ? bytes.toString('latin1', hdlr.body + 8, hdlr.body + 12) : '',
        width: tkhd ? bytes.readUInt32BE(sizeAt) / 65536 : 0,
        height: tkhd ? bytes.readUInt32BE(sizeAt + 4) / 65536 : 0,
      };
    });
  return {
    top: boxesOf(bytes).map((one) => one.type),
    tracks,
    created,
    userData: all.filter((one) => one.type === 'udta' || one.type === 'meta').map((one) => one.type),
    bytes: bytes.length,
  };
}

/** What is wrong with a clip, as a list of problems; empty when it is sound. */
function clipProblems(bytes: Buffer, entry?: Pick<MediaEntry, 'width' | 'height'>): string[] {
  let facts: Mp4Facts;
  try {
    facts = mp4Facts(bytes);
  } catch (error) {
    return [error instanceof Error ? error.message : 'not an MP4'];
  }
  const problems: string[] = [];
  if (facts.top[0] !== 'ftyp') problems.push(`its first box is ${facts.top[0] ?? 'missing'}, not ftyp`);
  const moov = facts.top.indexOf('moov');
  const mdat = facts.top.indexOf('mdat');
  if (moov < 0 || mdat < 0 || moov > mdat) problems.push('its moov does not come before its mdat (no fast start)');
  const video = facts.tracks.filter((track) => track.handler === 'vide');
  if (video.length !== 1) problems.push(`it has ${video.length} video tracks, one expected`);
  if (facts.tracks.length !== video.length) problems.push(`it has a track that is no video: ${facts.tracks.map((track) => track.handler).join(', ')}`);
  const [track] = video;
  if (track) {
    if (track.width * 10 !== track.height * 16) problems.push(`its picture is ${track.width} × ${track.height}, not 16:10`);
    if (!(MEDIA_LIMITS.widths as readonly number[]).includes(track.width)) problems.push(`its width is ${track.width}, not 960 or 1280`);
    if (entry && (track.width !== entry.width || track.height !== entry.height))
      problems.push(`its picture is ${track.width} × ${track.height}, its entry says ${entry.width} × ${entry.height}`);
  }
  if (facts.userData.length > 0) problems.push(`it holds ${facts.userData.join(' and ')} boxes`);
  if (facts.created !== 0n) problems.push(`its creation time is ${String(facts.created)}, not 0`);
  if (facts.bytes > MEDIA_LIMITS.clipBytes) problems.push(`it weighs ${facts.bytes} bytes, at most ${MEDIA_LIMITS.clipBytes}`);
  return problems;
}

type WebpFacts = { chunks: string[]; width: number; height: number; flags: number; bytes: number };

function webpFacts(bytes: Buffer): WebpFacts | undefined {
  if (bytes.length < 20 || bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') return undefined;
  const chunks: { type: string; at: number }[] = [];
  for (let at = 12; at + 8 <= bytes.length; ) {
    const size = bytes.readUInt32LE(at + 4);
    chunks.push({ type: bytes.toString('latin1', at, at + 4), at: at + 8 });
    at += 8 + size + (size % 2);
  }
  let width = 0;
  let height = 0;
  let flags = 0;
  for (const { type, at } of chunks) {
    if (type === 'VP8X') {
      flags = bytes[at] ?? 0;
      width = bytes.readUIntLE(at + 4, 3) + 1;
      height = bytes.readUIntLE(at + 7, 3) + 1;
      break;
    }
    if (type === 'VP8 ') {
      width = bytes.readUInt16LE(at + 6) & 0x3fff;
      height = bytes.readUInt16LE(at + 8) & 0x3fff;
      break;
    }
    if (type === 'VP8L') {
      const bits = bytes.readUInt32LE(at + 1);
      width = (bits & 0x3fff) + 1;
      height = ((bits >>> 14) & 0x3fff) + 1;
      break;
    }
  }
  return { chunks: chunks.map((one) => one.type), width, height, flags, bytes: bytes.length };
}

/** What is wrong with a poster or a still, as a list of problems; empty when it is sound. */
function pictureProblems(bytes: Buffer, entry?: Pick<MediaEntry, 'width' | 'height'>): string[] {
  const facts = webpFacts(bytes);
  if (!facts) return ['it is not a WebP'];
  const problems: string[] = [];
  if (facts.width * 10 !== facts.height * 16) problems.push(`its picture is ${facts.width} × ${facts.height}, not 16:10`);
  if (!(MEDIA_LIMITS.widths as readonly number[]).includes(facts.width)) problems.push(`its width is ${facts.width}, not 960 or 1280`);
  if (entry && (facts.width !== entry.width || facts.height !== entry.height))
    problems.push(`its picture is ${facts.width} × ${facts.height}, its entry says ${entry.width} × ${entry.height}`);
  for (const type of ['EXIF', 'XMP ', 'ICCP']) if (facts.chunks.includes(type)) problems.push(`it holds an ${type.trim()} chunk`);
  if (facts.flags & (0x20 | 0x08 | 0x04)) problems.push('its header flags EXIF, XMP or ICC data');
  if (facts.bytes > MEDIA_LIMITS.pictureBytes) problems.push(`it weighs ${facts.bytes} bytes, at most ${MEDIA_LIMITS.pictureBytes}`);
  return problems;
}

/** Every file under a folder, as paths from it with forward slashes. */
function filesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((item) =>
    item.isDirectory() ? filesUnder(join(dir, item.name)).map((file) => posix.join(item.name, file)) : [item.name],
  );
}

/** The files an entry names: its src and, for a clip, its poster, as paths from `public/`. */
const filesOf = (entry: MediaEntry) => [entry.src, ...(entry.poster ? [entry.poster] : [])].map((src) => src.replace(/^\//, ''));

// ---- the real files ---------------------------------------------------------------------------------------------------------

describe('content/media.ts and public/media/', () => {
  it('lists entries that pass the media check', () => {
    expect(checkMedia(MEDIA)).toEqual([]);
  });

  it("holds every entry's files, and no file under public/media/ that no entry names", () => {
    const named = MEDIA.flatMap(filesOf);
    for (const file of named) expect(existsSync(join(PUBLIC, file)), file).toBe(true);
    const onDisk = filesUnder(join(PUBLIC, 'media')).map((file) => posix.join('media', file));
    expect(onDisk.filter((file) => !named.includes(file))).toEqual([]);
    expect(new Set(named).size).toBe(named.length);
  });

  it('keeps every file in its own tool\'s folder, public/media/<tool>/', () => {
    for (const entry of MEDIA)
      for (const file of filesOf(entry)) expect(file.startsWith(`media/${entry.tool}/${entry.tool}-`), file).toBe(true);
  });

  it.each(MEDIA.filter((entry) => entry.kind === 'clip').map((entry) => [entry.id, entry] as const))(
    '%s is a plain MP4: ftyp first, moov before mdat, one video track of 16:10, no sound, no user data, creation time 0',
    (_id, entry) => {
      expect(clipProblems(readFileSync(join(PUBLIC, entry.src.replace(/^\//, ''))), entry)).toEqual([]);
    },
  );

  it.each(
    MEDIA.flatMap((entry): [string, string | undefined, MediaEntry][] =>
      entry.kind === 'clip' ? [[`${entry.id} poster`, entry.poster, entry]] : [[entry.id, entry.src, entry]],
    ),
  )(
    '%s is a plain WebP of 16:10, its size the entry\'s, with no EXIF, XMP or ICC and at most 150,000 bytes',
    (_id, src, entry) => {
      expect(pictureProblems(readFileSync(join(PUBLIC, (src ?? '').replace(/^\//, ''))), entry)).toEqual([]);
    },
  );

  it('keeps at most two clips a tool, 6,000,000 bytes a tool and 15,000,000 in all', () => {
    let all = 0;
    for (const tool of MEDIA_TOOLS) {
      const mine = mediaOf(tool);
      expect(mine.filter((entry) => entry.kind === 'clip').length, `${tool}'s clips`).toBeLessThanOrEqual(MEDIA_LIMITS.clipsPerTool);
      const bytes = mine.flatMap(filesOf).reduce((sum, file) => sum + statSync(join(PUBLIC, file)).size, 0);
      expect(bytes, `${tool}'s files`).toBeLessThanOrEqual(MEDIA_LIMITS.toolBytes);
      all += bytes;
    }
    expect(all).toBeLessThanOrEqual(MEDIA_LIMITS.totalBytes);
    expect(MEDIA_LIMITS).toMatchObject({ clipsPerTool: 2, clipBytes: 2_500_000, pictureBytes: 150_000, toolBytes: 6_000_000, totalBytes: 15_000_000 });
  });

  it('says what each shows (an alt of 10 to 140 characters) and what recorded it (<name> <semver>)', () => {
    for (const entry of MEDIA) {
      expect(entry.alt.trim().length, `${entry.id}'s alt`).toBeGreaterThanOrEqual(MEDIA_LIMITS.altMin);
      expect(entry.alt.trim().length, `${entry.id}'s alt`).toBeLessThanOrEqual(MEDIA_LIMITS.altMax);
      expect(entry.recordedWith, entry.id).toMatch(NAME_VERSION);
    }
  });

  it('looks an entry up by its id and a tool\'s entries by the tool', () => {
    expect(mediaById('nothing')).toBeUndefined();
    expect(mediaById('tabrika-hero', TABRIKA_MEDIA)?.tool).toBe('tabrika');
    expect(mediaOf('pepper', FIXTURE_MEDIA).map((entry) => entry.id)).toEqual(PEPPER_MEDIA.map((entry) => entry.id));
    for (const entry of MEDIA) expect(mediaById(entry.id)).toBe(entry);
  });
});

// ---- the readers, over files made in memory ---------------------------------------------------------------------------------

describe('the clip reader, over an MP4 made in memory', () => {
  it('passes a plain clip: ftyp first, moov before mdat, one 1280 × 800 video track, no sound, creation time 0', () => {
    expect(clipProblems(mp4Bytes())).toEqual([]);
    expect(clipProblems(mp4Bytes({ tracks: [{ width: 960, height: 600 }] }))).toEqual([]);
    expect(clipProblems(mp4Bytes({ longHeader: true }))).toEqual([]);
  });

  it.each([
    ['a file that does not start with ftyp', { first: 'free' }, /its first box is free, not ftyp/],
    ['a moov after its mdat', { mdatFirst: true }, /moov does not come before its mdat/],
    ['a sound track beside the video', { tracks: [{}, { handler: 'soun', width: 0, height: 0 }] }, /a track that is no video: vide, soun/],
    ['no video track', { tracks: [{ handler: 'soun', width: 0, height: 0 }] }, /0 video tracks, one expected/],
    ['two video tracks', { tracks: [{}, {}] }, /2 video tracks, one expected/],
    ['a picture that is not 16:10', { tracks: [{ width: 1280, height: 720 }] }, /1280 × 720, not 16:10/],
    ['a width of 1920', { tracks: [{ width: 1920, height: 1200 }] }, /its width is 1920, not 960 or 1280/],
    ['a udta box', { userData: ['udta'] as ('udta' | 'meta')[] }, /udta boxes/],
    ['a meta box', { userData: ['meta'] as ('udta' | 'meta')[] }, /meta boxes/],
    ['a meta box inside a track', { tracks: [{ meta: true }] }, /meta boxes/],
    ['a creation time', { created: 3_700_000_000 }, /creation time is 3700000000, not 0/],
    ['a version 1 creation time', { longHeader: true, created: 5 }, /creation time is 5, not 0/],
    ['more than 2,500,000 bytes', { payload: 2_500_001 }, /weighs \d+ bytes, at most 2500000/],
  ])('finds %s', (_what, options, problem) => {
    // the one defect is named; a missing video track also leaves its sound track a track that is no video
    expect(clipProblems(mp4Bytes(options)).join('\n')).toMatch(problem);
    expect(clipProblems(mp4Bytes(options)).length).toBeGreaterThan(0);
  });

  it("compares the picture with its entry's size", () => {
    expect(clipProblems(mp4Bytes(), { width: 1280, height: 800 })).toEqual([]);
    expect(clipProblems(mp4Bytes(), { width: 960, height: 600 })).toEqual(['its picture is 1280 × 800, its entry says 960 × 600']);
  });

  it('says so for bytes that are no MP4 at all', () => {
    expect(clipProblems(Buffer.from('RIFF....WEBP'))).toHaveLength(1);
    expect(clipProblems(Buffer.alloc(0))[0]).toMatch(/first box is missing/);
  });
});

describe('the picture reader, over a WebP made in memory', () => {
  it('passes a plain lossy or lossless WebP of 1280 × 800 or 960 × 600', () => {
    expect(pictureProblems(webpBytes())).toEqual([]);
    expect(pictureProblems(webpBytes({ coding: 'VP8L' }))).toEqual([]);
    expect(pictureProblems(webpBytes({ coding: 'VP8X' }))).toEqual([]);
    expect(pictureProblems(webpBytes({ width: 960, height: 600 }), { width: 960, height: 600 })).toEqual([]);
  });

  it('reads the size of each coding', () => {
    for (const coding of ['VP8 ', 'VP8L', 'VP8X'] as const)
      expect(webpFacts(webpBytes({ coding, width: 960, height: 600 }))).toMatchObject({ width: 960, height: 600 });
  });

  it.each([
    ['an EXIF chunk', { chunks: ['EXIF' as const] }, /holds an EXIF chunk/],
    ['an XMP chunk', { chunks: ['XMP ' as const] }, /holds an XMP chunk/],
    ['an ICC profile', { chunks: ['ICCP' as const] }, /holds an ICCP chunk/],
    ['a picture that is not 16:10', { width: 1280, height: 720 }, /1280 × 720, not 16:10/],
    ['a width of 1000', { width: 1000, height: 625 }, /its width is 1000, not 960 or 1280/],
    ['more than 150,000 bytes', { payload: 150_001 }, /weighs \d+ bytes, at most 150000/],
  ])('finds %s', (_what, options, problem) => {
    expect(pictureProblems(webpBytes(options))).toEqual(expect.arrayContaining([expect.stringMatching(problem)]));
  });

  it("compares the picture with its entry's size, and says so for a file that is no WebP", () => {
    expect(pictureProblems(webpBytes(), { width: 960, height: 600 })).toEqual(['its picture is 1280 × 800, its entry says 960 × 600']);
    expect(pictureProblems(webpBytes({ form: 'WAVE' }))).toEqual(['it is not a WebP']);
    expect(pictureProblems(Buffer.from('GIF89a'))).toEqual(['it is not a WebP']);
  });
});

// ---- the media entries ------------------------------------------------------------------------------------------------------

describe('checkMedia', () => {
  const clip = TABRIKA_MEDIA[0] as MediaEntry;
  const still = TABRIKA_MEDIA[2] as MediaEntry;
  const today = '2026-12-17';
  const refuse = (entry: unknown) => checkMedia([entry], today);

  it('passes the stand-in entries', () => {
    expect(checkMedia([...TABRIKA_MEDIA, ...PEPPER_MEDIA], today)).toEqual([]);
  });

  it.each([
    ['a clip whose src is not its id\'s mp4', { ...clip, src: '/media/tabrika/other.mp4' }, /a clip's src must be \/media\/tabrika\/tabrika-hero.mp4/],
    ['a clip with another poster', { ...clip, poster: '/media/tabrika/poster.webp' }, /a clip's poster must be \/media\/tabrika\/tabrika-hero-poster.webp/],
    ['a clip with no poster', { ...clip, poster: undefined }, /a clip's poster must be/],
    ['a still with a poster', { ...still, poster: '/media/tabrika/x.webp' }, /a still has no poster/],
    ['a still whose src is an mp4', { ...still, src: '/media/tabrika/tabrika-group.mp4' }, /a still's src must be \/media\/tabrika\/tabrika-group.webp/],
    ['an id of another tool', { ...still, id: 'pepper-group' }, /its id must be "tabrika-" and words in kebab case/],
    ['an id in capitals', { ...still, id: 'tabrika-Group', src: '/media/tabrika/tabrika-Group.webp' }, /its id must be/],
    ['a tool that has no site', { ...still, tool: 'other' }, /tool "other" must be one of pepper, tabrika, thali/],
    ['a size that is not 16:10', { ...still, width: 960, height: 540 }, /its size must be 1280 × 800 or 960 × 600, not 960 × 540/],
    ['a width of 1000', { ...still, width: 1000, height: 625 }, /its size must be/],
    ['an alt of 9 characters', { ...still, alt: 'too short' }, /alt is 9 characters, 10 to 140 expected/],
    ['an alt of 141 characters', { ...still, alt: 'x'.repeat(141) }, /alt is 141 characters, 10 to 140 expected/],
    ['a recordedWith with no version', { ...still, recordedWith: 'tabrika' }, /recordedWith "tabrika" must be <name> <semver>/],
    ['a recordedOn that is no day', { ...still, recordedOn: '2026-13-01' }, /recordedOn "2026-13-01" must be a day/],
    ['a recordedOn after the build', { ...still, recordedOn: '2026-12-18' }, /recordedOn "2026-12-18" must be a day \(YYYY-MM-DD\) no later than today/],
    ['an address of a private host', { ...still, address: 'wiki.corp.io' }, /address shows wiki.corp.io, which no capture may show/],
    ['an empty address', { ...still, address: ' ' }, /address must be words/],
    ['a kind that is neither', { ...still, kind: 'gif' }, /kind "gif" must be clip or still/],
  ])('refuses %s', (_what, entry, problem) => {
    const problems = refuse(entry);
    expect(problems.length).toBeGreaterThan(0);
    expect(problems.join('\n')).toMatch(problem);
  });

  it('refuses a value that is no entry, an id used twice, and more than two clips of a tool', () => {
    expect(checkMedia(['x'], today)).toEqual(['media #1 is not an entry']);
    expect(checkMedia([still, still], today)).toEqual(['media tabrika-group: its id is used twice']);
    const third = (id: string) => ({ ...clip, id, src: `/media/tabrika/${id}.mp4`, poster: `/media/tabrika/${id}-poster.webp` });
    expect(checkMedia([clip, third('tabrika-a'), third('tabrika-b')], today)).toEqual(['media of tabrika: 3 clips, at most 2']);
    expect(checkMedia([clip, third('tabrika-a'), ...PEPPER_MEDIA.slice(0, 1)], today)).toEqual([]);
  });

  it('takes an address that is a public page, the example hosts, localhost and the lab\'s sites', () => {
    for (const address of ['example.com', 'www.iana.org', 'localhost:8787', 'github.com/spiceopenlab/tabrika', 'https://thali.spiceopenlab.com/'])
      expect(refuse({ ...still, address })).toEqual([]);
  });

  it('knows a day from a string, the build\'s latest day, and what a name and a version look like', () => {
    expect(isDay('2026-02-28')).toBe(true);
    for (const bad of ['2026-02-30', '2026-2-3', 20_261_217, undefined, '2026-12-17T00:00']) expect(isDay(bad), String(bad)).toBe(false);
    // the latest day anywhere on Earth is 14 hours ahead of UTC
    expect(latestToday(new Date('2026-12-17T09:59:59Z'))).toBe('2026-12-17');
    expect(latestToday(new Date('2026-12-17T10:00:00Z'))).toBe('2026-12-18');
    for (const good of ['tabrika 0.6.4', '@spiceopenlab/ui 0.91.4', 'pepper 1.0.0-rc.1', 'x 10.20.30+build.5']) expect(good).toMatch(NAME_VERSION);
    for (const bad of ['tabrika', 'tabrika 0.6', 'tabrika v0.6.4', '0.6.4', 'tabrika 01.0.0', ' tabrika 0.6.4']) expect(bad, bad).not.toMatch(NAME_VERSION);
  });

  it('lists the hosts a line names, with their paths, and which the sites may show', () => {
    expect(hostsIn('open https://example.com/a?b=1 then github.com/spiceopenlab/tabrika')).toEqual([
      { host: 'example.com', path: '/a?b=1' },
      { host: 'github.com', path: '/spiceopenlab/tabrika' },
    ]);
    expect(hostsIn('curl http://user@localhost:8787/p')).toEqual([{ host: 'localhost', path: '/p' }]);
    expect(hostsIn('no host here, nor a file.txt or v1.2.3')).toEqual([]);
    expect(privateHostsIn('open https://example.com and https://wiki.corp.io/x')).toEqual(['wiki.corp.io/x']);
    expect(isPublicHost('docs.example.com')).toBe(true);
    expect(isPublicHost('notexample.com')).toBe(false);
    expect(isPublicHost('github.com', '/spiceopenlab')).toBe(true);
    expect(isPublicHost('github.com', '/spiceopenlabs')).toBe(false);
    expect(isPublicHost('github.com', '/someone/else')).toBe(false);
    for (const key of ['www', 'pepper', 'tabrika', 'thali']) expect(isPublicHost(`${key}.spiceopenlab.com`)).toBe(true);
    expect(isPublicHost('other.spiceopenlab.com')).toBe(false);
  });
});

// ---- the encoder --------------------------------------------------------------------------------------------------------------

const WHERE = { root: '/work/repo', raw: '/work/raw' };
const HERO = 'public/media/tabrika/tabrika-hero.mp4';
const POSTER = 'public/media/tabrika/tabrika-hero-poster.webp';
const STILL = 'public/media/pepper/pepper-page.webp';
const plan = (options: Partial<EncodeOptions> & Pick<EncodeOptions, 'kind' | 'output'>, where = WHERE) =>
  encodeArgs({ input: 'raw.mov', ...options }, where);

/** The value after a flag, and whether a run of arguments appears in order, side by side. */
const after = (args: string[], flag: string) => args[args.indexOf(flag) + 1];
const has = (args: string[], ...run: string[]) => args.some((_, at) => run.every((word, offset) => args[at + offset] === word));
const refused = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(EncodeError);
    return (error as Error).message;
  }
  throw new Error('expected an EncodeError');
};

describe('encodeArgs: a clip', () => {
  const { args, input, output, width, height } = plan({ kind: 'clip', output: HERO });

  it('reads the raw input and writes the output it was given, both resolved', () => {
    expect(input).toBe('/work/raw/raw.mov');
    expect(output).toBe(`/work/repo/${HERO}`);
    expect(has(args, '-i', input)).toBe(true);
    expect(args.at(-1)).toBe(output);
    expect({ width, height }).toEqual({ width: 1280, height: 800 });
  });

  it('holds no sound, no metadata, bit-exact output, H.264 at crf 28 in yuv420p, and a fast start', () => {
    expect(args).toContain('-an');
    expect(has(args, '-map_metadata', '-1')).toBe(true);
    expect(has(args, '-fflags', '+bitexact')).toBe(true);
    expect(has(args, '-c:v', 'libx264')).toBe(true);
    expect(has(args, '-crf', '28')).toBe(true);
    expect(has(args, '-pix_fmt', 'yuv420p')).toBe(true);
    expect(has(args, '-movflags', '+faststart')).toBe(true);
    expect(has(args, '-map', '0:v:0')).toBe(true);
    expect(args).not.toContain('libwebp');
    expect(args).not.toContain('-frames:v');
  });

  it('runs at most 12 seconds: 12 by default, the given number up to 12, and refuses more, none and a non-number', () => {
    expect(Number(after(args, '-t'))).toBe(12);
    expect(Number(after(plan({ kind: 'clip', output: HERO, duration: 8 }).args, '-t'))).toBe(8);
    expect(Number(after(plan({ kind: 'clip', output: HERO, duration: '12' }).args, '-t'))).toBe(12);
    for (const duration of [13, 12.01, 0, -1, 'long', '']) expect(refused(() => plan({ kind: 'clip', output: HERO, duration })), String(duration)).toMatch(/--duration must be/);
    expect(ENCODE_LIMITS).toMatchObject({ clipSeconds: 12, clipBytes: 2_500_000, pictureBytes: 150_000, widths: [1280, 960] });
  });

  it('starts at --start, before the input, and at 0 by default', () => {
    expect(after(args, '-ss')).toBe('0');
    const started = plan({ kind: 'clip', output: HERO, start: '2.5' }).args;
    expect(started.indexOf('-ss')).toBeLessThan(started.indexOf('-i'));
    expect(after(started, '-ss')).toBe('2.5');
    expect(refused(() => plan({ kind: 'clip', output: HERO, start: -1 }))).toMatch(/--start must be a number of seconds/);
  });

  it('crops the input to 16:10 around the focus, then scales it to the width: never stretching', () => {
    const filter = after(args, '-vf') ?? '';
    expect(filter).toBe(cropScale({ x: 0.5, y: 0.5 }, 1280));
    expect(filter.indexOf('crop=')).toBe(0);
    expect(filter.indexOf('scale=')).toBeGreaterThan(filter.indexOf('crop='));
    expect(filter).toContain('scale=1280:800');
    expect(after(plan({ kind: 'clip', output: HERO, width: 960 }).args, '-vf')).toContain('scale=960:600');
    expect(after(plan({ kind: 'clip', output: HERO, focus: '0.2,0.8' }).args, '-vf')).toBe(cropScale({ x: 0.2, y: 0.8 }, 1280));
  });

  it('takes a width of 1280 or 960 and refuses another, and a focus of two numbers from 0 to 1', () => {
    for (const width of [1920, 1000, 0, 'wide']) expect(refused(() => plan({ kind: 'clip', output: HERO, width })), String(width)).toMatch(/--width must be 1280 or 960/);
    for (const focus of ['0.5', '0.5,', '1.1,0', '-0.1,0.5', 'a,b', '0,0,0', '']) expect(refused(() => plan({ kind: 'clip', output: HERO, focus })), focus).toMatch(/--focus must be x,y/);
    for (const focus of ['0,0', '1,1', '0.25, 0.75']) expect(() => plan({ kind: 'clip', output: HERO, focus })).not.toThrow();
  });

  it('refuses a poster-only option', () => {
    expect(refused(() => plan({ kind: 'clip', output: HERO, posterAt: 2 }))).toMatch(/--poster-at is a poster's alone/);
  });
});

describe('cropScale: the crop it writes, evaluated for frames of several sizes', () => {
  /** ffmpeg's expressions with the few functions they use, run as plain arithmetic. */
  function crop(filter: string, iw: number, ih: number) {
    const parts = /^crop=w='([^']+)':h='([^']+)':x='([^']+)':y='([^']+)',scale=(\d+):(\d+):/.exec(filter);
    if (!parts) throw new Error(`not a crop and a scale: ${filter}`);
    const run = (expression: string, extra: Record<string, number> = {}) =>
      new Function('iw', 'ih', 'ow', 'oh', 'floor', 'min', 'max', `return ${expression};`)(
        iw,
        ih,
        extra.ow ?? 0,
        extra.oh ?? 0,
        Math.floor,
        Math.min,
        Math.max,
      ) as number;
    const w = run(parts[1] ?? '');
    const h = run(parts[2] ?? '');
    const x = run(parts[3] ?? '', { ow: w, oh: h });
    const y = run(parts[4] ?? '', { ow: w, oh: h });
    return { w, h, x, y, scaleWidth: Number(parts[5]), scaleHeight: Number(parts[6]) };
  }

  const frames: [number, number][] = [
    [1920, 1200],
    [1920, 1080],
    [960, 600],
    [1000, 1000],
    [3000, 1000],
    [1280, 800],
  ];

  it.each(frames)('keeps a %i × %i frame at exactly 16:10, inside the frame, as large as the frame allows', (iw, ih) => {
    for (const focus of [{ x: 0.5, y: 0.5 }, { x: 0, y: 0 }, { x: 1, y: 1 }, { x: 0.2, y: 0.7 }]) {
      const { w, h, x, y } = crop(cropScale(focus, 1280), iw, ih);
      expect(w * 10, 'a crop of 16:10').toBe(h * 16);
      expect(w).toBeLessThanOrEqual(iw);
      expect(h).toBeLessThanOrEqual(ih);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(iw - w);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(ih - h);
      // as large as it can be: one more step of 16:10 would not fit
      expect(w + 16 > iw || h + 10 > ih).toBe(true);
    }
  });

  it('keeps the centre of the frame by default, and the focus corner when it asks for one', () => {
    const centred = crop(cropScale({ x: 0.5, y: 0.5 }, 1280), 3000, 1000);
    expect(Math.abs(centred.x + centred.w / 2 - 1500)).toBeLessThanOrEqual(1);
    const corner = crop(cropScale({ x: 0, y: 0 }, 1280), 3000, 1000);
    expect([corner.x, corner.y]).toEqual([0, 0]);
    const far = crop(cropScale({ x: 1, y: 1 }, 1280), 3000, 1000);
    expect(far.x).toBe(3000 - far.w);
    expect(far.y).toBe(1000 - far.h);
  });

  it('scales to 16:10 at both widths', () => {
    const wide = crop(cropScale({ x: 0.5, y: 0.5 }, 1280), 1920, 1200);
    expect([wide.scaleWidth, wide.scaleHeight]).toEqual([1280, 800]);
    const small = crop(cropScale({ x: 0.5, y: 0.5 }, 960), 1920, 1200);
    expect([small.scaleWidth, small.scaleHeight]).toEqual([960, 600]);
  });
});

describe('encodeArgs: a poster and a still', () => {
  it('writes a poster\'s frame at --poster-at after the clip\'s start, as one lossless PNG with no metadata, then a WebP with cwebp', () => {
    const { args, webp, frame, output, kind } = plan({ kind: 'poster', output: POSTER, posterAt: 3, start: 2 });
    expect(kind).toBe('poster');
    expect(has(args, '-ss', '5')).toBe(true);
    expect(args.indexOf('-ss')).toBeLessThan(args.indexOf('-i'));
    expect(has(args, '-frames:v', '1')).toBe(true);
    expect(has(args, '-c:v', 'png')).toBe(true);
    expect(has(args, '-map_metadata', '-1')).toBe(true);
    expect(args).toContain('-an');
    expect(args).not.toContain('libwebp');
    expect(args).not.toContain('libx264');
    expect(args.at(-1)).toBe(frame);
    expect(frame).toBe('/work/raw/tabrika-hero-poster.frame.png');
    // never in the repository
    expect(relative(WHERE.root, frame ?? '').startsWith('..')).toBe(true);
    expect(has(webp ?? [], '-q', '80')).toBe(true);
    expect(has(webp ?? [], '-metadata', 'none')).toBe(true);
    expect(webp?.slice(-3)).toEqual([frame, '-o', output]);
  });

  it('writes a still\'s frame with no seek, from the whole input, the same way', () => {
    const { args, webp, frame, output, kind } = plan({ kind: 'still', output: STILL });
    expect(kind).toBe('still');
    expect(args).not.toContain('-ss');
    expect(has(args, '-frames:v', '1')).toBe(true);
    expect(has(args, '-c:v', 'png')).toBe(true);
    expect(has(args, '-map_metadata', '-1')).toBe(true);
    expect(after(args, '-vf')).toBe(cropScale({ x: 0.5, y: 0.5 }, 1280));
    expect(frame).toBe('/work/raw/pepper-page.frame.png');
    expect(has(webp ?? [], '-q', '80')).toBe(true);
    expect(has(webp ?? [], '-metadata', 'none')).toBe(true);
    expect(webp?.slice(-3)).toEqual([frame, '-o', output]);
  });

  it('keeps the focus and the width of the options in the frame it crops and scales', () => {
    const { args, width, height } = plan({ kind: 'still', output: STILL, focus: '0,1', width: 960 });
    expect(after(args, '-vf')).toBe(cropScale({ x: 0, y: 1 }, 960));
    expect([width, height]).toEqual([960, 600]);
  });

  it('needs --poster-at for a poster, within the clip\'s 12 seconds, and takes it for a poster alone', () => {
    expect(refused(() => plan({ kind: 'poster', output: POSTER }))).toMatch(/a poster needs --poster-at/);
    expect(refused(() => plan({ kind: 'poster', output: POSTER, posterAt: 12.5 }))).toMatch(/--poster-at must be within the clip's 12 seconds/);
    expect(refused(() => plan({ kind: 'poster', output: POSTER, posterAt: 'soon' }))).toMatch(/--poster-at must be a number of seconds/);
    expect(has(plan({ kind: 'poster', output: POSTER, posterAt: 12 }).args, '-ss', '12')).toBe(true);
    expect(refused(() => plan({ kind: 'still', output: STILL, posterAt: 1 }))).toMatch(/--poster-at is a poster's alone/);
  });

  it('takes --duration for a clip alone, and --start for a clip or a poster, not a still', () => {
    expect(refused(() => plan({ kind: 'poster', output: POSTER, posterAt: 1, duration: 5 }))).toMatch(/--duration is a clip's alone, not a poster's/);
    expect(refused(() => plan({ kind: 'still', output: STILL, duration: 5 }))).toMatch(/--duration is a clip's alone, not a still's/);
    expect(refused(() => plan({ kind: 'still', output: STILL, start: 1 }))).toMatch(/--start is a clip's or a poster's, not a still's/);
  });

  it('refuses an input that is the frame\'s own name', () => {
    expect(refused(() => plan({ kind: 'still', output: STILL, input: 'pepper-page.frame.png' }))).toMatch(/that name is the frame's/);
  });
});

describe('encodeArgs: where it reads and writes', () => {
  it.each([
    ['a folder outside public/media', 'public/tabrika-hero.mp4'],
    ['the media folder itself', 'public/media/tabrika-hero.mp4'],
    ['another folder of the repository', 'tabrika-hero.mp4'],
    ['a path that climbs out', 'public/media/tabrika/../../../tabrika-hero.mp4'],
    ['an absolute path elsewhere', '/tmp/tabrika-hero.mp4'],
    ['a tool that has no site', 'public/media/other/other-hero.mp4'],
    ['a sub-folder of a tool\'s folder', 'public/media/tabrika/sub/tabrika-hero.mp4'],
    ['a name that does not start with the tool\'s', 'public/media/tabrika/pepper-hero.mp4'],
    ['a name in capitals', 'public/media/tabrika/tabrika-Hero.mp4'],
    ['a clip that is not an mp4', 'public/media/tabrika/tabrika-hero.webm'],
    ['nothing', ''],
  ])('refuses a clip written to %s', (_what, output) => {
    expect(refused(() => plan({ kind: 'clip', output }))).toMatch(/the output must be a file of public\/media|a clip is written to|an output file is needed/);
  });

  it("refuses a poster whose name does not end -poster.webp, and a still named like a poster, and a clip named like a picture", () => {
    expect(refused(() => plan({ kind: 'poster', output: 'public/media/tabrika/tabrika-hero.webp', posterAt: 1 }))).toMatch(/a poster is written to/);
    expect(refused(() => plan({ kind: 'still', output: POSTER }))).toMatch(/is a poster's name, not a still's/);
    expect(refused(() => plan({ kind: 'clip', output: 'public/media/tabrika/tabrika-hero.webp' }))).toMatch(/a clip is written to/);
  });

  it('writes under public/media/<tool>/ for each of the three tools', () => {
    expect([...TOOLS]).toEqual(['pepper', 'tabrika', 'thali']);
    expect([...TOOLS]).toEqual([...MEDIA_TOOLS]);
    for (const tool of TOOLS) expect(plan({ kind: 'still', output: `public/media/${tool}/${tool}-x.webp` }).output).toBe(`/work/repo/public/media/${tool}/${tool}-x.webp`);
  });

  it.each([
    ['a file that climbs out of the raw folder', '../elsewhere.mov', /the input must be a file of \/work\/raw/],
    ['an absolute path outside it', '/Users/ada/Desktop/raw.mov', /the input must be a file of \/work\/raw/],
    ['the raw folder itself', '.', /the input must be a file of \/work\/raw/],
    ['nothing', '', /a raw input file is needed/],
  ])('refuses an input that is %s', (_what, input, problem) => {
    expect(refused(() => encodeArgs({ kind: 'clip', input, output: HERO }, WHERE))).toMatch(problem);
  });

  it('refuses a raw folder that sits inside the repository', () => {
    expect(refused(() => encodeArgs({ kind: 'clip', input: 'raw.mov', output: HERO }, { root: '/work/repo', raw: '/work/repo/raw' }))).toMatch(
      /the input must not be a file of the repository/,
    );
  });

  it('reads raw files from $TMPDIR/spiceopenlab-media, and from the system\'s temp folder with none', () => {
    expect(rawDir({ TMPDIR: '/scratch' })).toBe('/scratch/spiceopenlab-media');
    expect(rawDir({})).toMatch(/spiceopenlab-media$/);
    expect(rawDir({})).not.toContain(ROOT);
  });

  it('refuses a kind it does not know', () => {
    expect(refused(() => plan({ kind: 'gif' as never, output: HERO }))).toMatch(/the kind must be one of clip, poster, still/);
    expect([...KINDS]).toEqual(['clip', 'poster', 'still']);
  });

  it("refuses to run a plan for an input that is not there, before any tool starts", () => {
    expect(refused(() => encode(plan({ kind: 'clip', output: HERO })))).toMatch(/no raw input at \/work\/raw\/raw.mov/);
  });
});

describe('parseArgs', () => {
  it('reads <kind> <raw> <output> and each flag with its value', () => {
    expect(parseArgs(['poster', 'a.mov', POSTER, '--poster-at', '3', '--start', '1', '--focus', '0.3,0.4', '--width', '960'])).toEqual({
      kind: 'poster',
      input: 'a.mov',
      output: POSTER,
      posterAt: '3',
      start: '1',
      focus: '0.3,0.4',
      width: '960',
    });
    expect(parseArgs(['clip', 'a.mov', HERO, '--duration', '8'])).toEqual({ kind: 'clip', input: 'a.mov', output: HERO, duration: '8' });
  });

  it('refuses an unknown flag, a flag with no value, and a flag given twice', () => {
    expect(refused(() => parseArgs(['clip', 'a.mov', HERO, '--quality', '9']))).toMatch(/unknown option --quality/);
    expect(refused(() => parseArgs(['clip', 'a.mov', HERO, '--start']))).toMatch(/--start needs a value/);
    expect(refused(() => parseArgs(['clip', 'a.mov', HERO, '--start', '--focus', '0,0']))).toMatch(/--start needs a value/);
    expect(refused(() => parseArgs(['clip', 'a.mov', HERO, '--start', '1', '--start', '2']))).toMatch(/--start is given twice/);
  });
});

describe('blankUserData and stripWebpMetadata, over files made in memory', () => {
  it('turns every udta and meta box of an MP4 into a free box of the same size, so no offset moves', () => {
    const bytes = mp4Bytes({ userData: ['udta', 'meta'], tracks: [{ meta: true }] });
    const before = bytes.length;
    expect(clipProblems(bytes)).toHaveLength(1);
    expect(blankUserData(bytes)).toBe(3);
    expect(bytes.length).toBe(before);
    expect(clipProblems(bytes)).toEqual([]);
    expect(walk(bytes).filter((one) => one.type === 'free')).toHaveLength(3);
    expect(blankUserData(bytes)).toBe(0);
  });

  it('leaves the media data and a clip with no user data as they are', () => {
    const bytes = mp4Bytes({ payload: 64 });
    const copy = Buffer.from(bytes);
    expect(blankUserData(bytes)).toBe(0);
    expect(bytes.equals(copy)).toBe(true);
  });

  it('refuses an MP4 with a broken box', () => {
    const broken = Buffer.concat([box('ftyp', Buffer.alloc(8)), Buffer.from([0, 0, 0, 200, 0x6d, 0x6f, 0x6f, 0x76])]);
    expect(() => blankUserData(broken)).toThrow(EncodeError);
  });

  it('drops the EXIF, XMP and ICC chunks of a WebP, clears their flags and keeps the picture and its size', () => {
    const dirty = webpBytes({ chunks: ['ICCP', 'EXIF', 'XMP '], payload: 21 });
    expect(pictureProblems(dirty).length).toBeGreaterThan(0);
    const clean = stripWebpMetadata(dirty);
    expect(pictureProblems(clean)).toEqual([]);
    expect(webpFacts(clean)).toMatchObject({ chunks: ['VP8X', 'VP8 '], width: 1280, height: 800, flags: 0 });
    // the RIFF size is the rest of the file
    expect(clean.readUInt32LE(4)).toBe(clean.length - 8);
  });

  it('leaves a clean WebP as it is, and refuses bytes that are no WebP', () => {
    const plain = webpBytes();
    expect(stripWebpMetadata(plain).equals(plain)).toBe(true);
    expect(() => stripWebpMetadata(Buffer.from('not a webp at all, long enough to read'))).toThrow(EncodeError);
    expect(() => stripWebpMetadata(webpBytes({ form: 'WAVE' }))).toThrow(/not a WebP/);
  });
});
