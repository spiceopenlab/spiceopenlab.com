// @vitest-environment node
// content/sites.ts: the host a build is for (`siteOf` reads `SITE`), the four hosts' addresses and themes, and the guard that no
// client module reads the host itself; then scripts/build-sites.mjs's pure exports (which hosts a run builds, what a tool's host
// does not serve). Neither runs `next build`: `test/build.test.ts` reads the real builds.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { THEME } from '../app/theme';
import { SITE_KEYS, SITES, siteOf, type SiteKey } from '../content/sites';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TOOLS = ['pepper', 'tabrika', 'thali'] as const;

describe('siteOf', () => {
  it('lists the four hosts, www first, in build order', () => {
    expect([...SITE_KEYS]).toEqual(['www', 'pepper', 'tabrika', 'thali']);
    expect(Object.keys(SITES)).toEqual([...SITE_KEYS]);
  });

  it('gives www when the value is unset', () => {
    expect(siteOf(undefined)).toBe(SITES.www);
  });

  it.each(SITE_KEYS)('gives the host %s for that value', (key) => {
    expect(siteOf(key)).toBe(SITES[key]);
    expect(siteOf(key).key).toBe(key);
  });

  it.each([['the empty string', ''], ['x', 'x'], ['a key in capitals', 'WWW'], ['a key with a space', 'www ']])(
    'throws for %s, naming the four keys',
    (_name, value) => {
      let message = '';
      try {
        siteOf(value);
      } catch (error) {
        message = error instanceof Error ? error.message : String(error);
      }
      expect(message, `siteOf(${JSON.stringify(value)}) must throw`).not.toBe('');
      for (const key of SITE_KEYS) expect(message).toContain(key);
    },
  );

  describe('with no value given', () => {
    const before = process.env.SITE;
    afterEach(() => {
      if (before === undefined) delete process.env.SITE;
      else process.env.SITE = before;
    });

    it('reads SITE: unset is www, a key is that host, anything else throws', () => {
      delete process.env.SITE;
      expect(siteOf().key).toBe('www');
      process.env.SITE = 'tabrika';
      expect(siteOf().key).toBe('tabrika');
      process.env.SITE = '';
      expect(() => siteOf()).toThrow(/www.*pepper.*tabrika.*thali/);
      process.env.SITE = 'x';
      expect(() => siteOf()).toThrow(/www.*pepper.*tabrika.*thali/);
    });
  });
});

describe('the hosts', () => {
  it("gives www's origin as https://www.spiceopenlab.com", () => {
    expect(SITES.www.origin).toBe('https://www.spiceopenlab.com');
  });

  it.each(TOOLS)("gives %s the origin https://<slug>.spiceopenlab.com", (slug) => {
    expect(SITES[slug].origin).toBe(`https://${slug}.spiceopenlab.com`);
  });

  it("gives www the theme module's THEME", () => {
    expect(SITES.www.theme).toBe(THEME);
  });

  it.each(TOOLS)("gives %s its own slug as its theme", (slug) => {
    expect(SITES[slug].theme).toBe(slug);
  });

  it.each(TOOLS)('gives %s its project, named for the host', (slug) => {
    const site = SITES[slug];
    expect(site.project.slug).toBe(slug);
    expect(site.name).toBe(site.project.name);
    expect(site.title).toContain(site.project.name);
    expect(site.description).toBe(site.project.summary);
  });

  it('gives www no project, and the lab its name', () => {
    expect(SITES.www.project).toBeUndefined();
    expect(SITES.www.name).toBe('SPICE Open Lab');
  });

  it('keeps every origin distinct, with no trailing slash', () => {
    const origins = SITE_KEYS.map((key) => SITES[key].origin);
    expect(new Set(origins).size).toBe(SITE_KEYS.length);
    for (const origin of origins) expect(origin).not.toMatch(/\/$/);
  });
});

/** Every `.ts` and `.tsx` file under a folder of the repository, as paths from its root. */
function sources(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/**
 * What a module reads of the host, if it is a client module (its first statement is the 'use client' directive): a value import of
 * `SITE` or `siteOf`, a namespace import of content/sites, or a read of `process.env.SITE`. A type-only import (`import type`, or
 * `import { type Site }`) reads nothing at run time and is not counted. A server module gives `[]`.
 */
function clientHostReads(path: string, source: string): string[] {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.ES2022, true, path.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const first = file.statements[0];
  const isClient = first !== undefined && ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === 'use client';
  if (!isClient) return [];
  const reads: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node) && node.importClause && !node.importClause.isTypeOnly) {
      const from = ts.isStringLiteral(node.moduleSpecifier) ? node.moduleSpecifier.text : '';
      const bindings = node.importClause.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings) && /(^|\/)sites$/.test(from)) reads.push(`import * as ${bindings.name.text} from '${from}'`);
      if (bindings && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) {
          const name = (element.propertyName ?? element.name).text;
          if (!element.isTypeOnly && (name === 'SITE' || name === 'siteOf')) reads.push(`import { ${name} } from '${from}'`);
        }
      }
    }
    if (ts.isPropertyAccessExpression(node) && node.name.text === 'SITE' && node.expression.getText(file).endsWith('process.env'))
      reads.push('process.env.SITE');
    ts.forEachChild(node, visit);
  };
  visit(file);
  return reads;
}

describe('the client modules', () => {
  it('finds a value import of siteOf or SITE, a namespace import and a read of process.env.SITE in a client module', () => {
    const directive = "'use client';\n";
    expect(clientHostReads('a.tsx', `${directive}import { siteOf } from '../content/sites';`)).toEqual(["import { siteOf } from '../content/sites'"]);
    expect(clientHostReads('a.tsx', `${directive}import { SITE as host } from '../env';`)).toEqual(["import { SITE } from '../env'"]);
    expect(clientHostReads('a.tsx', `${directive}import * as sites from '../content/sites';`)).toHaveLength(1);
    expect(clientHostReads('a.tsx', `${directive}export const host = process.env.SITE;`)).toEqual(['process.env.SITE']);
  });

  it('ignores a type-only import, another import from content/sites, and a server module', () => {
    const directive = "'use client';\n";
    expect(clientHostReads('a.tsx', `${directive}import type { Site, siteOf } from '../content/sites';`)).toEqual([]);
    expect(clientHostReads('a.tsx', `${directive}import { type siteOf } from '../content/sites';`)).toEqual([]);
    expect(clientHostReads('a.tsx', `${directive}import { SITES } from '../content/sites';`)).toEqual([]);
    expect(clientHostReads('a.tsx', "import { siteOf } from '../content/sites';\nexport const site = siteOf();")).toEqual([]);
    expect(clientHostReads('a.tsx', "// 'use client'\nimport { siteOf } from '../content/sites';")).toEqual([]);
  });

  it('has none under app/ or components/ that imports SITE or siteOf: each takes the host as a prop', () => {
    const files = [...sources('app'), ...sources('components')];
    const client = files.filter((path) => /^\s*(['"])use client\1/.test(readFileSync(join(ROOT, path), 'utf8')));
    // the guard must look at something: the header and the footer are client modules
    expect(client).toEqual(expect.arrayContaining(['components/header-nav.tsx', 'components/site-footer.tsx']));
    const offenders = files.flatMap((path) => clientHostReads(path, readFileSync(join(ROOT, path), 'utf8')).map((read) => `${path}: ${read}`));
    expect(offenders).toEqual([]);
  });
});

type BuildSites = {
  KEYS: string[];
  TOOLS: string[];
  keysOf(args: string[]): string[];
  dropped(key: string): string[];
};
let build: BuildSites;
beforeAll(async () => {
  build = (await import(pathToFileURL(join(ROOT, 'scripts/build-sites.mjs')).href)) as BuildSites;
});

describe('scripts/build-sites.mjs', () => {
  it("builds the keys of content/sites.ts, in its order, and treats every host but www as a tool", () => {
    expect(build.KEYS).toEqual([...SITE_KEYS]);
    expect(build.TOOLS).toEqual(SITE_KEYS.filter((key): key is Exclude<SiteKey, 'www'> => key !== 'www'));
  });

  it('builds all four hosts when it is given none', () => {
    expect(build.keysOf([])).toEqual(['www', 'pepper', 'tabrika', 'thali']);
  });

  it('builds the hosts it is given, once each, in build order', () => {
    expect(build.keysOf(['thali'])).toEqual(['thali']);
    expect(build.keysOf(['thali', 'www', 'thali'])).toEqual(['www', 'thali']);
  });

  it('refuses a host that is not one of the four, naming them', () => {
    expect(() => build.keysOf(['www', 'x'])).toThrow(/"x".*www, pepper, tabrika, thali/);
    expect(() => build.keysOf([''])).toThrow(/www, pepper, tabrika, thali/);
  });

  it('drops nothing from www', () => {
    expect(build.dropped('www')).toEqual([]);
  });

  it.each(TOOLS)("drops the lab's three project folders and the other tools' media from %s", (slug) => {
    const others = TOOLS.filter((tool) => tool !== slug);
    expect(build.dropped(slug)).toEqual(['pepper', 'tabrika', 'thali', ...others.map((tool) => `media/${tool}`)]);
    expect(build.dropped(slug)).not.toContain(`media/${slug}`);
  });

  it('refuses to drop for a host that is not one of the four', () => {
    expect(() => build.dropped('x')).toThrow(/no host "x"/);
  });
});
