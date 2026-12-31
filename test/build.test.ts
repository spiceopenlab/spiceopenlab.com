// @vitest-environment jsdom
// The four static builds, one per host (`pnpm build`: scripts/build-sites.mjs writes sites/www, sites/pepper, sites/tabrika and
// sites/thali), read as the static export serves them. Run `pnpm build` first.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { LAB } from '../content/lab';
import { MEDIA } from '../content/media';
import { PROJECTS } from '../content/projects';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITES = join(ROOT, 'sites');

const HOSTS = ['www', 'pepper', 'tabrika', 'thali'] as const;
type Host = (typeof HOSTS)[number];
const TOOLS = ['pepper', 'tabrika', 'thali'] as const;
const ORIGIN: Record<Host, string> = {
  www: 'https://www.spiceopenlab.com',
  pepper: 'https://pepper.spiceopenlab.com',
  tabrika: 'https://tabrika.spiceopenlab.com',
  thali: 'https://thali.spiceopenlab.com',
};

/**
 * The theme `<html>` must carry on www: the THEME the theme module exports, read from its source, as this suite runs with no JSX
 * transform (Piment here, Salt in the public copy's overlay). A tool's host wears the tool's own slug.
 */
function theme(host: Host): string {
  if (host !== 'www') return host;
  const source = readFileSync(join(ROOT, 'app/theme.tsx'), 'utf8');
  const found = /export\s+const\s+THEME\b[^=]*=\s*(['"])([a-z][a-z0-9-]*)\1/.exec(source)?.[2];
  if (!found) throw new Error('app/theme.tsx exports no THEME string');
  return found;
}

/** The mode `<html>` carries before any script runs: the MODE the theme module exports, read from its source as THEME is. */
function mode(): string {
  const source = readFileSync(join(ROOT, 'app/theme.tsx'), 'utf8');
  const found = /export\s+const\s+MODE\b[^=]*=\s*(['"])(light|dark|system)\1/.exec(source)?.[2];
  if (!found) throw new Error('app/theme.tsx exports no MODE string');
  return found;
}

const dir = (host: Host) => join(SITES, host);
const read = (host: Host, file: string) => readFileSync(join(dir(host), file), 'utf8');
const parse = (host: Host, file: string) => new DOMParser().parseFromString(read(host, file), 'text/html');
const hrefs = (root: ParentNode) => [...root.querySelectorAll('a[href]')].map((link) => link.getAttribute('href') ?? '');

/**
 * What a first visit downloads: index.html, every script and stylesheet it links on its own host, each gzipped at level 9, and
 * the poster of the first clip in `main` (its hero, in the document's order), which an image already is.
 */
function firstLoad(host: Host) {
  const doc = parse(host, 'index.html');
  const gzipped = (bytes: Buffer) => gzipSync(bytes, { level: 9 }).length;
  const assets = [
    ...new Set(
      [...doc.querySelectorAll('script[src], link[rel="stylesheet"][href], link[rel="preload"][as="script"][href], link[rel="preload"][as="style"][href]')]
        .map((node) => node.getAttribute('src') ?? node.getAttribute('href') ?? '')
        .filter((path) => path.startsWith('/') && !path.startsWith('//'))
        .map((path) => path.split(/[?#]/)[0] ?? ''),
    ),
  ];
  const poster = doc.querySelector('main video')?.getAttribute('poster');
  const posterBytes = poster ? readFileSync(join(dir(host), poster.split(/[?#]/)[0] ?? '')).length : 0;
  const bytes = gzipped(readFileSync(join(dir(host), 'index.html'))) + assets.reduce((sum, path) => sum + gzipped(readFileSync(join(dir(host), path))), 0) + posterBytes;
  return { bytes, assets, poster: posterBytes };
}

const FILES = ['index.html', '404.html', 'sitemap.xml', 'robots.txt', '_headers', '_redirects'];
const WWW_PAGES: [file: string, canonical: string][] = [
  ['index.html', `${ORIGIN.www}/`],
  ['pepper/index.html', `${ORIGIN.www}/pepper/`],
  ['tabrika/index.html', `${ORIGIN.www}/tabrika/`],
  ['thali/index.html', `${ORIGIN.www}/thali/`],
];

/** A theme scope, not the portal its provider keeps beside it for overlays. */
const themes = (doc: Document) => [...doc.querySelectorAll('main [data-sp-theme]:not([data-sp-portal])')].map((node) => node.getAttribute('data-sp-theme'));

describe.each(HOSTS)('the static build of %s', (host) => {
  it('holds its home page, its not-found page, its sitemap, robots.txt, its headers and its redirects', () => {
    for (const file of FILES) expect(existsSync(join(dir(host), file)), `sites/${host}/${file}`).toBe(true);
  });

  it.each(['index.html', '404.html'])('%s: lang, theme, mode, one main region, a title and a description', (file) => {
    const doc = parse(host, file);
    const html = doc.documentElement;
    expect(html.getAttribute('lang')).toBe('en');
    expect(html.getAttribute('data-sp-theme')).toBe(theme(host));
    expect(html.getAttribute('data-sp-mode')).toBe(mode());
    expect(html.getAttribute('data-sp-mode')).toBe('dark');
    const main = doc.querySelectorAll('#main');
    expect(main).toHaveLength(1);
    expect(main[0]?.tagName).toBe('MAIN');
    expect(doc.querySelectorAll('main')).toHaveLength(1);
    expect(doc.title.trim()).not.toBe('');
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim()).toBeTruthy();
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
    expect(canonical.startsWith(`${ORIGIN[host]}/`)).toBe(true);
  });

  it("gives its home page its own canonical URL, its host's origin and /, and a text-only share card", () => {
    const doc = parse(host, 'index.html');
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(`${ORIGIN[host]}/`);
    expect(doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim()).toBeTruthy();
    expect(doc.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim()).toBeTruthy();
    expect(doc.querySelector('meta[property="og:image"], meta[name="twitter:image"]')).toBeNull();
  });

  it("names its host's origin in robots.txt, allows indexing, and lists its pages in its sitemap", () => {
    const robots = read(host, 'robots.txt');
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).not.toMatch(/^Disallow: \/\s*$/m);
    expect(robots).toContain(`Sitemap: ${ORIGIN[host]}/sitemap.xml`);
    const listed = [...read(host, 'sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);
    if (host === 'www') for (const [, canonical] of WWW_PAGES) expect(listed).toContain(canonical);
    else expect(listed).toEqual([`${ORIGIN[host]}/`]);
    for (const loc of listed) expect(loc?.startsWith(`${ORIGIN[host]}/`)).toBe(true);
  });

  it('serves the security headers everywhere and noindex on the pages.dev addresses alone', () => {
    const blocks = new Map<string, Map<string, string>>();
    let current: Map<string, string> | undefined;
    for (const line of read(host, '_headers').split('\n')) {
      if (!line.trim() || line.trim().startsWith('#')) continue;
      if (!/^\s/.test(line)) {
        current = new Map();
        blocks.set(line.trim(), current);
        continue;
      }
      const at = line.indexOf(':');
      current?.set(line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim());
    }
    expect([...blocks.keys()]).toEqual(['/*', 'https://:project.pages.dev/*', 'https://:version.:project.pages.dev/*']);
    // noindex sits under the pages.dev hosts of every project, and under no spiceopenlab.com host
    for (const key of blocks.keys()) if (/spiceopenlab\.com/.test(key)) expect(blocks.get(key)?.has('x-robots-tag')).toBe(false);
    expect(Object.fromEntries(blocks.get('/*') ?? [])).toEqual({
      'strict-transport-security': 'max-age=31536000',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'x-frame-options': 'DENY',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      'content-security-policy':
        "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'",
    });
    for (const pagesDev of ['https://:project.pages.dev/*', 'https://:version.:project.pages.dev/*'])
      expect(Object.fromEntries(blocks.get(pagesDev) ?? [])).toEqual({ 'x-robots-tag': 'noindex' });
  });
});

describe('the static build of www', () => {
  it('holds the lab\'s four pages', () => {
    for (const [file] of WWW_PAGES) expect(existsSync(join(dir('www'), file)), `sites/www/${file}`).toBe(true);
  });

  it.each(WWW_PAGES)('%s: lang, theme, mode and one main region', (file) => {
    const doc = parse('www', file);
    expect(doc.documentElement.getAttribute('lang')).toBe('en');
    expect(doc.documentElement.getAttribute('data-sp-theme')).toBe(theme('www'));
    expect(doc.documentElement.getAttribute('data-sp-mode')).toBe(mode());
    expect(doc.querySelectorAll('main')).toHaveLength(1);
    expect(doc.title.trim()).not.toBe('');
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim()).toBeTruthy();
  });

  it.each(WWW_PAGES)('%s: its own canonical URL, %s, and a text-only share card', (file, canonical) => {
    const doc = parse('www', file);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(canonical);
    expect(doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim()).toBeTruthy();
    expect(doc.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim()).toBeTruthy();
    expect(doc.querySelector('meta[property="og:image"], meta[name="twitter:image"]')).toBeNull();
  });

  it('titles each project page with its display name', () => {
    expect(parse('www', 'pepper/index.html').title).toMatch(/^Pepper\b/);
    expect(parse('www', 'tabrika/index.html').title).toMatch(/^Tabrika\b/);
    expect(parse('www', 'thali/index.html').title).toMatch(/^Thali\b/);
  });

  it("sends the design system's old address to Thali's page, for good", () => {
    expect(existsSync(join(dir('www'), 'design-system'))).toBe(false);
    expect(read('www', '_redirects').split('\n')).toContain('/design-system/ /thali/ 301');
  });

  it("draws each project's card and page in its own theme", () => {
    expect(themes(parse('www', 'index.html'))).toEqual(['pepper', 'tabrika', 'thali']);
    for (const slug of TOOLS) {
      const doc = parse('www', `${slug}/index.html`);
      expect(themes(doc)).toEqual([slug]);
      expect(doc.querySelector(`main img[src="/projects/${slug}.svg"]`)).not.toBeNull();
    }
  });

  it("closes every page with the lab's name and its line", () => {
    for (const [file] of WWW_PAGES) {
      const footer = parse('www', file).querySelector('footer')?.textContent ?? '';
      expect(footer).toContain(LAB.name);
      expect(footer).toContain(LAB.footer.tagline);
    }
  });

  it("links the three projects' pages from its header", () => {
    expect(hrefs(parse('www', 'index.html').querySelector('header') ?? document)).toEqual(expect.arrayContaining(['/', '/pepper/', '/tabrika/', '/thali/']));
  });
});

describe.each(TOOLS)("the static build of %s's own host", (slug) => {
  const project = PROJECTS.find((entry) => entry.slug === slug);
  if (!project) throw new Error(`no project ${slug}`);
  const others = TOOLS.filter((tool) => tool !== slug);

  it("holds no lab project folder, and no other tool's media", () => {
    for (const tool of TOOLS) expect(existsSync(join(dir(slug), tool)), `sites/${slug}/${tool}/`).toBe(false);
    for (const other of others) expect(existsSync(join(dir(slug), 'media', other)), `sites/${slug}/media/${other}/`).toBe(false);
  });

  it('holds its name in its title, its header and its footer, its own mark, and its headline as the one h1', () => {
    const doc = parse(slug, 'index.html');
    expect(doc.title).toMatch(new RegExp(`^${project.name}\\b`));
    const titles = [...doc.querySelectorAll('h1')];
    expect(titles).toHaveLength(1);
    expect(titles[0]?.textContent?.trim()).toBe(project.headline);
    expect(titles[0]?.closest('main')).not.toBeNull();
    // its own theme from the header down: the page's root, and no other tool's scope but Thali's own examples
    expect(doc.documentElement.getAttribute('data-sp-theme')).toBe(slug);
    expect(doc.querySelector(`header img[src="/projects/${slug}.svg"]`)).not.toBeNull();
    expect(doc.querySelector('header')?.textContent).toContain(project.name);
    const scopes = themes(doc);
    if (slug === 'thali') expect(scopes).toEqual(expect.arrayContaining(['thali', 'salt', 'pepper', 'tabrika']));
    else for (const other of TOOLS.filter((tool) => tool !== slug)) expect(scopes).not.toContain(other);
    const footer = doc.querySelector('footer')?.textContent ?? '';
    expect(footer).toContain(project.name);
    expect(footer).toContain(project.oneLine);
  });

  it('holds its sections, and leads to them from its header', () => {
    const doc = parse(slug, 'index.html');
    for (const id of ['features', 'how', 'get']) expect(doc.querySelector(`main #${id}`), `#${id}`).not.toBeNull();
    expect(hrefs(doc.querySelector('header') ?? document)).toEqual(expect.arrayContaining(['#features', '#how', '#get']));
  });

  it('holds only its own media folder, and every file its clips and stills name', () => {
    const media = join(dir(slug), 'media');
    if (existsSync(media)) expect(readdirSync(media)).toEqual([slug]);
    const doc = parse(slug, 'index.html');
    for (const node of doc.querySelectorAll('main video[src], main video[poster], main img[src^="/media/"]'))
      for (const source of [node.getAttribute('src'), node.getAttribute('poster')]) {
        if (!source) continue;
        expect(source.startsWith(`/media/${slug}/`), source).toBe(true);
        expect(existsSync(join(dir(slug), source)), `sites/${slug}${source}`).toBe(true);
      }
    for (const entry of MEDIA.filter((item) => item.tool === slug))
      for (const file of [entry.src, ...(entry.poster ? [entry.poster] : [])]) expect(existsSync(join(dir(slug), file)), file).toBe(true);
  });

  it('gives every video a poster and none an autoplay, and a clip in its hero once its clip is recorded', () => {
    const doc = parse(slug, 'index.html');
    for (const clip of doc.querySelectorAll('video')) {
      expect(clip.getAttribute('poster'), 'a clip needs its poster').toMatch(/^\/media\//);
      expect(clip.hasAttribute('autoplay')).toBe(false);
    }
    if (MEDIA.some((entry) => entry.id === `${slug}-hero`)) expect(doc.querySelector('main video'), 'its hero clip').not.toBeNull();
  });

  it("loads its first screen in at most 500,000 bytes (index.html, its scripts and styles gzipped at level 9, and the hero poster), or the lab's own plus 100,000 when that is over 400,000", () => {
    const own = firstLoad(slug);
    const www = firstLoad('www');
    const lab = www.bytes - www.poster;
    const ceiling = lab > 400_000 ? lab + 100_000 : 500_000;
    expect(own.bytes, `sites/${slug}: ${own.assets.length + 1} files and ${own.poster} bytes of poster`).toBeLessThanOrEqual(ceiling);
  });

  it("links its own home and the lab's site from its header, and no other tool's site", () => {
    const header = parse(slug, 'index.html').querySelector('header');
    if (!header) throw new Error(`sites/${slug}/index.html has no header`);
    const links = hrefs(header);
    expect(links).toContain('/');
    expect(links).toContain(`${ORIGIN.www}/`);
    for (const other of others) {
      expect(links.filter((href) => href.includes(other)), `sites/${slug}/'s header links ${other}`).toEqual([]);
      expect(header.textContent).not.toContain(PROJECTS.find((entry) => entry.slug === other)?.name ?? other);
    }
  });

  it('gives its not-found page its own header and a way to the lab', () => {
    const doc = parse(slug, '404.html');
    expect(doc.querySelector('header')?.textContent).toContain(project.name);
    expect(hrefs(doc.querySelector('main') ?? document)).toContain(`${ORIGIN.www}/`);
  });
});
