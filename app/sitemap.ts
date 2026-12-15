import type { MetadataRoute } from 'next';
import { LAB } from '../content/lab';
import { PROJECTS, projectHref } from '../content/projects';

export const dynamic = 'force-static';

/** The four pages, on the site's one public address. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', ...PROJECTS.map(projectHref)].map((path) => ({ url: new URL(path, LAB.origin).href }));
}
