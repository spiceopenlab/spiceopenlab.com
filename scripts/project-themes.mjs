// Each open project's theme, made by the design kit: `createTheme` on the project's input (`vendor/project-themes/<slug>.json`)
// gives its CSS (`<slug>.css` beside it), and `checkTheme` must find no failing pair in it. The CSS is never committed: it is made
// from the installed kit whenever the site builds, runs or is tested (next.config.mjs, test/global-setup.ts), so a kit release
// moves every project's theme with it. The site loads these files from the theme module only; it writes no CSS of its own.
//
//   node scripts/project-themes.mjs                 writes every theme's CSS from its input, then checks each file
//   node scripts/project-themes.mjs --check         checks the CSS files as they are: each there, with no failing pair
//   node scripts/project-themes.mjs --dir <path>    the same, over another folder (the tests' fixtures)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkTheme, createTheme } from '@spiceopenlab/tokens/theme';

export const THEMES_DIR = fileURLToPath(new URL('../vendor/project-themes', import.meta.url));

/** The theme inputs of a folder: every `<slug>.json` but the package's own manifest, by name. */
export function themeInputs(dir = THEMES_DIR) {
  return readdirSync(dir)
    .filter((file) => file.endsWith('.json') && file !== 'package.json')
    .sort()
    .map((file) => ({ slug: file.replace(/\.json$/, ''), input: JSON.parse(readFileSync(join(dir, file), 'utf8')) }));
}

/** One theme's CSS, as `createTheme` returns it, with a trailing newline. */
export function themeCss(input) {
  const { css } = createTheme(input);
  return css.endsWith('\n') ? css : `${css}\n`;
}

/**
 * Every problem with a folder's themes, one line each: an input whose name is not its file's, a CSS file that is missing, and each
 * pair `checkTheme` finds failing in a CSS file. With `write`, it first writes each CSS file from its input.
 */
export function themeProblems(dir = THEMES_DIR, { write = false } = {}) {
  const problems = [];
  for (const { slug, input } of themeInputs(dir)) {
    if (input.name !== slug) problems.push(`${slug}.json: name "${String(input.name)}" must equal the file's name, "${slug}"`);
    const path = join(dir, `${slug}.css`);
    if (write) writeFileSync(path, themeCss(input));
    let css;
    try {
      css = readFileSync(path, 'utf8');
    } catch {
      problems.push(`${slug}.css: missing; run node scripts/project-themes.mjs`);
      continue;
    }
    for (const finding of checkTheme(css)) problems.push(`${slug}.css: a failing pair, ${JSON.stringify(finding)}`);
  }
  return problems;
}

/** Writes and checks every theme of the site, or throws with each problem: for the build, the dev server and the tests. */
export function writeThemes() {
  const problems = themeProblems(THEMES_DIR, { write: true });
  if (problems.length > 0) throw new Error(`the project themes:\n${problems.join('\n')}`);
}

function main(argv) {
  const at = argv.indexOf('--dir');
  const dir = at >= 0 ? argv[at + 1] : THEMES_DIR;
  const problems = themeProblems(dir, { write: !argv.includes('--check') });
  for (const problem of problems) console.error(problem);
  if (problems.length > 0) return 1;
  console.log(`themes: ${themeInputs(dir).length} themes, made by the installed kit, no failing pair`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));
