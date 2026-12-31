import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { MEDIA } from '../content/media';
import {
  bentoHoles,
  checkProject,
  checkProjects,
  FEATURE_SIZES,
  FEATURE_SPAN,
  heroOf,
  LIMITS,
  LIVE_PARTS,
  REPOSITORY,
  SPDX_LICENCES,
  type FeatureSize,
  type Project,
  type ProjectFeature,
  type TerminalCapture,
} from '../content/project';
import { PROJECTS } from '../content/projects';
import { statusTag } from '../content/status';
import { EXAMPLE_MEDIA, FIXTURE_MEDIA, PEPPER_MEDIA, TABRIKA_MEDIA } from './fixtures/site/media';
import { pepperCaptured, tabrikaCaptured } from './fixtures/site/projects/captured';
import { openExample, soonExample } from './fixtures/site/projects/example';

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
  it('are one file each, Pepper, Tabrika and Thali, each slug its file name and used once', async () => {
    const entries = await load(CONTENT);
    expect(entries.map(({ file }) => file)).toEqual(['pepper.ts', 'tabrika.ts', 'thali.ts']);
    for (const { file, project } of entries) expect(`${String(project.slug)}.ts`).toBe(file);
    expect(new Set(entries.map(({ project }) => project.slug)).size).toBe(entries.length);
    expect(checkProjects(entries.filter(({ project }) => project.slug !== 'tabrika'))).toEqual([]);
  });

  it.each(['pepper', 'thali'])('%s passes the content check', async (slug) => {
    const entry = (await load(CONTENT)).find(({ project }) => project.slug === slug);
    expect(entry).toBeDefined();
    expect(checkProject(entry?.project, `${slug}.ts`)).toEqual([]);
  });

  it("fails Tabrika's check for its missing captures alone: its clips, its still and its two terminals, each named", async () => {
    const entry = (await load(CONTENT)).find(({ project }) => project.slug === 'tabrika');
    const tabrika = PROJECTS.find((project) => project.slug === 'tabrika');
    if (!entry || tabrika?.status !== 'open') throw new Error('Tabrika is expected open');
    const absent = (id: string) => !MEDIA.some((item) => item.id === id);
    const emptyCapture = (capture: TerminalCapture | undefined) => !capture || capture.capturedWith === '';
    const many = tabrika.spotlights.find((item) => item.media.kind === 'terminal');
    const manyCapture = many?.media.kind === 'terminal' ? many.media.terminal : undefined;
    // each piece still to come, and the problems the check must name for it; a piece that is in must name none
    const waiting: RegExp[] = [
      ...(absent('tabrika-hero') ? [/its hero needs the clip "tabrika-hero"/] : []),
      ...(absent('tabrika-tab') ? [/spotlight "own-tab" names media "tabrika-tab"/] : []),
      ...(absent('tabrika-group')
        ? [/feature "Your own sign-ins" names media "tabrika-group"/, /spotlight "out-of-your-way" names media "tabrika-group"/]
        : []),
      ...(emptyCapture(manyCapture)
        ? [/spotlight "many-agents"'s terminal has 0 lines/, /spotlight "many-agents"'s terminal's capturedWith/, /spotlight "many-agents"'s terminal's capturedOn/]
        : []),
      ...(emptyCapture(tabrika.terminal)
        ? [
            /: terminal has \d+ lines?, 2 to 12 expected/,
            /: terminal's capturedWith/,
            /: terminal's capturedOn/,
            /: terminal must open with its install command/,
          ]
        : []),
    ];
    const problems = checkProject(entry.project, 'tabrika.ts');
    // every missing piece is named, once; and nothing else is wrong: a file added wrong (a still for a clip, another tool's id)
    // leaves a problem no waiting piece accounts for, and this turns red
    for (const pattern of waiting) expect(problems.filter((problem) => pattern.test(problem)), String(pattern)).toHaveLength(1);
    expect(problems).toHaveLength(waiting.length);
  });

  // Tabrika's real captures come from a recording in the Demo profile (a clip, a still and two terminals); until they are in
  // content/media.ts and its content file, this is the pending case. The test above names what is missing and turns red on a
  // wrong file; once they are in, it expects no problem at all, and this one becomes a plain `it`.
  it.todo("Tabrika's own content passes the content check with its real captures: waits for the Demo-profile captures");

  it('passes with its captures in: Tabrika with its terminals and the stand-in media, and Pepper with its media recorded', () => {
    expect(checkProject(tabrikaCaptured, 'tabrika.ts', { media: FIXTURE_MEDIA })).toEqual([]);
    expect(checkProject(pepperCaptured, 'pepper.ts', { media: FIXTURE_MEDIA })).toEqual([]);
  });

  it('are listed once each, in the order Pepper, Tabrika, Thali, with one display name each', async () => {
    const slugs = (await load(CONTENT)).map(({ project }) => project.slug).sort();
    expect(PROJECTS.map((project) => project.slug).sort()).toEqual(slugs);
    expect(PROJECTS.map((project) => project.name)).toEqual(['Pepper', 'Tabrika', 'Thali']);
    expect(PROJECTS.find((project) => project.name === 'Thali')?.slug).toBe('thali');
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

  it('give every project a mark: an SVG the site serves, named for its slug', () => {
    for (const project of PROJECTS) {
      expect(project.mark?.src, project.slug).toBe(`/projects/${project.slug}.svg`);
      if (project.mark) {
        expect(existsSync(join(ROOT, 'public', project.mark.src))).toBe(true);
      }
    }
  });
});

const EXAMPLE = { media: EXAMPLE_MEDIA, today: '2026-12-17' } as const;
const problemsOf = (entry: unknown, context: Parameters<typeof checkProject>[2] = EXAMPLE, file = 'example.ts') =>
  checkProject(entry, file, context);
/** The first problem the check finds with the entry, and the only one: the entry's one defect, named. */
const onlyProblem = (entry: unknown, context: Parameters<typeof checkProject>[2] = EXAMPLE, file = 'example.ts') => {
  const problems = problemsOf(entry, context, file);
  expect(problems).toHaveLength(1);
  return problems[0] ?? '';
};
/** The text of a line, over and over, to a length. */
const chars = (length: number, text = 'x') => text.repeat(length).slice(0, length);

const withFeatures = (project: typeof openExample, sizes: FeatureSize[]) => ({
  ...project,
  features: sizes.map((size, index) => ({ title: `Tile ${index + 1}`, body: `What tile ${index + 1} does.`, size, icon: 'zap' as const })),
});
const withTerminal = (project: typeof openExample, lines: TerminalCapture['lines']) => ({
  ...project,
  terminal: { ...project.terminal, lines },
});
const withLines = (lines: TerminalCapture['lines']) => withTerminal(openExample, [{ kind: 'input', text: openExample.install }, ...lines]);

describe('the content check', () => {
  it('passes an open project with its repository under the lab, an SPDX licence and an install command', () => {
    expect(problemsOf(openExample)).toEqual([]);
    expect(problemsOf(soonExample)).toEqual([]);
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
    // a bento of two or of seven tiles cannot fill its rows at two and at three columns, which its own problem says
    const problems = checkProject(entry?.project, file, { media: [], today: '2026-12-17' }).filter(
      (found) => !/the bento leaves \d+ empty cells/.test(found),
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(new RegExp(`^${file.replace('.', '\\.')}: `));
    expect(problems[0]).toMatch(problem);
  });

  it('refuses every fixture of the invalid folder', async () => {
    for (const { file, project } of await load(INVALID)) expect(checkProject(project, file, { media: [] })).not.toEqual([]);
  });

  it('refuses an open project whose repository is outside the lab or whose licence is no SPDX id', () => {
    expect(onlyProblem({ ...openExample, repository: 'https://github.com/someone/example' })).toBe(
      'example.ts: an open project needs a repository under https://github.com/spiceopenlab/',
    );
    expect(onlyProblem({ ...openExample, licence: 'Apache 2' })).toBe(
      'example.ts: licence "Apache 2" is not an SPDX id of an open-source licence',
    );
    expect(problemsOf({ ...openExample, install: undefined })).toContain('example.ts: an open project needs an install command');
  });

  it('refuses a slug that is not its file name, and one used twice', () => {
    expect(problemsOf(openExample, EXAMPLE, 'other.ts')[0]).toBe('other.ts: slug "example" must equal the file\'s name, "other"');
    expect(
      checkProjects(
        [
          { file: 'example.ts', project: openExample },
          { file: 'example.ts', project: openExample },
        ],
        EXAMPLE,
      ),
    ).toContain('example.ts: slug "example" is already used by example.ts');
  });

  it('takes a PNG or an SVG mark under /projects/, and refuses any other', () => {
    for (const src of ['/projects/example.svg', '/projects/example.png'])
      expect(problemsOf({ ...openExample, mark: { src, alt: '', width: 32, height: 32 } })).toEqual([]);
    const mark = { src: '/projects/example.gif', alt: 'Example', width: 224, height: 224 };
    expect(problemsOf({ ...openExample, mark })).toEqual(['example.ts: mark must be a PNG or an SVG under /projects/, not "/projects/example.gif"']);
  });

  it("reads today's date and the media list from its context, the real ones when it is given none", () => {
    // no context: the real media list (Tabrika's hero is not in it yet) and the build's day
    expect(checkProject(openExample, 'example.ts')).toContain('example.ts: its hero needs the clip "example-hero" in content/media.ts');
    expect(problemsOf(openExample, { media: EXAMPLE_MEDIA })).toEqual([]);
    const lateDay = { ...openExample, terminal: { ...openExample.terminal, capturedOn: '2026-12-18' } };
    expect(onlyProblem(lateDay, { media: EXAMPLE_MEDIA, today: '2026-12-17' })).toMatch(/capturedOn "2026-12-18" must be a day/);
    expect(problemsOf(lateDay, { media: EXAMPLE_MEDIA, today: '2026-12-18' })).toEqual([]);
  });
});

describe('the headline', () => {
  it.each([
    ['too short', 'Short one', /headline is 9 characters, 12 to 32 expected/],
    ['too long', chars(33), /headline is 33 characters, 12 to 32 expected/],
    ['missing', undefined, /headline is 0 characters, 12 to 32 expected/],
  ])('refuses a headline that is %s', (_what, headline, problem) => {
    expect(onlyProblem({ ...openExample, headline })).toMatch(problem);
  });

  it('takes 12 and 32 characters', () => {
    expect(problemsOf({ ...openExample, headline: chars(12) })).toEqual([]);
    expect(problemsOf({ ...openExample, headline: chars(32) })).toEqual([]);
  });

  it.each(PROJECTS.map((project) => [project.name, project] as const))('%s: its headline is 12 to 32 characters', (_name, project) => {
    expect(project.headline.length).toBeGreaterThanOrEqual(LIMITS.headlineMin);
    expect(project.headline.length).toBeLessThanOrEqual(LIMITS.headlineMax);
  });
});

describe('the spotlights', () => {
  const first = openExample.spotlights[0];
  const rest = openExample.spotlights.slice(1);
  if (!first) throw new Error('the example holds spotlights');

  it('refuses a number other than three', () => {
    expect(problemsOf({ ...openExample, spotlights: openExample.spotlights.slice(0, 2) })).toContain('example.ts: has 2 spotlights, 3 expected');
    expect(problemsOf({ ...openExample, spotlights: [...openExample.spotlights, { ...first, id: 'fourth' }] })).toContain(
      'example.ts: has 4 spotlights, 3 expected',
    );
  });

  it('refuses an id used twice', () => {
    expect(onlyProblem({ ...openExample, spotlights: [first, { ...first }, ...rest.slice(1)] })).toMatch(/spotlight "first"'s id is used twice/);
  });

  it('refuses a title of more than 32 characters and a description of more than 160, and takes the limits', () => {
    const tweak = (change: Partial<typeof first>) => ({ ...openExample, spotlights: [{ ...first, ...change }, ...rest] });
    expect(onlyProblem(tweak({ title: chars(33) }))).toMatch(/title must be words of at most 32 characters/);
    expect(onlyProblem(tweak({ description: chars(161) }))).toMatch(/description must be words of at most 160 characters/);
    expect(problemsOf(tweak({ title: chars(32), description: chars(160) }))).toEqual([]);
  });

  it("refuses a file that is not the tool's own, or not in the media list", () => {
    const tweak = (id: string) => ({ ...openExample, spotlights: [{ ...first, media: { kind: 'file' as const, id } }, ...rest] });
    const withList = { media: [...EXAMPLE_MEDIA, ...TABRIKA_MEDIA], today: '2026-12-17' };
    expect(onlyProblem(tweak('tabrika-tab'), withList)).toMatch(/names media "tabrika-tab", which content\/media.ts does not hold for example/);
    expect(onlyProblem(tweak('example-nothing'), withList)).toMatch(/names media "example-nothing"/);
    expect(problemsOf(tweak('example-hero'), withList)).toEqual([]);
  });

  it('refuses live parts anywhere but on Thali, and parts that are none of the three', () => {
    const live = (id: string) => [{ ...first, media: { kind: 'live' as const, id } }, ...rest];
    expect(onlyProblem({ ...openExample, spotlights: live('thali-tokens') })).toMatch(/shows live parts, which thali alone shows/);
    const thali = PROJECTS.find((project) => project.slug === 'thali');
    if (!thali?.spotlights) throw new Error('Thali holds spotlights');
    const onThali = (id: string) => ({ ...thali, spotlights: [{ ...thali.spotlights[0], media: { kind: 'live', id } }, ...thali.spotlights.slice(1)] });
    expect(problemsOf(onThali('thali-tokens'), { media: [] }, 'thali.ts')).toEqual([]);
    expect(problemsOf(onThali('thali-nothing'), { media: [] }, 'thali.ts')).toEqual([
      expect.stringContaining('names live parts "thali-nothing", not one of thali-live, thali-tokens, thali-modes'),
    ]);
    expect([...LIVE_PARTS]).toEqual(['thali-live', 'thali-tokens', 'thali-modes']);
  });

  it('refuses a terminal capture whose id is not the tool\'s, and media of no kind', () => {
    const media = (value: unknown) => ({ ...openExample, spotlights: [{ ...first, media: value }, ...rest] });
    expect(onlyProblem(media({ ...first.media, id: 'other-first' }))).toMatch(/needs an id that starts "example-"/);
    expect(onlyProblem(media({ kind: 'gif', id: 'example-x' }))).toMatch(/media must be a file of content\/media.ts, a terminal capture or live parts/);
  });

  it.each(PROJECTS.map((project) => [project.name, project] as const))(
    '%s: three spotlights with unique ids, each title at most 32 characters and each description at most 160',
    (_name, project) => {
      if (project.mediaPending) {
        expect(project.spotlights).toBeUndefined();
        return;
      }
      expect(project.spotlights).toHaveLength(LIMITS.spotlights);
      expect(new Set(project.spotlights.map((item) => item.id)).size).toBe(LIMITS.spotlights);
      for (const item of project.spotlights) {
        expect(item.title.length, item.id).toBeLessThanOrEqual(LIMITS.spotlightTitle);
        expect(item.description.length, item.id).toBeLessThanOrEqual(LIMITS.spotlightDescription);
        // a file of the tool's own, a terminal capture, or (Thali alone) live parts
        if (item.media.kind === 'file') expect(item.media.id.startsWith(`${project.slug}-`)).toBe(true);
        if (item.media.kind === 'live') expect(project.slug).toBe('thali');
      }
    },
  );
});

describe('the bento', () => {
  it('places tiles in source order with no dense packing, a span clamped to the columns', () => {
    expect(bentoHoles(['wide', 'one'], 3)).toBe(0);
    expect(bentoHoles(['wide', 'one'], 2)).toBe(1);
    expect(bentoHoles(['one', 'wide'], 3)).toBe(0);
    // a wide tile that does not fit the row's end moves to the next row and leaves a hole behind it: no dense packing
    expect(bentoHoles(['one', 'one', 'wide'], 3)).toBe(2);
    expect(bentoHoles(['big', 'one', 'one'], 3)).toBe(0);
    expect(bentoHoles(['big', 'one', 'one'], 2)).toBe(0);
    expect(bentoHoles(['tall', 'one', 'one', 'wide'], 3)).toBe(0);
    expect(bentoHoles(['tall', 'one', 'one', 'wide'], 2)).toBe(0);
    // one column on a phone: every tile is a row of its own
    expect(bentoHoles(['big', 'tall', 'wide', 'one'], 1)).toBe(0);
  });

  it('knows each size by its columns and rows', () => {
    expect(FEATURE_SIZES).toEqual(['one', 'wide', 'tall', 'big']);
    expect(FEATURE_SPAN).toEqual({ one: { cols: 1, rows: 1 }, wide: { cols: 2, rows: 1 }, tall: { cols: 1, rows: 2 }, big: { cols: 2, rows: 2 } });
  });

  it.each(PROJECTS.map((project) => [project.name, project] as const))(
    '%s: every feature has a size and a kit icon, and the tiles leave no hole at two columns or at three',
    (_name, project) => {
      const sizes = project.features.map((feature) => feature.size);
      for (const feature of project.features) {
        expect(FEATURE_SIZES, feature.title).toContain(feature.size);
        expect(typeof feature.icon, feature.title).toBe('string');
      }
      expect(bentoHoles(sizes, 2), `${project.name} at two columns`).toBe(0);
      expect(bentoHoles(sizes, 3), `${project.name} at three columns`).toBe(0);
    },
  );

  it.each(PROJECTS.map((project) => [project.name, project] as const))(
    '%s: at most one tile is big or tall, and it comes first; only the first tile holds media',
    (_name, project) => {
      const large = project.features.filter((feature) => feature.size === 'big' || feature.size === 'tall');
      expect(large.length).toBeLessThanOrEqual(1);
      if (large[0]) expect(project.features[0]).toBe(large[0]);
      project.features.forEach((feature: ProjectFeature, index) => {
        if (index > 0) expect(feature.media, feature.title).toBeUndefined();
      });
    },
  );

  it('refuses a feature with no size or an unknown one, and one with no icon or an icon the kit lacks', () => {
    const feature = (change: Record<string, unknown>) => ({ ...openExample, features: [{ ...openExample.features[0], ...change }, ...openExample.features.slice(1)] });
    expect(onlyProblem(feature({ size: undefined }))).toMatch(/feature "One" needs a size: one, wide, tall, big/);
    expect(onlyProblem(feature({ size: 'huge' }))).toMatch(/needs a size/);
    expect(onlyProblem(feature({ icon: undefined }))).toMatch(/feature "One" needs a kit icon/);
    expect(onlyProblem(feature({ icon: 'not-an-icon' }))).toMatch(/icon "not-an-icon" is not a name of the kit's icons/);
  });

  it('refuses a bento that leaves a hole at two columns or at three, and names the count', () => {
    expect(problemsOf(withFeatures(openExample, ['wide', 'one', 'one']))).toEqual([
      'example.ts: the bento leaves 2 empty cells at 3 columns',
    ]);
    expect(problemsOf(withFeatures(openExample, ['one', 'one', 'one']))).toEqual(['example.ts: the bento leaves 1 empty cells at 2 columns']);
    expect(problemsOf(withFeatures(openExample, ['big', 'one', 'one']))).toEqual([]);
    expect(problemsOf(withFeatures(openExample, ['tall', 'one', 'one', 'wide']))).toEqual([]);
  });

  it('refuses two big or tall tiles, and one that is not first', () => {
    expect(problemsOf(withFeatures(openExample, ['tall', 'tall', 'one', 'one', 'one', 'one']))).toContain(
      'example.ts: at most one feature is big or tall, and it comes first',
    );
    expect(problemsOf(withFeatures(openExample, ['one', 'tall', 'wide', 'one', 'one']))).toContain('example.ts: at most one feature is big or tall, and it comes first');
  });

  it('lets the first wide, tall or big tile hold a still or live parts, and no other tile and no clip', () => {
    const still = { ...TABRIKA_MEDIA[2], id: 'example-still', tool: 'example' as never } as (typeof TABRIKA_MEDIA)[number];
    const media = { media: [...EXAMPLE_MEDIA, still], today: '2026-12-17' };
    const holding = (index: number, id: string, size: FeatureSize = 'one') => ({
      ...openExample,
      features: openExample.features.map((feature, at) => (at === index ? { ...feature, size: feature.size === 'big' ? 'big' : size, media: { kind: 'file', id } } : feature)),
    });
    expect(problemsOf(holding(0, 'example-still'), media)).toEqual([]);
    expect(problemsOf(holding(1, 'example-still'), media)).toEqual([
      'example.ts: feature "Two" holds media, which the first tile alone may (wide, tall or big)',
    ]);
    expect(problemsOf(holding(0, 'example-hero'), media)).toEqual(['example.ts: feature "One" names the clip "example-hero": a tile holds a still']);
    expect(problemsOf(holding(0, 'example-nothing'), media)).toEqual([expect.stringContaining('names media "example-nothing"')]);
  });
});

describe('the terminals', () => {
  const rules = (lines: TerminalCapture['lines']) => problemsOf(withLines(lines));

  it('takes 2 to 12 lines of at most 80 characters', () => {
    expect(problemsOf(withTerminal(openExample, [{ kind: 'input', text: openExample.install }]))).toEqual([
      'example.ts: terminal has 1 line, 2 to 12 expected',
    ]);
    const lines = (count: number) => [{ kind: 'input' as const, text: openExample.install }, ...Array.from({ length: count - 1 }, () => ({ kind: 'output' as const, text: 'ok' }))];
    expect(problemsOf(withTerminal(openExample, lines(2)))).toEqual([]);
    expect(problemsOf(withTerminal(openExample, lines(12)))).toEqual([]);
    expect(problemsOf(withTerminal(openExample, lines(13)))).toEqual(['example.ts: terminal has 13 lines, 2 to 12 expected']);
    expect(rules([{ kind: 'output', text: chars(80) }])).toEqual([]);
    expect(rules([{ kind: 'output', text: chars(81) }])).toEqual(['example.ts: terminal line 2 is 81 characters, at most 80']);
  });

  it('refuses a line that is not an input, an output or a comment, and an empty input', () => {
    expect(rules([{ kind: 'shout', text: 'x' } as never])).toEqual(['example.ts: terminal line 2 needs a kind (input, output or comment) and its text']);
    expect(rules([{ kind: 'input', text: '  ' }])).toEqual(['example.ts: terminal line 2 is empty']);
    expect(rules([{ kind: 'output', text: '' }])).toEqual([]);
  });

  it.each([
    ['capturedWith with no version', { capturedWith: 'example' }, /capturedWith "example" must be <name> <semver>/],
    ['capturedWith with a part of a version', { capturedWith: 'example 1.0' }, /capturedWith "example 1.0" must be <name> <semver>/],
    ['capturedOn that is no day', { capturedOn: '2026-02-30' }, /capturedOn "2026-02-30" must be a day/],
    ['capturedOn after the build', { capturedOn: '2026-12-18' }, /capturedOn "2026-12-18" must be a day \(YYYY-MM-DD\) no later than today/],
  ])('refuses a terminal with a %s', (_what, change, problem) => {
    expect(onlyProblem({ ...openExample, terminal: { ...openExample.terminal, ...change } })).toMatch(problem);
  });

  it('takes a scoped package as its name, and a pre-release version', () => {
    for (const capturedWith of ['@spiceopenlab/ui 0.91.4', 'tabrika 0.6.4-rc.1', 'example 10.20.30'])
      expect(problemsOf({ ...openExample, terminal: { ...openExample.terminal, capturedWith } })).toEqual([]);
  });

  it.each([
    ['a home folder', '/Users/ada/work', /holds a home folder's path/],
    ['a Linux home folder', 'cd /home/ada', /holds a home folder's path/],
    ['an email address that is not ada@example.com', 'mail bob@example.com', /holds an email address other than ada@example.com/],
    ['a host that is no public one', 'curl https://wiki.corp.io/x', /shows wiki\.corp\.io\/x, which no capture may show/],
    ['another host', 'curl https://example.org/x', /shows example\.org\/x/],
    ['another GitHub account', 'git remote add o https://github.com/someone/else', /shows github\.com\/someone\/else/],
    ['a GitHub name that only starts like the lab', 'open github.com/spiceopenlabs/x', /shows github\.com\/spiceopenlabs\/x/],
  ])('refuses a line with %s', (_what, text, problem) => {
    expect(onlyProblem(withLines([{ kind: 'output', text }]))).toMatch(problem);
  });

  it.each([
    'mail ada@example.com',
    'tabrika click @e1',
    'npx @spiceopenlab/ui check components/',
    'open http://localhost:8787/p/example',
    'open https://example.com/path and https://www.iana.org/domains',
    'open https://github.com/spiceopenlab/tabrika/releases',
    'open https://tabrika.spiceopenlab.com/ then https://www.spiceopenlab.com',
    'cd ~/work && ls',
  ])('takes a line with %s', (text) => {
    expect(rules([{ kind: 'output', text }])).toEqual([]);
  });

  it("opens an open tool's terminal with its install command as its first input", () => {
    const first = (text: string) => ({ ...openExample, terminal: { ...openExample.terminal, lines: [{ kind: 'input' as const, text }, { kind: 'output' as const, text: 'ok' }] } });
    expect(problemsOf(first(openExample.install))).toEqual([]);
    expect(onlyProblem(first('npm i other'))).toBe('example.ts: terminal must open with its install command as its first input line');
    // a comment or an output line before it does not move the first input
    const noted = { ...openExample, terminal: { ...openExample.terminal, lines: [{ kind: 'comment' as const, text: 'first' }, { kind: 'input' as const, text: openExample.install }] } };
    expect(problemsOf(noted)).toEqual([]);
  });

  describe("on a coming-soon tool", () => {
    const soon = (lines: TerminalCapture['lines']) => problemsOf({ ...soonExample, terminal: { ...soonExample.terminal, lines } });

    it.each(['brew install example', 'npm install example', 'pnpm add example', 'git clone https://example.com/example', 'Brew Install thing'])(
      'refuses the input "%s": it gets the tool before it is open',
      (text) => {
        expect(soon([{ kind: 'input', text }, { kind: 'output', text: 'ok' }])).toEqual([
          'example.ts: terminal line 1 gets the tool (install, add, clone or brew) before it is open',
        ]);
      },
    );

    it('takes the words in an output line, and a command that gets nothing', () => {
      expect(soon([{ kind: 'input', text: 'example open https://example.com' }, { kind: 'output', text: 'installed 1 extension, added a tab' }])).toEqual([]);
    });

    it("refuses a line that names the tool's own repository, and takes another repository of the lab", () => {
      expect(soon([{ kind: 'input', text: 'example open https://github.com/spiceopenlab/example' }, { kind: 'output', text: 'ok' }])).toEqual([
        'example.ts: terminal line 1 names its repository before it is open',
      ]);
      expect(soon([{ kind: 'input', text: 'example open https://github.com/spiceopenlab/example-two' }, { kind: 'output', text: 'ok' }])).toEqual([]);
      expect(soon([{ kind: 'input', text: 'example open https://github.com/spiceopenlab/tabrika' }, { kind: 'output', text: 'ok' }])).toEqual([]);
    });
  });
});

describe('works with', () => {
  it('takes 4 to 8 names of at most 24 characters, or none', () => {
    const names = (count: number) => Array.from({ length: count }, (_, index) => `Name ${index + 1}`);
    expect(problemsOf({ ...openExample, worksWith: names(4) })).toEqual([]);
    expect(problemsOf({ ...openExample, worksWith: names(8) })).toEqual([]);
    expect(problemsOf({ ...openExample, worksWith: undefined })).toEqual([]);
    expect(problemsOf({ ...openExample, worksWith: names(3) })).toEqual(['example.ts: works with 3 names, 4 to 8 expected (under 4, none)']);
    expect(problemsOf({ ...openExample, worksWith: names(9) })).toEqual(['example.ts: works with 9 names, 4 to 8 expected (under 4, none)']);
    expect(problemsOf({ ...openExample, worksWith: [...names(3), chars(25)] })).toEqual([
      'example.ts: each works-with name must be words of at most 24 characters',
    ]);
    expect(problemsOf({ ...openExample, worksWith: [...names(3), chars(24)] })).toEqual([]);
  });

  it.each(PROJECTS.map((project) => [project.name, project] as const))('%s: names 4 to 8 tools, or none', (_name, project) => {
    if (project.worksWith === undefined) return;
    expect(project.worksWith.length).toBeGreaterThanOrEqual(LIMITS.worksWithMin);
    expect(project.worksWith.length).toBeLessThanOrEqual(LIMITS.worksWithMax);
    for (const name of project.worksWith) expect(name.length).toBeLessThanOrEqual(LIMITS.worksWithName);
  });
});

describe('the hero and the media a tool shows', () => {
  it("is the clip <slug>-hero for a tool whose parts are recorded, Thali's live parts, and nothing while its media are pending", () => {
    expect(heroOf({ slug: 'tabrika' })).toEqual({ kind: 'file', id: 'tabrika-hero' });
    expect(heroOf({ slug: 'pepper' })).toEqual({ kind: 'file', id: 'pepper-hero' });
    expect(heroOf({ slug: 'thali' })).toEqual({ kind: 'live', id: 'thali-live' });
    expect(heroOf({ slug: 'pepper', mediaPending: true })).toBeUndefined();
  });

  it("refuses a tool whose hero clip is not in the media list, or is a still, or is another tool's", () => {
    const hero = EXAMPLE_MEDIA[0];
    if (!hero) throw new Error('the example holds its hero');
    const check = (media: typeof EXAMPLE_MEDIA) => problemsOf(openExample, { media, today: '2026-12-17' });
    expect(check([])).toEqual(['example.ts: its hero needs the clip "example-hero" in content/media.ts']);
    expect(check([{ ...hero, kind: 'still' }])).toEqual(['example.ts: its hero needs the clip "example-hero" in content/media.ts']);
    expect(check([{ ...hero, tool: 'tabrika' }])).toEqual(['example.ts: its hero needs the clip "example-hero" in content/media.ts']);
    expect(check([hero])).toEqual([]);
  });
});

describe('mediaPending', () => {
  const pending = { ...soonExample, mediaPending: true, spotlights: undefined, terminal: undefined };
  const noMedia = { media: [], today: '2026-12-17' };

  it('is allowed on a coming-soon tool with no hero media, no spotlights, no terminal and no media on its tiles', () => {
    expect(problemsOf(pending, noMedia)).toEqual([]);
  });

  it('is refused on an open tool', () => {
    expect(problemsOf({ ...openExample, mediaPending: true, spotlights: undefined, terminal: undefined }, noMedia)).toEqual([
      'example.ts: mediaPending is for a coming-soon tool alone: an open tool shows its media',
    ]);
  });

  it('is refused with spotlights, with a terminal, with media on a tile, or while the media list holds the tool\'s files', () => {
    expect(problemsOf({ ...pending, spotlights: soonExample.spotlights }, noMedia)).toEqual(['example.ts: a tool with its media pending has no spotlights']);
    expect(problemsOf({ ...pending, terminal: soonExample.terminal }, noMedia)).toEqual(['example.ts: a tool with its media pending has no terminal']);
    const tiled = { ...pending, features: [{ ...pending.features[0], media: { kind: 'file', id: 'example-hero' } }, ...pending.features.slice(1)] };
    expect(problemsOf(tiled, noMedia)).toEqual(expect.arrayContaining(['example.ts: a tool with its media pending has no media on its tiles']));
    expect(problemsOf(pending, { media: EXAMPLE_MEDIA, today: '2026-12-17' })).toEqual([
      'example.ts: a tool with its media pending has no hero media, yet content/media.ts holds example-hero',
    ]);
  });

  it('is true or absent', () => {
    expect(problemsOf({ ...soonExample, mediaPending: 'yes' }, EXAMPLE)).toContain('example.ts: mediaPending must be true or absent');
  });

  it('holds on Pepper only while the media list holds none of its files', () => {
    const pepper = PROJECTS.find((project) => project.slug === 'pepper') as Project;
    if (pepper.mediaPending) expect(MEDIA.filter((item) => item.tool === 'pepper')).toEqual([]);
    else expect(pepper.spotlights).toHaveLength(LIMITS.spotlights);
  });
});

describe('the stand-in media of the tests', () => {
  it('are sound entries of their own: the tools\' lists pass the media check', async () => {
    const { checkMedia } = await import('../content/media');
    expect(checkMedia([...TABRIKA_MEDIA, ...PEPPER_MEDIA], '2026-12-17')).toEqual([]);
  });
});
