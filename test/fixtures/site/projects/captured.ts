// Tabrika and Pepper as they will read once their captures are in: their own content with the terminal lines and the media the
// stand-in list holds. Tabrika's real captures come from the Demo profile, and Pepper's content is still pending its media, so the
// sites' tests draw these; the content check passes them with the stand-in list (`FIXTURE_MEDIA`).
import type { ComingSoonProject, OpenProject, ProjectSpotlight, TerminalCapture } from '../../../../content/project';
import { pepper } from '../../../../content/projects/pepper';
import { tabrika } from '../../../../content/projects/tabrika';

if (tabrika.status !== 'open' || pepper.status !== 'coming-soon') throw new Error('the captured fixtures expect Tabrika open and Pepper coming soon');

const TABRIKA_RUN: TerminalCapture = {
  lines: [
    { kind: 'input', text: tabrika.install },
    { kind: 'output', text: 'tabrika installed' },
    { kind: 'input', text: 'tabrika open https://example.com' },
    { kind: 'output', text: 'Opened https://example.com in tab 1' },
    { kind: 'input', text: 'tabrika snapshot -i' },
    { kind: 'output', text: '- link "More information..." [ref=e1]' },
    { kind: 'input', text: 'tabrika click @e1' },
    { kind: 'output', text: 'Clicked e1' },
  ],
  capturedWith: 'tabrika 0.6.4',
  capturedOn: '2026-12-16',
};

const TABRIKA_MANY: TerminalCapture = {
  lines: [
    { kind: 'comment', text: 'two agents, each with its own tab' },
    { kind: 'input', text: 'tabrika sessions' },
    { kind: 'output', text: 'agent-1  tab 1  https://example.com' },
    { kind: 'output', text: 'agent-2  tab 2  https://www.iana.org' },
  ],
  capturedWith: 'tabrika 0.6.4',
  capturedOn: '2026-12-16',
};

/** Tabrika with its terminal and its "Many agents at once" capture filled in. */
export const tabrikaCaptured: OpenProject = {
  ...tabrika,
  terminal: TABRIKA_RUN,
  spotlights: tabrika.spotlights.map(
    (item): ProjectSpotlight =>
      item.media.kind === 'terminal' ? { ...item, media: { ...item.media, terminal: TABRIKA_MANY } } : item,
  ),
};

const PEPPER_RUN: TerminalCapture = {
  lines: [
    { kind: 'input', text: 'pepper dev' },
    { kind: 'output', text: 'Pepper is running at http://localhost:8787' },
    { kind: 'input', text: 'pepper publish ./example' },
    { kind: 'output', text: 'Published http://localhost:8787/p/example' },
  ],
  capturedWith: 'pepper 0.9.1',
  capturedOn: '2026-12-16',
};

/** Pepper with its media recorded: no `mediaPending`, its hero clip, three stills and its terminal. */
export const pepperCaptured: ComingSoonProject = {
  ...pepper,
  mediaPending: undefined,
  spotlights: [
    {
      id: 'any-file',
      title: 'A page from any file',
      description: 'Publish HTML or Markdown from the command line, and the page opens on a link.',
      media: { kind: 'file', id: 'pepper-page' },
    },
    {
      id: 'right-people',
      title: 'Shared with the right people',
      description: 'Share a page with named people, each with a role and an end date.',
      media: { kind: 'file', id: 'pepper-share' },
    },
    {
      id: 'mini-apps',
      title: 'Mini-apps with their own data',
      description: 'A page can hold a form and its table, with permissions on each collection.',
      media: { kind: 'file', id: 'pepper-app' },
    },
  ],
  terminal: PEPPER_RUN,
};

/** Pepper while its media are pending (D16's fallback): its words, its bento and its steps, and no media at all. */
export const pepperPending: ComingSoonProject = {
  ...pepperCaptured,
  mediaPending: true,
  spotlights: undefined,
  terminal: undefined,
};
