import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { checkProject, checkProjects, LIMITS, REPOSITORY, SPDX_LICENCES } from '../content/project';
import { PROJECTS } from '../content/projects';
import { statusTag } from '../content/status';
import { example } from './fixtures/site/projects/example';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = join(ROOT, 'content/projects');
const INVALID = join(ROOT, 'test/fixtures/site/invalid');

type Entry = { file: string; project: Record<string, unknown> };

/** Every content file of a folder, as the content check loads it: its one exported project, by its file name. */
async function load(dir: string): Promise<Entry[]> {
  const files = readdirSync(dir)
    .filter((file) => file.endsWith('.ts') && file !== 'index.ts')
    .sort();
  return Promise.all(
    files.map(async (file) => {
      const module: Record<string, unknown> = await import(/* @vite-ignore */ pathToFileURL(join(dir, file)).href);
      const exported = Object.values(module);
      if (exported.length !== 1) throw new Error(`${file} must export one project, not ${exported.length} values`);
      return { file, project: exported[0] as Record<string, unknown> };
    }),
  );
}

describe('statusTag', () => {
  it('draws a coming-soon project neutral with the clock, never in the brand or danger tone', () => {
    const tag = statusTag('coming-soon');
    expect(tag).toEqual({ label: 'Coming soon', tone: 'neutral', icon: 'clock' });
    expect(['brand', 'danger']).not.toContain(tag.tone);
  });

  it('draws an open project in the success tone with the check', () => {
    expect(statusTag('open')).toEqual({ label: 'Open source', tone: 'success', icon: 'check' });
  });
});

describe('the content files', () => {
  it('pass the content check, each slug its file name and used once', async () => {
    const entries = await load(CONTENT);
    expect(entries.map(({ file }) => file)).toEqual(['design-system.ts', 'pepper.ts', 'tabrika.ts']);
    expect(checkProjects(entries)).toEqual([]);
    for (const { file, project } of entries) expect(`${String(project.slug)}.ts`).toBe(file);
    expect(new Set(entries.map(({ project }) => project.slug)).size).toBe(entries.length);
  });

  it('are listed once each, in the order Pepper, Tabrika, Design system, with one display name each', async () => {
    const slugs = (await load(CONTENT)).map(({ project }) => project.slug).sort();
    expect(PROJECTS.map((project) => project.slug).sort()).toEqual(slugs);
    expect(PROJECTS.map((project) => project.name)).toEqual(['Pepper', 'Tabrika', 'Design system']);
    expect(PROJECTS.find((project) => project.name === 'Design system')?.slug).toBe('design-system');
  });

  it('keep each name, one line, summary and list of features within its limits', () => {
    for (const project of PROJECTS) {
      expect(project.name.length).toBeLessThanOrEqual(LIMITS.name);
      expect(project.oneLine.length).toBeLessThanOrEqual(LIMITS.oneLine);
      expect(project.summary.length).toBeLessThanOrEqual(LIMITS.summary);
      expect(project.features.length).toBeGreaterThanOrEqual(LIMITS.featuresMin);
      expect(project.features.length).toBeLessThanOrEqual(LIMITS.featuresMax);
    }
  });

  it('give each project an agent call named for its own tool, its output within its limit', () => {
    const tool: Record<string, string> = { pepper: 'Pepper', tabrika: 'Tabrika', 'design-system': 'Design kit' };
    for (const project of PROJECTS) {
      expect(project.agentCall.name.startsWith(`${tool[project.slug]}: `), project.slug).toBe(true);
      expect(project.agentCall.output.length).toBeLessThanOrEqual(LIMITS.callOutput);
    }
  });

  it('name a repository, a licence and an install command only on an open project', () => {
    for (const project of PROJECTS) {
      if (project.status === 'open') {
        expect(project.repository).toMatch(REPOSITORY);
        expect(SPDX_LICENCES.has(project.licence)).toBe(true);
      } else {
        expect(project.repository).toBeUndefined();
        expect(project.licence).toBeUndefined();
        expect(project.install).toBeUndefined();
      }
    }
  });

  it('draw each mark from a PNG the site serves', () => {
    for (const project of PROJECTS)
      if (project.mark) {
        expect(project.mark.src).toMatch(/^\/projects\/[a-z0-9-]+\.png$/);
        expect(existsSync(join(ROOT, 'public', project.mark.src))).toBe(true);
      }
  });
});

describe('the content check', () => {
  it('passes an open project with its repository under the lab, an SPDX licence and an install command', () => {
    expect(checkProject(example, 'example.ts')).toEqual([]);
  });

  it.each([
    ['long-name.ts', /name is 25 characters, at most 24/],
    ['two-features.ts', /has 2 features, 3 to 6 expected/],
    ['seven-features.ts', /has 7 features, 3 to 6 expected/],
    ['soon-repository.ts', /coming-soon project must not set repository/],
    ['soon-licence.ts', /coming-soon project must not set licence/],
    ['soon-install.ts', /coming-soon project must not set install/],
  ])('refuses %s, naming its file', async (file, problem) => {
    const entry = (await load(INVALID)).find((loaded) => loaded.file === file);
    expect(entry).toBeDefined();
    const problems = checkProject(entry?.project, file);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(new RegExp(`^${file.replace('.', '\\.')}: `));
    expect(problems[0]).toMatch(problem);
  });

  it('refuses every fixture of the invalid folder', async () => {
    for (const { file, project } of await load(INVALID)) expect(checkProject(project, file)).not.toEqual([]);
  });

  it('refuses an open project whose repository is outside the lab or whose licence is no SPDX id', () => {
    expect(checkProject({ ...example, repository: 'https://github.com/someone/example' }, 'example.ts')).toEqual([
      'example.ts: an open project needs a repository under https://github.com/spiceopenlab/',
    ]);
    expect(checkProject({ ...example, licence: 'Apache 2' }, 'example.ts')).toEqual([
      'example.ts: licence "Apache 2" is not an SPDX id of an open-source licence',
    ]);
    expect(checkProject({ ...example, install: undefined }, 'example.ts')).toEqual([
      'example.ts: an open project needs an install command',
    ]);
  });

  it('refuses a slug that is not its file name, and one used twice', () => {
    expect(checkProject(example, 'other.ts')).toEqual(['other.ts: slug "example" must equal the file\'s name, "other"']);
    expect(
      checkProjects([
        { file: 'example.ts', project: example },
        { file: 'example.ts', project: example },
      ]),
    ).toContain('example.ts: slug "example" is already used by example.ts');
  });

  it('refuses a mark that is not a PNG under /projects/', () => {
    const mark = { src: '/projects/example.svg', alt: 'Example', width: 224, height: 224 };
    expect(checkProject({ ...example, mark }, 'example.ts')).toEqual([
      'example.ts: mark must be a PNG under /projects/, not "/projects/example.svg"',
    ]);
  });
});
