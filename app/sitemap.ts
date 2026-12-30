import type { MetadataRoute } from 'next';
import { PROJECTS, projectHref } from '../content/projects';
import { siteOf } from '../content/sites';

export const dynamic = 'force-static';

/** The host's pages, on its one public address: www's index and the three project pages; a tool's own host, its home alone. */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = siteOf();
  const paths = site.project ? ['/'] : ['/', ...PROJECTS.map(projectHref)];
  return paths.map((path) => ({ url: new URL(path, site.origin).href }));
}
