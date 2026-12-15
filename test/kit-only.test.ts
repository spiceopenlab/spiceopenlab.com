import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FIXTURES = 'test/fixtures/site/kit';

/** Run the kit check as `pnpm lint` does, on the given paths (none: the site's source). */
function kitCheck(...paths: string[]) {
  const result = spawnSync(process.execPath, [join(ROOT, 'scripts/kit-check.mjs'), ...paths], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  return { status: result.status, out: `${result.stdout}${result.stderr}` };
}

describe('the kit check', () => {
  it.each([
    ['class-name.tsx', 'a class string', /class-name\.tsx:\d+:\d+ class-string/],
    ['style.tsx', 'an inline style', /style\.tsx:\d+:\d+ class-string/],
    ['own-css.tsx', 'a stylesheet of its own', /own-css\.tsx:1:\d+ site\/stylesheet-import/],
    ['components/kit-sheet.tsx', "the kit's stylesheet outside the theme module", /kit-sheet\.tsx:1:\d+ site\/stylesheet-import/],
    ['scope-design.tsx', "a scope's design package", /scope-design\.tsx:1:\d+ site\/design-package-import/],
  ])('refuses %s (%s), naming its file', (file, _what, finding) => {
    const { status, out } = kitCheck(`${FIXTURES}/${file}`);
    expect(status).not.toBe(0);
    expect(out).toContain(`${FIXTURES}/${file}`);
    expect(out).toMatch(finding);
  });

  it('passes a component drawn with the kit alone', () => {
    const { status, out } = kitCheck(`${FIXTURES}/clean.tsx`);
    expect(out).not.toMatch(/✗/);
    expect(status).toBe(0);
  });

  it('lets the theme module import the stylesheets and the themes package', () => {
    expect(kitCheck('app/theme.tsx').status).toBe(0);
  });

  it('passes app/, components/ and content/', () => {
    const { status, out } = kitCheck();
    expect(out).toMatch(/✓ kit-check/);
    expect(status).toBe(0);
  });

  it('fails on a path that does not exist', () => {
    const { status, out } = kitCheck('nowhere.tsx');
    expect(status).not.toBe(0);
    expect(out).toMatch(/no file or folder/);
  });
});
