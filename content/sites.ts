// The hosts this repository builds, one static build each: www, the lab's own site, and each tool's site on its own subdomain.
// `scripts/build-sites.mjs` runs `next build` once per key with `SITE` set to it, and the server modules (the layout, the pages,
// the sitemap and robots.txt) read it through `siteOf`. A client module never reads `SITE`: the browser has none, so the layout
// hands the host to every part as a prop.
import { THEME } from '../app/theme';
import { LAB } from './lab';
import type { Project } from './project';
import { projectBySlug } from './projects';

/** The hosts, in build and deploy order: www, then each tool's own. */
export const SITE_KEYS = ['www', 'pepper', 'tabrika', 'thali'] as const;

export type SiteKey = (typeof SITE_KEYS)[number];

/** A tool's host: its key is its project's slug. */
export type ToolKey = Exclude<SiteKey, 'www'>;

type SiteBase = {
  /** The value of `SITE` that builds it. */
  key: SiteKey;
  /** Its one public address, with no trailing slash: canonical URLs, the sitemap and robots.txt are built on it. */
  origin: string;
  /** The theme its `<html>`, header and footer wear: the lab's on www, the tool's own on its host. */
  theme: string;
  /** Its name: the header's way home, the footer's brand, and what every title ends with. */
  name: string;
  /** Its home page's title and description, and its share card's. */
  title: string;
  description: string;
};

/** www, the lab's site. */
export type LabSite = SiteBase & { key: 'www'; project?: undefined };

/** A tool's own site, at `/` of its subdomain. */
export type ToolSite = SiteBase & { key: ToolKey; project: Project };

export type Site = LabSite | ToolSite;

function toolSite(key: ToolKey): ToolSite {
  const project = projectBySlug(key);
  if (!project) throw new Error(`content/projects holds no project "${key}", whose host it would be`);
  return {
    key,
    origin: `https://${key}.spiceopenlab.com`,
    theme: key,
    name: project.name,
    title: `${project.name} · ${LAB.name}`,
    description: project.summary,
    project,
  };
}

export const SITES: Readonly<{ www: LabSite } & Record<ToolKey, ToolSite>> = {
  www: { key: 'www', origin: LAB.origin, theme: THEME, name: LAB.name, title: LAB.title, description: LAB.description },
  pepper: toolSite('pepper'),
  tabrika: toolSite('tabrika'),
  thali: toolSite('thali'),
};

const isSiteKey = (value: string): value is SiteKey => (SITE_KEYS as readonly string[]).includes(value);

/**
 * The host a build is for, from `SITE` (or the value given): unset, www; one of the four keys, that host. Any other value, the
 * empty one included, is refused with an error that names the four keys, so a mistyped build fails instead of building www.
 */
export function siteOf(value: string | undefined = process.env.SITE): Site {
  if (value === undefined) return SITES.www;
  if (isSiteKey(value)) return SITES[value];
  throw new Error(`SITE must be one of ${SITE_KEYS.join(', ')}, not ${JSON.stringify(value)}`);
}
