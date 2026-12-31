import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom has no layout, no media queries and no media playback. The kit's parts that watch the page (a section that rises into
// place, a clip that plays in view, a Spotlight that follows the scroll) are given inert stand-ins, so a test renders them as
// the server does and nothing moves: no element ever intersects, no query ever matches, and play and pause answer at once.
// Each stand-in is added only where jsdom has none; a test that needs another answer replaces it for its own run.

// Some test files run in node (`@vitest-environment node`), where there is no window to stand in for.
if (typeof window !== 'undefined') {
  class InertObserver {
    readonly root = null;
    readonly rootMargin = '0px';
    readonly thresholds: readonly number[] = [];
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords(): never[] {
      return [];
    }
  }

  if (typeof globalThis.IntersectionObserver === 'undefined')
    Object.defineProperty(globalThis, 'IntersectionObserver', { configurable: true, writable: true, value: InertObserver });

  if (typeof window.matchMedia === 'undefined')
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: (query: string): MediaQueryList => ({
        matches: false,
        media: query,
        onchange: null,
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
        dispatchEvent: () => false,
      }),
    });

  // jsdom's own play and pause only report "not implemented"
  Object.defineProperty(HTMLMediaElement.prototype, 'play', { configurable: true, writable: true, value: () => Promise.resolve() });
  Object.defineProperty(HTMLMediaElement.prototype, 'pause', { configurable: true, writable: true, value: () => {} });
}

afterEach(() => {
  cleanup();
});
