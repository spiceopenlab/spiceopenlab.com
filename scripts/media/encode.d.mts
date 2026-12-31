// The types of scripts/media/encode.mjs, for the tests that import it.

export declare const ROOT: string;
export declare const TOOLS: readonly string[];
export declare const KINDS: readonly ('clip' | 'poster' | 'still')[];
export declare const LIMITS: Readonly<{
  widths: readonly number[];
  clipSeconds: number;
  clipBytes: number;
  pictureBytes: number;
}>;

export declare class EncodeError extends Error {}

export type EncodeOptions = {
  kind: 'clip' | 'poster' | 'still';
  /** A file of the raw folder: a name or a path inside it. */
  input: string;
  /** A file of public/media/<slug>/, from the repository's root. */
  output: string;
  /** A clip's or poster's first second in the raw recording (0). */
  start?: number | string;
  /** A clip's length in seconds (12, at most 12). */
  duration?: number | string;
  /** A poster's moment in the clip, in seconds (needed for a poster). */
  posterAt?: number | string;
  /** x,y from 0 to 1 (0.5,0.5). */
  focus?: string;
  /** 1280 or 960 (1280). */
  width?: number | string;
};

export type EncodePlan = {
  /** ffmpeg's arguments: the clip, or a poster's or still's frame as a lossless PNG in the raw folder. */
  args: string[];
  /** cwebp's arguments, from that frame to the WebP (a poster or a still). */
  webp?: string[];
  /** The frame's PNG, removed once the WebP is written. */
  frame?: string;
  input: string;
  output: string;
  kind: 'clip' | 'poster' | 'still';
  width: number;
  height: number;
};

export declare function rawDir(env?: Readonly<Record<string, string | undefined>>): string;
export declare function cropScale(focus: { x: number; y: number }, width: number): string;
export declare function encodeArgs(options: EncodeOptions, where?: { root?: string; raw?: string }): EncodePlan;
export declare function parseArgs(argv: string[]): EncodeOptions;
export declare function encode(plan: EncodePlan, where?: { root?: string }): number;
export declare function blankUserData(bytes: Uint8Array): number;
export declare function stripWebpMetadata(bytes: Uint8Array): Buffer;
