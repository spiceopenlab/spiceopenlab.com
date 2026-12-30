import type { MetadataRoute } from 'next';
import { siteOf } from '../content/sites';

export const dynamic = 'force-static';

/** Every crawler may index the host; its sitemap, on its own address, lists its pages. */
export default function robots(): MetadataRoute.Robots {
  const { origin } = siteOf();
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: new URL('/sitemap.xml', origin).href,
    host: origin,
  };
}
