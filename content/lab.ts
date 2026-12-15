// The lab's own words: the index's hero, its "About the lab" section, the next step and the footer.

export const LAB = {
  name: 'SPICE Open Lab',
  /** The site's one public address: canonical URLs, the sitemap and the share cards are built on it. */
  origin: 'https://www.spiceopenlab.com',
  title: 'SPICE Open Lab: the open-source projects of SPICE',
  description:
    'SPICE Open Lab is where SPICE opens the tools it builds for itself: Pepper, Tabrika and the design system.',
  kicker: 'Open source from SPICE',
  lede: 'The tools we build to run SPICE, for sharing pages, for AI agents in the browser and for the screens we design, opened one at a time for everyone.',
  about: {
    id: 'about',
    title: 'About the lab',
    paragraphs: [
      'SPICE is a financial services company in Mauritius. We build most of the tools we work with, and many of them are not about finance at all.',
      'When a tool we use every day would help other teams too, we open its code here, so others can use it, read it and improve it.',
      'Each project names its licence when its code opens.',
    ],
  },
  next: {
    title: 'What’s next',
    comingSoon: 'The code is private until it is ready.',
    someOpen: 'Each open project links its code from its own page.',
    follow: { label: 'Follow SPICE Open Lab on GitHub', href: 'https://github.com/spiceopenlab' },
    spice: { label: 'SPICE', href: 'https://spice-finance.com' },
  },
  footer: {
    legal: '© 2026 SPICE Finance Ltd. Each project names its own licence when it opens.',
  },
} as const;
