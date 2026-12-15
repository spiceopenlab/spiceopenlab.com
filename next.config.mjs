// A static export: every page is HTML at build time, served by Cloudflare Pages with no server.
import { writeThemes } from './scripts/project-themes.mjs';

// Each open project's theme CSS, made from its input by the installed kit before the build or the dev server reads the theme module.
writeThemes();

/** @type {import('next').NextConfig} */
const config = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
};

export default config;
