import type { Project } from '../project';

export const designSystem: Project = {
  slug: 'design-system',
  name: 'Design system',
  status: 'coming-soon',
  oneLine: 'A React kit of accessible parts, themed by design tokens, for web and native screens.',
  summary:
    'The design system is the one set of parts SPICE draws every screen with: tokens for colour, type, space and motion, and accessible React parts in light and dark, for the web and React Native. It ships a neutral theme, Salt, and takes your own.',
  audience: 'For product teams who want accessible screens that look like one product, without writing their own components.',
  features: [
    {
      title: 'Tokens first',
      body: 'Every colour, size and motion is a role. A theme sets the roles, and every part follows.',
    },
    {
      title: 'Accessible parts',
      body: 'Each part is checked for contrast, keyboard use and screen readers, in light and dark.',
    },
    {
      title: 'Web and native',
      body: 'The same names on the web and in React Native, so one product reads as one on every screen.',
    },
    {
      title: 'Docs an agent can read',
      body: 'Each part ships its doc, its examples and a checker, so an AI assistant builds with it too.',
    },
  ],
  howItWorks: [
    'Load the tokens and a theme, then the parts’ styles.',
    'Wrap your app in the theme provider.',
    'Compose each screen from its parts and their props.',
    'Run its check over your files: it flags anything drawn by hand.',
  ],
  agentCall: {
    ask: 'Make sure the new screen uses only our design kit.',
    name: 'Design kit: check UI',
    input: 'kit-check app/',
    output: 'Every part is from the kit: no CSS or component of its own.',
  },
  builtBy: 'Built by SPICE, which draws its staff tools, its website and its customer app with it.',
};
