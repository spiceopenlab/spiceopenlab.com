import type { Project } from '../project';

const INSTALL = 'brew install git node pnpm agent-browser && npx tabrika install chrome';

export const tabrika: Project = {
  slug: 'tabrika',
  name: 'Tabrika',
  status: 'open',
  repository: 'https://github.com/spiceopenlab/tabrika',
  licence: 'MIT',
  install: INSTALL,
  headline: 'Your browser, for your agents',
  oneLine: 'Lets AI agents use your own browser, with your sign-ins, in background tabs.',
  summary:
    'Tabrika gives an AI agent your running Chrome, Brave or Edge instead of a fresh browser. Agents work with your sign-ins in their own tabs, behind your work, at full speed, and many agents can work at once.',
  audience: 'For people who let AI agents work on the web for them and want them to use the browser they already sign in to.',
  // Each named in Tabrika's README.
  worksWith: ['Chrome', 'Brave', 'Edge', 'agent-browser', 'Claude Code', 'Codex'],
  features: [
    {
      title: 'Your own sign-ins',
      body: 'Agents use your cookies and sessions in your own browser profile. Nothing is copied.',
      size: 'wide',
      icon: 'key-round',
      media: { kind: 'file', id: 'tabrika-group' },
    },
    {
      title: 'Out of your way',
      body: "Agents' tabs sit in one collapsed tab group, behind your work. Drag a tab out and no agent sees it again.",
      size: 'one',
      icon: 'layers',
    },
    {
      title: 'At full speed',
      body: 'Background tabs render as if they were on screen, so a click takes milliseconds, not seconds.',
      size: 'one',
      icon: 'zap',
    },
    {
      title: 'No prompt per run',
      body: 'Load the extension once. Agents never need you to click Allow.',
      size: 'one',
      icon: 'plug',
    },
    {
      title: 'Many agents at once',
      body: 'Each agent has its own tabs and its own session.',
      size: 'one',
      icon: 'bot',
    },
  ],
  // The clips (tabrika-hero, tabrika-tab), the still (tabrika-group) and both terminals are recorded from real runs, then
  // added to content/media.ts and pasted below; until then the content check refuses this file, so nothing ships without them.
  spotlights: [
    {
      id: 'own-tab',
      title: 'In its own tab',
      description:
        'Each agent opens its own background tab in your browser and works there with your sign-ins. Its clicks are answered at once.',
      media: { kind: 'file', id: 'tabrika-tab' },
    },
    {
      id: 'out-of-your-way',
      title: 'Out of your way',
      description:
        "The agents' tabs sit in one collapsed group at the end of your tab strip, behind your work. Drag a tab out and no agent sees it again.",
      media: { kind: 'file', id: 'tabrika-group' },
    },
    {
      id: 'many-agents',
      title: 'Many agents at once',
      description: 'Run several agents at once: each has its own session and its own tabs, and none of them sees the others.',
      media: { kind: 'terminal', id: 'tabrika-many', terminal: { lines: [], capturedWith: '', capturedOn: '' } },
    },
  ],
  terminal: {
    lines: [],
    capturedWith: '',
    capturedOn: '',
  },
  howItWorks: [
    'An extension attaches to the tabs an agent opens and runs its commands there.',
    'A small relay on your computer answers agents as if it were the browser.',
    'The tabrika command runs your agent with the right connection, one session per agent.',
  ],
  builtBy: 'Built by SPICE, whose own agents work in the team’s browsers with it every day.',
  mark: { src: '/projects/tabrika.svg', alt: '', width: 32, height: 32 },
};
