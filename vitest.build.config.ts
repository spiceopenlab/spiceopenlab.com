import { defineConfig } from 'vitest/config';

// The build tests: read each host's static export in `sites/<key>/` (run `pnpm build` first: scripts/build-sites.mjs).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/build*.test.ts'],
  },
});
