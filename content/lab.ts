// The lab's own words: the index's hero, its "About the lab" section, the next step and the footer.

export const LAB = {
  name: 'SPICE Open Lab',
  /** The site's one public address: canonical URLs, the sitemap and the share cards are built on it. */
  origin: 'https://www.spiceopenlab.com',
  title: 'SPICE Open Lab: the AI team’s tools, in the open',
  description:
    'SPICE Open Lab is where SPICE, a team that builds with AI agents, opens the tools it made for them: Pepper, Tabrika and the design system.',
  kicker: 'SPICE Open Lab',
  headline: 'The AI team’s tools, in the open',
  lede: 'SPICE is a small team that builds with AI agents every day. These are the tools we made for them, opened one at a time.',
  actions: {
    projects: { label: 'See the projects', href: '#projects' },
    github: { label: 'Follow on GitHub', href: 'https://github.com/spiceopenlab' },
  },
  projects: { id: 'projects', title: 'Three tools our agents use every day' },
  howWeWork: {
    title: 'How we work',
    points: [
      {
        icon: 'bot',
        title: 'Agents do the work, people decide',
        body: 'Our agents write, check and ship. A person signs every plan and every release.',
      },
      {
        icon: 'shield-check',
        title: 'Our own agents use every tool first',
        body: 'Each project here runs our own work every day before anyone else sees it.',
      },
      {
        icon: 'lock-open',
        title: 'Opened when it is ready',
        body: 'A project opens once its code is clean, documented and licensed, one at a time.',
      },
    ],
  },
  session: {
    label: 'An example agent session',
    you: 'You',
    agent: 'Agent',
    ask: 'Draft the spec for the new screen, check it in my browser, and share it with the team.',
    note: {
      title: 'Example session',
      label: 'AI – Example session: show information',
      body: 'An illustration of how an agent uses the three tools, written for this page. Not a live session.',
    },
    opening: 'On it.',
    closing: 'Done: the spec is up, checked against the kit, and shared.',
    order: ['tabrika', 'design-system', 'pepper'],
  },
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
