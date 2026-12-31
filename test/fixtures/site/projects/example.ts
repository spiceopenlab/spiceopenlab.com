import type { ComingSoonProject, OpenProject, ProjectSpotlight, TerminalCapture } from '../../../../content/project';

/**
 * An open project as the www project page draws it (test/project-page.test.tsx reads its install command, which holds an `@`):
 * no terminal capture may hold that, so `openExample` is the one the content check passes.
 */
export const example: OpenProject = {
  slug: 'example',
  name: 'Example project',
  status: 'open',
  headline: 'An example, for the tests',
  oneLine: 'An open project, as its page shows it once its repository is public.',
  summary: 'An example of an open project: its repository, its licence and its install command are shown.',
  audience: 'For the tests of the site.',
  features: [
    { title: 'One', body: 'The first thing it does.', size: 'big', icon: 'zap' },
    { title: 'Two', body: 'The second thing it does.', size: 'one', icon: 'layers' },
    { title: 'Three', body: 'The third thing it does.', size: 'one', icon: 'plug' },
  ],
  spotlights: [],
  terminal: {
    lines: [
      { kind: 'input', text: 'npm install @spiceopenlab/example' },
      { kind: 'output', text: 'added 1 package' },
    ],
    capturedWith: 'example 1.0.0',
    capturedOn: '2026-12-16',
  },
  howItWorks: ['Install it.', 'Run it.'],
  builtBy: 'Built for the tests.',
  repository: 'https://github.com/spiceopenlab/example',
  licence: 'Apache-2.0',
  install: 'npm install @spiceopenlab/example',
};

/** A real-looking capture of the example: its install command first, then what it printed. */
export const EXAMPLE_TERMINAL: TerminalCapture = {
  lines: [
    { kind: 'input', text: 'npm install spiceopenlab-example' },
    { kind: 'output', text: 'added 1 package in 2s' },
    { kind: 'input', text: 'npx spiceopenlab-example open https://example.com' },
    { kind: 'output', text: 'opened https://example.com in tab 1' },
  ],
  capturedWith: 'example 1.0.0',
  capturedOn: '2026-12-16',
};

/**
 * An open project that passes the content check with `EXAMPLE_MEDIA`: its hero clip is in the list, its three spotlights are
 * terminal captures, its terminal opens with its install command, and its bento (big, one, one) leaves no hole at two columns or at three.
 */
export const openExample: OpenProject = {
  ...example,
  install: 'npm install spiceopenlab-example',
  worksWith: ['Chrome', 'Brave', 'Edge', 'Claude Code'],
  spotlights: ['first', 'second', 'third'].map((id): ProjectSpotlight => ({
    id,
    title: `The ${id} thing`,
    description: `What the ${id} thing shows, in a sentence.`,
    media: { kind: 'terminal', id: `example-${id}`, terminal: EXAMPLE_TERMINAL },
  })),
  terminal: EXAMPLE_TERMINAL,
};

/** A coming-soon project that passes the content check with `EXAMPLE_MEDIA`: media recorded, nothing to get yet. */
const SOON_TERMINAL: TerminalCapture = {
  lines: [
    { kind: 'input', text: 'example open https://example.com' },
    { kind: 'output', text: 'opened https://example.com in tab 1' },
  ],
  capturedWith: 'example 1.0.0',
  capturedOn: '2026-12-16',
};

export const soonExample: ComingSoonProject = {
  slug: 'example',
  name: 'Example project',
  status: 'coming-soon',
  headline: 'An example, for the tests',
  oneLine: 'A coming-soon project, as its page shows it before its repository is public.',
  summary: 'An example of a coming-soon project: no repository, no licence and no install command.',
  audience: 'For the tests of the site.',
  features: openExample.features,
  // no install command on a tool that is not open: its captures show it at work
  spotlights: openExample.spotlights.map((item): ProjectSpotlight => ({ ...item, media: { kind: 'terminal', id: item.media.id, terminal: SOON_TERMINAL } })),
  terminal: SOON_TERMINAL,
  howItWorks: ['Load it.', 'Run it.'],
  builtBy: 'Built for the tests.',
};
