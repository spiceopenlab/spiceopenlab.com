import type { Project } from '../project';

export const pepper: Project = {
  slug: 'pepper',
  name: 'Pepper',
  status: 'coming-soon',
  headline: 'Share work as pages you own',
  oneLine: 'Pages, wireframes and mini-apps on a link you own, deployed to your own Cloudflare.',
  summary:
    'Pepper is the open edition of Pages, the tool SPICE uses to share specs, wireframes, dashboards and small apps. Publish a file or a folder from your terminal, share it with the people who need it, and keep it on your own account.',
  audience: 'For teams and agents who share work in progress as pages, and want the pages on an address they own.',
  features: [
    {
      title: 'A page from any file',
      body: 'Publish HTML or Markdown, a file or a whole folder, from the command line or from an agent.',
      size: 'wide',
      icon: 'file-text',
    },
    {
      title: 'Shared with the right people',
      body: 'Share a page with named people, with everyone at a domain, or with a public link, and take it back at any time.',
      size: 'one',
      icon: 'share-2',
    },
    {
      title: 'Mini-apps with their own data',
      body: 'A page can hold forms and tables, with permissions on each collection, so a page can be a small tool.',
      size: 'one',
      icon: 'table',
    },
    {
      title: 'On your own Cloudflare',
      body: 'Deploy a copy to your own account, on its free workers.dev address or on a domain you own.',
      size: 'wide',
      icon: 'cloud',
    },
  ],
  // Its media are recorded from Pepper's public tree (`pepper dev` on localhost, an example folder) in a PR of their own; until
  // then its site shows its words, its bento and its steps. That PR drops `mediaPending` and adds its hero (pepper-hero), its
  // terminal (`pepper dev` and `pepper publish`) and its spotlights: "A page from any file" (pepper-page), "Shared with the right
  // people" (pepper-share) and "Mini-apps with their own data" (pepper-app).
  mediaPending: true,
  howItWorks: [
    'Deploy Pepper to your Cloudflare account with one command.',
    'Install the CLI, point it at your site and sign in.',
    'Publish a file or a folder and get its link.',
    'Share the link with the people who should see it.',
  ],
  mark: { src: '/projects/pepper.svg', alt: '', width: 32, height: 32 },
  builtBy: 'Built by SPICE, where it carries every spec, wireframe and review page the team shares.',
};
