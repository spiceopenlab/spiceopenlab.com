import type { AmbientProps } from '@spiceopenlab/ui/ambient';
import type { SpotlightProps } from '@spiceopenlab/ui/spotlight';

/**
 * How a tool's site differs from the other two beyond its theme: the lit ground behind its billboard and the way its Spotlight
 * moves, so the three sites never read as one page recoloured.
 */
export type ToolLook = {
  /** The billboard's Ambient: Tabrika a grid, Pepper a mesh, Thali dots. */
  ground: NonNullable<AmbientProps['pattern']>;
  /** Its Spotlight: Pepper's steps follow the scroll, Tabrika's and Thali's are tabs. */
  spotlight: NonNullable<SpotlightProps['mode']>;
};

const LOOKS: Readonly<Record<string, ToolLook>> = {
  pepper: { ground: 'mesh', spotlight: 'scroll' },
  tabrika: { ground: 'grid', spotlight: 'tabs' },
  thali: { ground: 'dots', spotlight: 'tabs' },
};

/** A tool with no look of its own (a new tool, a test's example): one soft light and tabs. */
const DEFAULT_LOOK: ToolLook = { ground: 'glow', spotlight: 'tabs' };

/** The look of a tool's site, by its slug. */
export function lookOf(slug: string): ToolLook {
  return LOOKS[slug] ?? DEFAULT_LOOK;
}

/** The shape of every recorded file and of the box round it: 16:10, held before the file loads. */
export const MEDIA_RATIO = 16 / 10;
