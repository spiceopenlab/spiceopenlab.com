// Encodes a raw recording or screenshot into a tool site's media, under public/media/<slug>/: a clip is an MP4 (H.264, no sound,
// fast start, at most 12 s and 2,500,000 bytes), a poster or a still a WebP of one frame (at most 150,000 bytes), each 16:10 at
// 1280 × 800, or 960 × 600 for frames recorded at scale 1. The input is cropped to 16:10 around a focus point (the centre by
// default) before it is scaled, so it is never stretched, and every file leaves with no metadata. Raw inputs are read from
// $TMPDIR/spiceopenlab-media/ and never from the repository. ffmpeg (with libx264) encodes a clip; for a poster or a still it
// writes the frame as a lossless PNG beside the raw input, and cwebp (libwebp's own encoder) turns that into the WebP with no
// metadata (`-metadata none`). Node built-ins only.
//
//   node scripts/media/encode.mjs clip   <raw> public/media/<slug>/<slug>-<what>.mp4 [--start s] [--duration s] [--focus x,y] [--width 1280|960]
//   node scripts/media/encode.mjs poster <raw> public/media/<slug>/<slug>-<what>-poster.webp --poster-at s [--start s] [--focus x,y] [--width 1280|960]
//   node scripts/media/encode.mjs still  <raw> public/media/<slug>/<slug>-<what>.webp [--focus x,y] [--width 1280|960]
//
// <raw> is a file name or a path inside the raw folder. `--start` and `--duration` cut the clip from the raw recording; a
// poster's `--poster-at` is its moment in the clip, so it takes the clip's `--start` too. `--focus x,y` is the point, each from 0
// to 1 of the raw frame's width and height, that the 16:10 crop keeps at its centre as far as the frame allows.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = fileURLToPath(new URL('../..', import.meta.url));

/** The tools, each a folder of public/media/. */
export const TOOLS = ['pepper', 'tabrika', 'thali'];

export const KINDS = ['clip', 'poster', 'still'];

/** What a file may be: its widths (each 16:10), a clip's longest run, and each file's most bytes. */
export const LIMITS = Object.freeze({
  widths: Object.freeze([1280, 960]),
  clipSeconds: 12,
  clipBytes: 2_500_000,
  pictureBytes: 150_000,
});

/** A refusal: a wrong argument, an input outside the raw folder, an output outside public/media/<slug>/. */
export class EncodeError extends Error {
  name = 'EncodeError';
}

/** Where raw recordings and screenshots wait, outside the repository. @param {Readonly<Record<string, string | undefined>>} [env] */
export function rawDir(env = process.env) {
  return join(env.TMPDIR || tmpdir(), 'spiceopenlab-media');
}

/** A path inside a folder, never the folder itself. @param {string} path @param {string} dir */
const isInside = (path, dir) => {
  const rel = relative(dir, path);
  return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);
};

/** @param {unknown} value @param {string} what */
function seconds(value, what) {
  const number = typeof value === 'number' ? value : Number(value);
  if (value === undefined || value === '' || !Number.isFinite(number) || number < 0)
    throw new EncodeError(`${what} must be a number of seconds, 0 or more`);
  return number;
}

/** @param {unknown} value @returns {{x: number, y: number}} */
function focusOf(value) {
  if (value === undefined) return { x: 0.5, y: 0.5 };
  const parts = String(value).split(',');
  const [x, y] = parts.map((part) => (part.trim() === '' ? Number.NaN : Number(part)));
  const valid = (n) => n !== undefined && Number.isFinite(n) && n >= 0 && n <= 1;
  if (parts.length !== 2 || !valid(x) || !valid(y))
    throw new EncodeError(`--focus must be x,y, each from 0 to 1 (0.5,0.5 is the centre), not "${String(value)}"`);
  return { x: /** @type {number} */ (x), y: /** @type {number} */ (y) };
}

/**
 * The filter that crops the frame to the largest 16:10 box it holds, as near its focus as the frame allows, then scales that box
 * to the width: the crop's sides are 16 and 10 times one whole number, so the scale never stretches it.
 * @param {{x: number, y: number}} focus
 * @param {number} width
 */
export function cropScale(focus, width) {
  const unit = 'floor(min(iw/16,ih/10))';
  const x = `max(0,min(iw-ow,iw*${focus.x}-ow/2))`;
  const y = `max(0,min(ih-oh,ih*${focus.y}-oh/2))`;
  return `crop=w='16*${unit}':h='10*${unit}':x='${x}':y='${y}',scale=${width}:${(width * 10) / 16}:flags=lanczos,setsar=1`;
}

/**
 * Where an output may go: public/media/<slug>/<slug>-<what>.mp4 for a clip, …-poster.webp for a poster, ….webp for a still.
 * @param {string} kind
 * @param {string} output
 * @param {string} root
 */
function outputOf(kind, output, root) {
  if (typeof output !== 'string' || output === '') throw new EncodeError('an output file is needed');
  const path = resolve(root, output);
  const media = join(root, 'public', 'media');
  const rel = relative(media, path);
  const parts = rel.split(sep);
  const slug = parts[0] ?? '';
  if (!isInside(path, media) || parts.length !== 2 || !TOOLS.includes(slug))
    throw new EncodeError(`the output must be a file of public/media/<slug>/ (${TOOLS.join(', ')}), not ${output}`);
  const name = basename(path);
  const ending = kind === 'clip' ? '.mp4' : kind === 'poster' ? '-poster.webp' : '.webp';
  const shape = kind === 'clip' ? /\.mp4$/ : kind === 'poster' ? /-poster\.webp$/ : /\.webp$/;
  if (!new RegExp(`^${slug}-[a-z0-9]+(?:-[a-z0-9]+)*\\.(?:mp4|webp)$`).test(name) || !shape.test(name))
    throw new EncodeError(`a ${kind} is written to public/media/${slug}/${slug}-<what>${ending}, not ${name}`);
  if (kind === 'still' && name.endsWith('-poster.webp')) throw new EncodeError(`${name} is a poster's name, not a still's`);
  return path;
}

/**
 * The input, a file of the raw folder: a name or a path inside it, never inside the repository.
 * @param {string} input
 * @param {string} raw
 * @param {string} root
 */
function inputOf(input, raw, root) {
  if (typeof input !== 'string' || input === '') throw new EncodeError('a raw input file is needed');
  const path = resolve(raw, input);
  if (!isInside(path, raw)) throw new EncodeError(`the input must be a file of ${raw}, not ${input}`);
  if (path === root || isInside(path, root)) throw new EncodeError(`the input must not be a file of the repository: ${input}`);
  return path;
}

/**
 * @typedef {object} EncodeOptions
 * @property {'clip' | 'poster' | 'still'} kind
 * @property {string} input        a file of the raw folder
 * @property {string} output       a file of public/media/<slug>/, from the repository's root
 * @property {number | string} [start]     a clip's or poster's first second in the raw recording (0)
 * @property {number | string} [duration]  a clip's length in seconds (12, at most 12)
 * @property {number | string} [posterAt]  a poster's moment in the clip, in seconds (needed for a poster)
 * @property {string} [focus]      x,y from 0 to 1 (0.5,0.5)
 * @property {number | string} [width]     1280 or 960 (1280)
 */

/**
 * @typedef {object} EncodePlan
 * @property {string[]} args       ffmpeg's arguments: the clip, or a poster's or still's frame as a lossless PNG
 * @property {string[]} [webp]     cwebp's arguments, from that frame to the WebP (a poster or a still)
 * @property {string} [frame]      the frame's PNG, in the raw folder, removed once the WebP is written
 * @property {string} input
 * @property {string} output
 * @property {'clip' | 'poster' | 'still'} kind
 * @property {number} width
 * @property {number} height
 */

/**
 * The commands for one file, and where they read and write; a refusal throws an EncodeError.
 * @param {EncodeOptions} options
 * @param {{root?: string, raw?: string}} [where] the repository's root and the raw folder (this repository's and $TMPDIR's)
 * @returns {EncodePlan}
 */
export function encodeArgs(options, where = {}) {
  const root = resolve(where.root ?? ROOT);
  const raw = resolve(where.raw ?? rawDir());
  const kind = options.kind;
  if (!KINDS.includes(kind)) throw new EncodeError(`the kind must be one of ${KINDS.join(', ')}, not ${String(kind)}`);
  const output = outputOf(kind, options.output, root);
  const input = inputOf(options.input, raw, root);
  const width = options.width === undefined ? LIMITS.widths[0] : Number(options.width);
  if (!LIMITS.widths.includes(width))
    throw new EncodeError(`--width must be ${LIMITS.widths.join(' or ')}, not ${String(options.width)}`);
  const height = (width * 10) / 16;
  const filter = cropScale(focusOf(options.focus), width);
  const start = options.start === undefined ? 0 : seconds(options.start, '--start');
  const head = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y'];
  const clean = ['-map', '0:v:0', '-an', '-sn', '-dn', '-map_metadata', '-1', '-map_chapters', '-1'];
  const exact = ['-fflags', '+bitexact', '-flags:v', '+bitexact'];
  if (options.posterAt !== undefined && kind !== 'poster') throw new EncodeError('--poster-at is a poster\'s alone');

  if (kind === 'clip') {
    const duration = options.duration === undefined ? LIMITS.clipSeconds : seconds(options.duration, '--duration');
    if (duration <= 0 || duration > LIMITS.clipSeconds)
      throw new EncodeError(`--duration must be more than 0 and at most ${LIMITS.clipSeconds} seconds, not ${duration}`);
    const args = [
      ...head,
      '-ss', String(start),
      '-i', input,
      '-t', String(duration),
      ...clean,
      // the encoder's name, which the muxer would write into the track's sample entry
      '-metadata:s:v:0', 'encoder=',
      '-vf', filter,
      '-r', '30',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
      // x264's own note of its version and settings, in the stream: dropped with every other SEI unit
      '-bsf:v', 'filter_units=remove_types=6',
      ...exact,
      '-movflags', '+faststart',
      output,
    ];
    return { args, input, output, kind, width, height };
  }
  if (options.duration !== undefined) throw new EncodeError(`--duration is a clip's alone, not a ${kind}'s`);
  let at = start;
  if (kind === 'poster') {
    if (options.posterAt === undefined) throw new EncodeError('a poster needs --poster-at <seconds>, its moment in the clip');
    const posterAt = seconds(options.posterAt, '--poster-at');
    if (posterAt > LIMITS.clipSeconds)
      throw new EncodeError(`--poster-at must be within the clip's ${LIMITS.clipSeconds} seconds`);
    at = start + posterAt;
  } else if (options.start !== undefined) throw new EncodeError("--start is a clip's or a poster's, not a still's");
  // the frame, lossless and opaque, beside the raw input: never in the repository
  const frame = join(raw, `${basename(output, '.webp')}.frame.png`);
  if (frame === input) throw new EncodeError(`the input may not be named ${basename(frame)}: that name is the frame's`);
  const args = [
    ...head,
    ...(kind === 'poster' ? ['-ss', String(at)] : []),
    '-i', input,
    ...clean,
    '-vf', filter,
    '-frames:v', '1',
    '-c:v', 'png', '-pix_fmt', 'rgb24',
    ...exact,
    frame,
  ];
  const webp = ['-quiet', '-q', '80', '-m', '6', '-metadata', 'none', frame, '-o', output];
  return { args, webp, frame, input, output, kind, width, height };
}

const FLAGS = { '--start': 'start', '--duration': 'duration', '--poster-at': 'posterAt', '--focus': 'focus', '--width': 'width' };

/**
 * The command line's options: `<kind> <raw> <output> [--flag value]…`.
 * @param {string[]} argv
 * @returns {EncodeOptions}
 */
export function parseArgs(argv) {
  const [kind, input, output, ...rest] = argv;
  /** @type {Record<string, string>} */
  const options = {};
  for (let i = 0; i < rest.length; i += 2) {
    const flag = rest[i] ?? '';
    const key = FLAGS[/** @type {keyof typeof FLAGS} */ (flag)];
    const value = rest[i + 1];
    if (!key) throw new EncodeError(`unknown option ${flag}: ${Object.keys(FLAGS).join(', ')}`);
    if (value === undefined || value.startsWith('--')) throw new EncodeError(`${flag} needs a value`);
    if (key in options) throw new EncodeError(`${flag} is given twice`);
    options[key] = value;
  }
  return /** @type {EncodeOptions} */ ({ kind, input, output, ...options });
}

/** Boxes whose children are boxes, walked to find user data. */
const CONTAINERS = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl', 'edts', 'dinf', 'mvex', 'moof', 'traf']);
const USER_DATA = new Set(['udta', 'meta']);
const FREE = [0x66, 0x72, 0x65, 0x65];

/**
 * Turns every udta and meta box of an MP4 into a free box of the same size, its bytes zeroed: ffmpeg's mp4 muxer always writes an
 * iTunes meta box (empty with no metadata), and a free box of the same size keeps every offset of the file. Changes the bytes in
 * place; returns how many boxes it blanked.
 * @param {Uint8Array} bytes
 */
export function blankUserData(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let blanked = 0;
  /** @param {number} start @param {number} end */
  const walk = (start, end) => {
    let at = start;
    while (at + 8 <= end) {
      let size = view.getUint32(at);
      let head = 8;
      if (size === 1) {
        if (at + 16 > end) throw new EncodeError('the MP4 has a broken box');
        size = Number(view.getBigUint64(at + 8));
        head = 16;
      } else if (size === 0) size = end - at;
      if (size < head || at + size > end) throw new EncodeError('the MP4 has a broken box');
      const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
      if (USER_DATA.has(type)) {
        bytes.set(FREE, at + 4);
        bytes.fill(0, at + head, at + size);
        blanked += 1;
      } else if (CONTAINERS.has(type)) walk(at + head, at + size);
      at += size;
    }
  };
  walk(0, bytes.length);
  return blanked;
}

/** The WebP chunks that carry metadata, and their flags in a VP8X header. */
const WEBP_METADATA = new Map([
  ['ICCP', 0x20],
  ['EXIF', 0x08],
  ['XMP ', 0x04],
]);

/**
 * A WebP without its EXIF, XMP and ICC profile chunks, its VP8X header's flags for them cleared; throws on a file that is not a
 * WebP.
 * @param {Uint8Array} bytes
 * @returns {Buffer}
 */
export function stripWebpMetadata(bytes) {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (file.length < 12 || file.toString('latin1', 0, 4) !== 'RIFF' || file.toString('latin1', 8, 12) !== 'WEBP')
    throw new EncodeError('not a WebP file');
  /** @type {Buffer[]} */
  const kept = [];
  let flags = 0;
  let at = 12;
  while (at + 8 <= file.length) {
    const size = file.readUInt32LE(at + 4);
    const end = at + 8 + size + (size % 2);
    if (end > file.length) throw new EncodeError('the WebP has a broken chunk');
    const fourcc = file.toString('latin1', at, at + 4);
    const flag = WEBP_METADATA.get(fourcc);
    if (flag === undefined) kept.push(file.subarray(at, end));
    else flags |= flag;
    at = end;
  }
  const body = Buffer.concat(kept);
  const out = Buffer.alloc(12 + body.length);
  out.write('RIFF', 0, 'latin1');
  out.writeUInt32LE(4 + body.length, 4);
  out.write('WEBP', 8, 'latin1');
  body.copy(out, 12);
  if (out.length >= 21 && out.toString('latin1', 12, 16) === 'VP8X') out[20] = (out[20] ?? 0) & ~flags;
  return out;
}

/**
 * What this Mac lacks for a kind: ffmpeg, its libx264 for a clip, cwebp for a poster or a still; none when all are there.
 * @param {string} kind
 * @returns {string | undefined}
 */
function missingTool(kind) {
  const ffmpeg = spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' });
  if (ffmpeg.error) return 'ffmpeg';
  if (kind === 'clip') return /^\s*V\S*\s+libx264\s/m.test(ffmpeg.stdout) ? undefined : "ffmpeg's libx264 encoder";
  return spawnSync('cwebp', ['-version'], { encoding: 'utf8' }).error ? 'cwebp (libwebp, `brew install webp`)' : undefined;
}

/**
 * Runs a plan: ffmpeg, then for a poster or a still cwebp over its frame (the frame removed after); then the file's metadata is
 * stripped (an MP4's user data blanked, a WebP's EXIF, XMP and ICC chunks dropped) and its bytes checked: a file over its limit is
 * removed. Returns its size in bytes; throws an EncodeError on any failure.
 * @param {EncodePlan} plan
 * @param {{root?: string}} [where] the repository's root, for the messages
 */
export function encode(plan, where = {}) {
  const shown = relative(resolve(where.root ?? ROOT), plan.output);
  if (!existsSync(plan.input)) throw new EncodeError(`no raw input at ${plan.input}`);
  if (!existsSync(dirname(plan.output))) throw new EncodeError(`no folder ${dirname(shown)}: make it first`);
  const missing = missingTool(plan.kind);
  if (missing) throw new EncodeError(`${missing} is needed to write a ${plan.kind}, and this Mac has none`);
  const run = spawnSync('ffmpeg', plan.args, { stdio: ['ignore', 'inherit', 'inherit'] });
  if (run.error || run.status !== 0) throw new EncodeError(`ffmpeg failed (exit ${run.status ?? run.signal ?? run.error})`);
  if (plan.kind === 'clip') {
    const written = readFileSync(plan.output);
    blankUserData(written);
    writeFileSync(plan.output, written);
  } else {
    if (!plan.webp || !plan.frame) throw new EncodeError(`a ${plan.kind}'s plan needs its frame and cwebp's arguments`);
    const webp = spawnSync('cwebp', plan.webp, { stdio: ['ignore', 'inherit', 'inherit'] });
    unlinkSync(plan.frame);
    if (webp.error || webp.status !== 0) throw new EncodeError(`cwebp failed (exit ${webp.status ?? webp.signal ?? webp.error})`);
    writeFileSync(plan.output, stripWebpMetadata(readFileSync(plan.output)));
  }
  const bytes = statSync(plan.output).size;
  const most = plan.kind === 'clip' ? LIMITS.clipBytes : LIMITS.pictureBytes;
  if (bytes > most) {
    unlinkSync(plan.output);
    throw new EncodeError(`${shown} was ${bytes} bytes, over ${most}: removed; record a shorter or calmer run`);
  }
  return bytes;
}

function main() {
  try {
    const plan = encodeArgs(parseArgs(process.argv.slice(2)));
    const bytes = encode(plan);
    console.log(`✓ encode: ${relative(ROOT, plan.output)}, ${plan.width} × ${plan.height}, ${bytes} bytes`);
  } catch (error) {
    console.error(`✗ encode: ${error instanceof Error ? error.message : 'the encode failed'}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
