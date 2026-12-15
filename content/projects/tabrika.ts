import type { Project } from '../project';

export const tabrika: Project = {
  slug: 'tabrika',
  name: 'Tabrika',
  status: 'open',
  repository: 'https://github.com/spiceopenlab/tabrika',
  licence: 'MIT',
  install: 'brew install git node pnpm agent-browser && npx tabrika install chrome',
  oneLine: 'Lets AI agents use your own browser, with your sign-ins, in background tabs.',
  summary:
    'Tabrika gives an AI agent your running Chrome, Brave or Edge instead of a fresh browser. Agents work with your sign-ins in their own tabs, behind your work, at full speed, and many agents can work at once.',
  audience: 'For people who let AI agents work on the web for them and want them to use the browser they already sign in to.',
  features: [
    {
      title: 'Your own sign-ins',
      body: 'Agents use your cookies and sessions in your own browser profile. Nothing is copied.',
    },
    {
      title: 'Out of your way',
      body: "Agents' tabs sit in one collapsed tab group, behind your work. Drag a tab out and no agent sees it again.",
    },
    {
      title: 'At full speed',
      body: 'Background tabs render as if they were on screen, so a click takes milliseconds, not seconds.',
    },
    {
      title: 'No prompt per run',
      body: 'Load the extension once. Agents never need you to click Allow.',
    },
    {
      title: 'Many agents at once',
      body: 'Each agent has its own tabs and its own session.',
    },
  ],
  howItWorks: [
    'An extension attaches to the tabs an agent opens and runs its commands there.',
    'A small relay on your computer answers agents as if it were the browser.',
    'The tabrika command runs your agent with the right connection, one session per agent.',
  ],
  builtBy: 'Built by SPICE, whose own agents work in the team’s browsers with it every day.',
  mark: { src: '/projects/tabrika.svg', alt: '', width: 32, height: 32 },
};
