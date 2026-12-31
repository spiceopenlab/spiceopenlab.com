// Small MP4 and WebP files made in memory, for the media test's readers: each carries just the boxes and chunks the checks read, so
// a good file and each way of being wrong are a few lines. No real encode, no file on disk.

const ascii = (text: string) => Buffer.from(text, 'latin1');
const u32 = (value: number) => {
  const out = Buffer.alloc(4);
  out.writeUInt32BE(value >>> 0);
  return out;
};

/** An ISO box: its size, its four-letter type and its body. */
export function box(type: string, ...body: Buffer[]): Buffer {
  const payload = Buffer.concat(body);
  return Buffer.concat([u32(8 + payload.length), ascii(type), payload]);
}

export type TrackOptions = { handler?: string; width?: number; height?: number; /** A `meta` box inside the track. */ meta?: boolean };

/** A track: its header (width and height as 16.16 fixed point) and the handler that says video, sound or text. */
function track({ handler = 'vide', width = 1280, height = 800, meta = false }: TrackOptions) {
  const header = Buffer.alloc(84);
  header.writeUInt32BE(width * 65536, 76);
  header.writeUInt32BE(height * 65536, 80);
  const hdlr = Buffer.concat([Buffer.alloc(8), ascii(handler), Buffer.alloc(13)]);
  return box('trak', box('tkhd', header), box('mdia', box('hdlr', hdlr)), ...(meta ? [box('meta', Buffer.alloc(8))] : []));
}

export type Mp4Options = {
  /** The tracks, in order: one video track by default. */
  tracks?: TrackOptions[];
  /** The movie's creation time in seconds since 1904: 0 when nothing is written. */
  created?: number;
  /** Put `mdat` before `moov`, as a file that needs the whole download before it plays. */
  mdatFirst?: boolean;
  /** Boxes of user data written into `moov`. */
  userData?: ('udta' | 'meta')[];
  /** The first box of the file (`ftyp`). */
  first?: string;
  /** Bytes of media data, to give the file a size. */
  payload?: number;
  /** A version 1 movie header, whose creation time takes 8 bytes. */
  longHeader?: boolean;
};

/** An MP4 with a movie header, its tracks and its media data. */
export function mp4Bytes(options: Mp4Options = {}): Buffer {
  const { tracks = [{}], created = 0, mdatFirst = false, userData = [], first = 'ftyp', payload = 16, longHeader = false } = options;
  const mvhd = longHeader ? Buffer.concat([Buffer.from([1, 0, 0, 0]), Buffer.alloc(8), Buffer.alloc(100)]) : Buffer.alloc(100);
  if (longHeader) mvhd.writeBigUInt64BE(BigInt(created), 4);
  else mvhd.writeUInt32BE(created, 4);
  const moov = box(
    'moov',
    box('mvhd', mvhd),
    ...tracks.map(track),
    ...userData.map((type) => box(type, Buffer.alloc(8))),
  );
  const mdat = box('mdat', Buffer.alloc(payload));
  const ftyp = box(first, ascii('isom'), u32(0), ascii('isomavc1'));
  return Buffer.concat(mdatFirst ? [ftyp, mdat, moov] : [ftyp, moov, mdat]);
}

export type WebpOptions = {
  /** How the picture is coded: lossy (`VP8 `, the default), lossless (`VP8L`) or extended (`VP8X`, then `VP8 `). */
  coding?: 'VP8 ' | 'VP8L' | 'VP8X';
  width?: number;
  height?: number;
  /** Metadata chunks written after the picture: `EXIF`, `XMP ` and `ICCP`. */
  chunks?: ('EXIF' | 'XMP ' | 'ICCP')[];
  /** Bytes of picture data after the header, to give the file a size. */
  payload?: number;
  /** A file that is not a WebP: the container's form type. */
  form?: string;
};

const FLAGS: Record<string, number> = { ICCP: 0x20, EXIF: 0x08, 'XMP ': 0x04 };

function chunk(type: string, body: Buffer): Buffer {
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  const pad = body.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0);
  return Buffer.concat([ascii(type), size, body, pad]);
}

/** A lossy picture's frame header: its tag, the start code and its 14-bit width and height. */
function lossy(width: number, height: number, payload: number) {
  const head = Buffer.alloc(10);
  head.set([0x10, 0x02, 0x00, 0x9d, 0x01, 0x2a], 0);
  head.writeUInt16LE(width, 6);
  head.writeUInt16LE(height, 8);
  return Buffer.concat([head, Buffer.alloc(payload)]);
}

/** A WebP with the picture of the given size and the metadata chunks asked for. */
export function webpBytes(options: WebpOptions = {}): Buffer {
  const { coding = 'VP8 ', width = 1280, height = 800, chunks = [], payload = 8, form = 'WEBP' } = options;
  const picture =
    coding === 'VP8L'
      ? (() => {
          const body = Buffer.alloc(5 + payload);
          body[0] = 0x2f;
          body.writeUInt32LE(((width - 1) & 0x3fff) | (((height - 1) & 0x3fff) << 14), 1);
          return chunk('VP8L', body);
        })()
      : chunk('VP8 ', lossy(width, height, payload));
  const parts: Buffer[] = [];
  if (coding === 'VP8X' || chunks.length > 0) {
    const flags = chunks.reduce((all, type) => all | (FLAGS[type] ?? 0), 0);
    const head = Buffer.alloc(10);
    head[0] = flags;
    head.writeUIntLE(width - 1, 4, 3);
    head.writeUIntLE(height - 1, 7, 3);
    parts.push(chunk('VP8X', head));
  }
  parts.push(picture, ...chunks.map((type) => chunk(type, Buffer.alloc(6))));
  const body = Buffer.concat([ascii(form), ...parts]);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  return Buffer.concat([ascii('RIFF'), size, body]);
}
