import type { OpenProject } from '../../../../content/project';

export const example: OpenProject = {
  slug: 'example',
  name: 'Example project',
  status: 'open',
  oneLine: 'An open project, as its page shows it once its repository is public.',
  summary: 'An example of an open project: its repository, its licence and its install command are shown.',
  audience: 'For the tests of the site.',
  features: [
    { title: 'One', body: 'The first thing it does.' },
    { title: 'Two', body: 'The second thing it does.' },
    { title: 'Three', body: 'The third thing it does.' },
  ],
  howItWorks: ['Install it.', 'Run it.'],
  agentCall: {
    ask: 'Show me what the example does.',
    name: 'Example: run the example',
    input: 'example run',
    output: 'The example ran.',
  },
  builtBy: 'Built for the tests.',
  repository: 'https://github.com/spiceopenlab/example',
  licence: 'Apache-2.0',
  install: 'npm install @spiceopenlab/example',
};
