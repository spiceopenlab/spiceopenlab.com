// @vitest-environment node
// scripts/project-themes.mjs: each project's theme is the design kit's createTheme output for its input, made from the installed
// kit, and checkTheme finds no failing pair in it; a theme file that is missing, or fails a pair, stops the check.
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkTheme } from '@spiceopenlab/tokens/theme';
import { afterEach, describe, expect, it } from 'vitest';
import { THEMES_DIR, themeCss, themeInputs, themeProblems } from '../scripts/project-themes.mjs';

const SCRIPT = fileURLToPath(new URL('../scripts/project-themes.mjs', import.meta.url));

const temps: string[] = [];
afterEach(() => {
  for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
});

/** A folder with Pepper's input, and the given CSS beside it when there is one. */
function folder(css?: string) {
  const dir = mkdtempSync(join(tmpdir(), 'project-themes-'));
  temps.push(dir);
  copyFileSync(join(THEMES_DIR, 'pepper.json'), join(dir, 'pepper.json'));
  if (css !== undefined) writeFileSync(join(dir, 'pepper.css'), css);
  return dir;
}

const run = (...args: string[]) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

function pepperCss() {
  const pepper = themeInputs().find(({ slug }) => slug === 'pepper');
  if (!pepper) throw new Error('no Pepper input');
  return themeCss(pepper.input);
}

describe('the project themes', () => {
  it('are Pepper, Tabrika and Thali, each named for its file, with no failing pair in what createTheme makes of it', () => {
    expect(themeInputs().map(({ slug, input }) => [slug, input.name])).toEqual([
      ['pepper', 'pepper'],
      ['tabrika', 'tabrika'],
      ['thali', 'thali'],
    ]);
    for (const { input } of themeInputs()) expect(checkTheme(themeCss(input))).toEqual([]);
  });

  it('are written from their inputs, each file scoped to its theme, and then pass the check', () => {
    const dir = folder();
    const written = run('--dir', dir);
    expect(written.status, written.stderr).toBe(0);
    expect(readFileSync(join(dir, 'pepper.css'), 'utf8')).toBe(pepperCss());
    expect(pepperCss()).toContain('[data-sp-theme="pepper"]');
    expect(themeProblems(dir)).toEqual([]);
    expect(run('--check', '--dir', dir).status).toBe(0);
  });

  it('stop the check when a theme file forces its text to a pale grey', () => {
    const pale = pepperCss().replace(/--sp-text: [^;]+;/, '--sp-text: #eeeeee;');
    expect(checkTheme(pale).length).toBeGreaterThan(0);
    const result = run('--check', '--dir', folder(pale));
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('pepper.css: a failing pair');
  });

  it('stop the check when a theme file is missing', () => {
    const result = run('--check', '--dir', folder());
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('pepper.css: missing');
  });
});
