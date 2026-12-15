import type { MetadataRoute } from 'next';
import { LAB } from '../content/lab';

export const dynamic = 'force-static';

/** Every crawler may index the site; the sitemap lists its pages. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: new URL('/sitemap.xml', LAB.origin).href,
    host: LAB.origin,
  };
}
