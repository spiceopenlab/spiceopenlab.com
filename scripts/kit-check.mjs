// Kit only: the site's source draws with the design kit alone. It runs the kit's own check (`spiceopenlab check`: a class
// string, a `style`, a non-kit stylesheet) and adds two refusals of its own, in any file but the theme module: a stylesheet
// import, and an import of any scope's `design` package. Node built-ins only.
//
//   node scripts/kit-check.mjs            checks app/, components/ and content/
//   node scripts/kit-check.mjs <path…>    checks those files or folders
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SOURCE_ROOTS = ['app', 'components', 'content'];
const SOURCE = /\.(?:[mc]?[jt]s|[jt]sx)$/;
const SKIP = /\.d\.[mc]?ts$/;
/** The one file that names the theme, imports its stylesheets and imports a themes package. */
export const THEME_FILE = 'app/theme.tsx';

/** @typedef {{file: string, rule: string, line: number, column: number, message: string}} Finding */

/** A path from the repository's root, with forward slashes. @param {string} path */
const fromRoot = (path) => relative(ROOT, resolve(path)).split(sep).join('/');

/** Every source file under a folder, sorted. @param {string} dir @returns {string[]} */
function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...walk(path));
    else if (entry.isFile() && SOURCE.test(entry.name) && !SKIP.test(entry.name)) files.push(path);
  }
  return files;
}

/**
 * The files to check, from the repository's root: the given files and folders, or the site's source roots.
 * @param {string[]} paths
 * @returns {string[]}
 */
export function sourceFiles(paths) {
  const given = paths.length ? paths.map((path) => (isAbsolute(path) ? path : resolve(path))) : SOURCE_ROOTS.map((dir) => join(ROOT, dir));
  const files = new Set();
  for (const path of given) {
    if (!existsSync(path)) throw new Error(`no file or folder at ${path}`);
    const rel = relative(ROOT, path);
    if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`${path} is outside the repository`);
    if (statSync(path).isDirectory()) for (const file of walk(path)) files.add(fromRoot(file));
    else files.add(fromRoot(path));
  }
  return [...files].sort();
}

const IMPORT = [
  /\b(?:import|export)\s[^'"`;]*?\bfrom\s*(['"])([^'"\n]+)\1/g,
  /\bimport\s*(['"])([^'"\n]+)\1/g,
  /\b(?:import|require)\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g,
];
const STYLESHEET = /\.css(?:[?#].*)?$/i;
const DESIGN_PACKAGE = /^@[^/\s]+\/design(?:\/|$)/;

/**
 * Every module a file names (static, side-effect and dynamic imports, re-exports, requires), with its line and column.
 * @param {string} text
 * @returns {{specifier: string, line: number, column: number}[]}
 */
export function importsOf(text) {
  const found = new Map();
  for (const pattern of IMPORT)
    for (const match of text.matchAll(pattern)) {
      const specifier = match[2] ?? '';
      const at = (match.index ?? 0) + match[0].lastIndexOf(`${match[1]}${specifier}${match[1]}`);
      const before = text.slice(0, at);
      const line = before.split('\n').length;
      const column = at - before.lastIndexOf('\n');
      found.set(at, { specifier, line, column });
    }
  return [...found.entries()].sort(([a], [b]) => a - b).map(([, value]) => value);
}

/**
 * The site's own two refusals over one file: a stylesheet import and a themes package import, outside the theme module.
 * @param {string} file the path from the repository's root
 * @param {string} text
 * @returns {Finding[]}
 */
export function ownFindings(file, text) {
  if (file === THEME_FILE) return [];
  return importsOf(text).flatMap(({ specifier, line, column }) => {
    if (STYLESHEET.test(specifier))
      return [
        {
          file,
          rule: 'site/stylesheet-import',
          line,
          column,
          message: `imports the stylesheet "${specifier}": only ${THEME_FILE} imports CSS`,
        },
      ];
    if (DESIGN_PACKAGE.test(specifier))
      return [
        {
          file,
          rule: 'site/design-package-import',
          line,
          column,
          message: `imports the themes package "${specifier}": only ${THEME_FILE} names one`,
        },
      ];
    return [];
  });
}

/**
 * The kit's own findings over the files, from its CLI resolved through `@spiceopenlab/ui/package.json`.
 * @param {string[]} files
 * @returns {Finding[]}
 */
function kitFindings(files) {
  const require = createRequire(join(ROOT, 'package.json'));
  const pkgPath = require.resolve('@spiceopenlab/ui/package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin?.spiceopenlab;
  if (typeof bin !== 'string') throw new Error('@spiceopenlab/ui names no spiceopenlab bin');
  const result = spawnSync(process.execPath, [join(dirname(pkgPath), bin), 'check', '--format', 'json', ...files], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && result.status !== 1)
    throw new Error(`the kit's check failed (exit ${result.status ?? result.signal}): ${result.stderr.trim()}`);
  /** @type {unknown} */
  let findings;
  try {
    findings = JSON.parse(result.stdout);
  } catch {
    throw new Error("the kit's check gave no JSON report");
  }
  const scanned = new Set(files);
  const valid =
    Array.isArray(findings) &&
    findings.every(
      (f) =>
        f &&
        typeof f === 'object' &&
        scanned.has(f.file) &&
        typeof f.rule === 'string' &&
        typeof f.message === 'string' &&
        Number.isInteger(f.line) &&
        f.line >= 1 &&
        Number.isInteger(f.column) &&
        f.column >= 1,
    ) &&
    result.status === (findings.length ? 1 : 0);
  if (!valid) throw new Error("the kit's check gave an invalid report");
  return /** @type {Finding[]} */ (findings);
}

/**
 * Every finding over the files, the kit's and the site's own, by file and line.
 * @param {string[]} files
 * @returns {Finding[]}
 */
export function check(files) {
  const own = files.flatMap((file) => ownFindings(file, readFileSync(join(ROOT, file), 'utf8')));
  return [...kitFindings(files), ...own].sort(
    (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0) || a.line - b.line || a.column - b.column,
  );
}

function main() {
  try {
    const files = sourceFiles(process.argv.slice(2));
    if (!files.length) throw new Error('no source file to check');
    const findings = check(files);
    for (const f of findings) console.error(`✗ kit-check ${f.file}:${f.line}:${f.column} ${f.rule} ${f.message}`);
    if (findings.length) {
      console.error(`✗ kit-check: ${findings.length} findings in ${files.length} files`);
      process.exitCode = 1;
    } else console.log(`✓ kit-check: ${files.length} files, kit only`);
  } catch (error) {
    console.error(`✗ kit-check: ${error instanceof Error ? error.message : 'the check failed'}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
