// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LAB } from '../content/lab';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'out');
const ORIGIN = 'https://www.spiceopenlab.com';

/**
 * The theme `<html>` must carry: the THEME the theme module exports, read from its source, as this suite runs with no JSX
 * transform (Piment here, Salt in the public copy's overlay).
 */
function theme(): string {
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

const read = (file: string) => readFileSync(join(OUT, file), 'utf8');
const parse = (file: string) => new DOMParser().parseFromString(read(file), 'text/html');

const FILES = [
  'index.html',
  'pepper/index.html',
  'tabrika/index.html',
  'thali/index.html',
  '404.html',
  'sitemap.xml',
  'robots.txt',
  '_headers',
  '_redirects',
];

const PAGES: [file: string, canonical: string][] = [
  ['index.html', `${ORIGIN}/`],
  ['pepper/index.html', `${ORIGIN}/pepper/`],
  ['tabrika/index.html', `${ORIGIN}/tabrika/`],
  ['thali/index.html', `${ORIGIN}/thali/`],
];

describe('the static build', () => {
  it('holds the four pages, the not-found page, the sitemap, robots.txt and the headers', () => {
    for (const file of FILES) expect(existsSync(join(OUT, file)), `out/${file}`).toBe(true);
  });

  it.each([...PAGES.map(([file]) => file), '404.html'])('%s: lang, theme, mode, one main region, a title and a description', (file) => {
    const doc = parse(file);
    const html = doc.documentElement;
    expect(html.getAttribute('lang')).toBe('en');
    expect(html.getAttribute('data-sp-theme')).toBe(theme());
    expect(html.getAttribute('data-sp-mode')).toBe(mode());
    const main = doc.querySelectorAll('#main');
    expect(main).toHaveLength(1);
    expect(main[0]?.tagName).toBe('MAIN');
    expect(doc.querySelectorAll('main')).toHaveLength(1);
    expect(doc.title.trim()).not.toBe('');
    expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')?.trim()).toBeTruthy();
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
    expect(canonical.startsWith(`${ORIGIN}/`)).toBe(true);
  });

  it.each(PAGES)('%s: its own canonical URL, %s, and a text-only share card', (file, canonical) => {
    const doc = parse(file);
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(canonical);
    expect(doc.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim()).toBeTruthy();
    expect(doc.querySelector('meta[property="og:description"]')?.getAttribute('content')?.trim()).toBeTruthy();
    expect(doc.querySelector('meta[property="og:image"], meta[name="twitter:image"]')).toBeNull();
  });

  it('titles each project page with its display name', () => {
    expect(parse('pepper/index.html').title).toMatch(/^Pepper\b/);
    expect(parse('tabrika/index.html').title).toMatch(/^Tabrika\b/);
    expect(parse('thali/index.html').title).toMatch(/^Thali\b/);
  });

  it('sends the design system\'s old address to Thali\'s page, for good', () => {
    expect(existsSync(join(OUT, 'design-system'))).toBe(false);
    expect(read('_redirects').split('\n')).toContain('/design-system/ /thali/ 301');
  });

  it('draws each project\'s card and page in its own theme', () => {
    // a theme scope, not the portal its provider keeps beside it for overlays
    const themes = (doc: Document) => [...doc.querySelectorAll('main [data-sp-theme]:not([data-sp-portal])')].map((node) => node.getAttribute('data-sp-theme'));
    expect(themes(parse('index.html'))).toEqual(['pepper', 'tabrika', 'thali']);
    for (const slug of ['pepper', 'tabrika', 'thali']) {
      const doc = parse(`${slug}/index.html`);
      expect(themes(doc)).toEqual([slug]);
      expect(doc.querySelector(`main img[src="/projects/${slug}.svg"]`)).not.toBeNull();
    }
  });

  it('closes every page with the lab\'s name and its line', () => {
    for (const [file] of PAGES) {
      const footer = parse(file).querySelector('footer')?.textContent ?? '';
      expect(footer).toContain(LAB.name);
      expect(footer).toContain(LAB.footer.tagline);
    }
  });

  it('lists the four pages in the sitemap and allows indexing', () => {
    const sitemap = read('sitemap.xml');
    for (const [, canonical] of PAGES) expect(sitemap).toContain(`<loc>${canonical}</loc>`);
    const robots = read('robots.txt');
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).not.toMatch(/^Disallow: \/\s*$/m);
    expect(robots).toContain(`Sitemap: ${ORIGIN}/sitemap.xml`);
  });

  it('serves the security headers everywhere and noindex on the pages.dev addresses alone', () => {
    const blocks = new Map<string, Map<string, string>>();
    let current: Map<string, string> | undefined;
    for (const line of read('_headers').split('\n')) {
      if (!line.trim() || line.trim().startsWith('#')) continue;
      if (!/^\s/.test(line)) {
        current = new Map();
        blocks.set(line.trim(), current);
        continue;
      }
      const at = line.indexOf(':');
      current?.set(line.slice(0, at).trim().toLowerCase(), line.slice(at + 1).trim());
    }
    expect([...blocks.keys()]).toEqual([
      '/*',
      'https://spiceopenlab-web.pages.dev/*',
      'https://:version.spiceopenlab-web.pages.dev/*',
    ]);
    expect(Object.fromEntries(blocks.get('/*') ?? [])).toEqual({
      'strict-transport-security': 'max-age=31536000',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
      'x-frame-options': 'DENY',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
      'content-security-policy':
        "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'none'",
    });
    for (const host of ['https://spiceopenlab-web.pages.dev/*', 'https://:version.spiceopenlab-web.pages.dev/*'])
      expect(Object.fromEntries(blocks.get(host) ?? [])).toEqual({ 'x-robots-tag': 'noindex' });
  });
});
