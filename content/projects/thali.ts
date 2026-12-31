import type { Project } from '../project';

export const thali: Project = {
  slug: 'thali',
  name: 'Thali',
  status: 'coming-soon',
  headline: 'Every screen, in your theme',
  oneLine: "SPICE's design system: accessible React parts, themed by tokens, for web and native.",
  summary:
    'Thali is the design system SPICE draws every screen with: tokens for colour, type, space and motion, and accessible React parts in light and dark, for the web and React Native. It ships a neutral theme, Salt, and takes your own.',
  audience: 'For product teams who want accessible screens that look like one product, without writing their own components.',
  // Its examples are its own parts, rendered live by the site (thali-live, thali-tokens, thali-modes), never recorded.
  features: [
    {
      title: 'Tokens first',
      body: 'Every colour, size and motion is a role. A theme sets the roles, and every part follows.',
      size: 'tall',
      icon: 'palette',
      media: { kind: 'live', id: 'thali-live' },
    },
    {
      title: 'Accessible parts',
      body: 'Each part is checked for contrast, keyboard use and screen readers, in light and dark.',
      size: 'one',
      icon: 'badge-check',
    },
    {
      title: 'Web and native',
      body: 'The same names on the web and in React Native, so one product reads as one on every screen.',
      size: 'one',
      icon: 'monitor-smartphone',
    },
    {
      title: 'Docs an agent can read',
      body: 'Each part ships its doc, its examples and a checker, so an AI assistant builds with it too.',
      size: 'wide',
      icon: 'book-open-text',
    },
  ],
  spotlights: [
    {
      id: 'tokens-first',
      title: 'Tokens first',
      description:
        'Every colour, size and motion is a role, and a theme sets the roles. Here one card in Thali, Salt, Pepper and Tabrika.',
      media: { kind: 'live', id: 'thali-tokens' },
    },
    {
      id: 'light-and-dark',
      title: 'Light and dark',
      description: 'Each part has its light and dark roles, checked for contrast in both. Here the same card, side by side.',
      media: { kind: 'live', id: 'thali-modes' },
    },
    {
      id: 'checked-as-you-write',
      title: 'Checked as you write',
      description: 'Its check reads your files and flags a class or a style drawn by hand, with the part or prop to use instead.',
      media: {
        kind: 'terminal',
        id: 'thali-check',
        // A real run over an example file that gives Text a class; its one long finding wrapped at 80 columns.
        terminal: {
          lines: [
            { kind: 'input', text: 'spiceopenlab check example.tsx' },
            { kind: 'output', text: 'example.tsx:4:16  class-string  Found `className="mt-2"`. A class on a screen:' },
            { kind: 'output', text: "use `Text`'s props (a missing prop: ask the kit) instead." },
            { kind: 'output', text: '1 finding in 1 file.' },
          ],
          capturedWith: '@spiceopenlab/ui 0.100.0',
          capturedOn: '2026-12-21',
        },
      },
    },
  ],
  // A real run of the kit's check over this site's own components.
  terminal: {
    lines: [
      { kind: 'input', text: 'pnpm exec spiceopenlab check components/' },
      { kind: 'output', text: 'No findings.' },
    ],
    capturedWith: '@spiceopenlab/ui 0.100.0',
    capturedOn: '2026-12-21',
  },
  howItWorks: [
    'Load the tokens and a theme, then the parts’ styles.',
    'Wrap your app in the theme provider.',
    'Compose each screen from its parts and their props.',
    'Run its check over your files: it flags anything drawn by hand.',
  ],
  mark: { src: '/projects/thali.svg', alt: '', width: 32, height: 32 },
  builtBy: 'Built by SPICE, which draws its staff tools, its website and its customer app with it.',
};
