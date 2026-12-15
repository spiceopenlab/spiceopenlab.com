import { defineConfig } from 'vitest/config';

// The build tests: read the static export in `out/` (run `pnpm build` first).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/build*.test.ts'],
  },
});
