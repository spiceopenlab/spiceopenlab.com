export const soonInstall = {
  slug: 'soon-install',
  name: 'Soon with an install',
  status: 'coming-soon',
  headline: 'A refused fixture, for tests',
  // its media are not recorded: no spotlights, no terminal, no hero clip to find
  mediaPending: true,
  oneLine: 'A fixture that the content check refuses.',
  summary: 'A fixture of the content check.',
  audience: 'For the tests of the site.',
  howItWorks: ['Load it.'],
  builtBy: 'Built for the tests.',
  features: [
    { title: 'Feature 1', body: 'What feature 1 does.', size: 'big', icon: 'zap' },
    { title: 'Feature 2', body: 'What feature 2 does.', size: 'one', icon: 'zap' },
    { title: 'Feature 3', body: 'What feature 3 does.', size: 'one', icon: 'zap' },
  ],
  install: 'npm install soon-install',
};
