#!/usr/bin/env node
// The static builds, one per host: www, the lab's own site, and each tool's site on its own subdomain. A static export cannot
// answer by host, so each host is a plain `next build` with `SITE` set to its key (content/sites.ts reads it on the server): its
// own `<html>` theme, canonical address, sitemap, robots.txt and not-found page, in its own folder. `pnpm build` runs it.
//
//   node scripts/build-sites.mjs            builds www, pepper, tabrika and thali, each into sites/<key>/
//   node scripts/build-sites.mjs <key…>     builds those hosts alone, into the same folders, leaving the others
//
// For each key, in order: it removes .next/ and out/, runs `next build` with SITE=<key>, and moves out/ to sites/<key>/. A tool's
// host then drops the lab's project pages (pepper/, tabrika/ and thali/) and every other tool's media/<slug>/, so it serves its
// own alone. A failed build stops it, exit 1. Node built-ins only.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** The hosts, in build and deploy order: the keys of content/sites.ts's SITES. */
export const KEYS = ['www', 'pepper', 'tabrika', 'thali'];

/** The tools: each a host of its own, and a folder of www's (its project page, its media). */
export const TOOLS = ['pepper', 'tabrika', 'thali'];

/** Where each host's build lands: sites/<key>/. */
export const SITES_DIR = join(ROOT, 'sites');

/**
 * The hosts to build from the arguments: all four when none is given, else each one given, once, in build order.
 * @param {string[]} args
 * @returns {string[]}
 */
export function keysOf(args) {
  if (args.length === 0) return [...KEYS];
  const unknown = args.filter((arg) => !KEYS.includes(arg));
  if (unknown.length)
    throw new Error(`no host ${unknown.map((arg) => JSON.stringify(arg)).join(', ')}: the hosts are ${KEYS.join(', ')}`);
  return KEYS.filter((key) => args.includes(key));
}

/**
 * What a tool's host does not serve, under its build's folder: the lab's three project pages and every other tool's media.
 * www keeps everything.
 * @param {string} key
 * @returns {string[]} paths from the build's root
 */
export function dropped(key) {
  if (!KEYS.includes(key)) throw new Error(`no host "${key}"`);
  if (key === 'www') return [];
  return [...TOOLS, ...TOOLS.filter((slug) => slug !== key).map((slug) => `media/${slug}`)];
}

/** One host's build: `next build` with SITE=<key>, out/ moved to sites/<key>/, then what the host does not serve dropped. */
function build(key) {
  if (!KEYS.includes(key)) throw new Error(`no host "${key}"`);
  rmSync(join(ROOT, '.next'), { recursive: true, force: true });
  rmSync(join(ROOT, 'out'), { recursive: true, force: true });
  const next = createRequire(join(ROOT, 'package.json')).resolve('next/dist/bin/next');
  const result = spawnSync(process.execPath, [next, 'build'], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, SITE: key },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`next build for ${key} exited ${result.status ?? result.signal}`);
  if (!existsSync(join(ROOT, 'out', 'index.html'))) throw new Error(`next build for ${key} wrote no out/index.html`);
  const dest = join(SITES_DIR, key);
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(SITES_DIR, { recursive: true });
  renameSync(join(ROOT, 'out'), dest);
  for (const path of dropped(key)) rmSync(join(dest, path), { recursive: true, force: true });
  console.log(`✓ build-sites: ${key} in sites/${key}/`);
}

function main() {
  try {
    const keys = keysOf(process.argv.slice(2));
    if (keys.length === KEYS.length) rmSync(SITES_DIR, { recursive: true, force: true });
    for (const key of keys) build(key);
  } catch (error) {
    console.error(`✗ build-sites: ${error instanceof Error ? error.message : 'the build failed'}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
