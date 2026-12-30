import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The unit tests: components rendered in jsdom inside the site's theme. What only the static export decides (the head, the files)
// is read from `sites/<key>/` (www, pepper, tabrika, thali) by the build tests, which `vitest.build.config.ts` runs after `pnpm build`.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/setup.ts'],
    include: ['test/**/*.test.{ts,tsx}'],
    exclude: ['test/build*.test.ts', 'node_modules/**'],
    css: false,
  },
});
