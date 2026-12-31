// Each tool's own site, at `/` of its host, rendered through the shell as the layout draws it: the header, the one `main` and the
// footer. Tabrika (open) and Pepper with its media recorded are drawn from `test/fixtures/site/projects/captured.ts`, which fills
// the captures their real content still lacks; the media list is the stand-in one, so a clip's poster and a still have a file name
// to show. Thali's examples are its own parts, rendered live.
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ThaliLive } from '../components/thali-live';
import { SiteShell } from '../components/site-shell';
import { boxRatio } from '../components/tool-site/media';
import { ToolSite } from '../components/tool-site/tool-site';
import { LAB } from '../content/lab';
import type { MediaEntry } from '../content/media';
import type { OpenProject, Project, ProjectFeature, TerminalCapture } from '../content/project';
import { PROJECTS } from '../content/projects';
import { SITES, type ToolKey } from '../content/sites';
import { FIXTURE_MEDIA } from './fixtures/site/media';
import { pepperCaptured, pepperPending, tabrikaCaptured } from './fixtures/site/projects/captured';

const here = vi.hoisted(() => ({ pathname: '/', media: [] as readonly MediaEntry[] }));

// the page the header reads its links from, and the media list the site draws from: each test sets them
vi.mock('next/navigation', () => ({ usePathname: () => here.pathname }));
vi.mock('../content/media', async (original) => {
  const actual = await original<typeof import('../content/media')>();
  return {
    ...actual,
    mediaOf: (tool: string, media: readonly MediaEntry[] = here.media) => actual.mediaOf(tool, media),
    mediaById: (id: string, media: readonly MediaEntry[] = here.media) => actual.mediaById(id, media),
  };
});

beforeEach(() => {
  here.pathname = '/';
  here.media = FIXTURE_MEDIA;
});

const pepper = PROJECTS.find((project) => project.slug === 'pepper');
const thali = PROJECTS.find((project) => project.slug === 'thali');
if (!pepper || !thali) throw new Error('Pepper and Thali are expected in the content');

/** A tool's site through the shell, as its host draws it: the project's slug picks the host, the project is the one drawn. */
function renderSite(project: Project) {
  const site = { ...SITES[project.slug as ToolKey], project };
  render(
    <SiteShell site={site}>
      <ToolSite project={project} />
    </SiteShell>,
  );
  return { main: screen.getByRole('main'), header: screen.getByRole('banner') };
}

const hrefs = (root: ParentNode) => [...root.querySelectorAll('a[href]')].map((link) => link.getAttribute('href') ?? '');
const section = (main: HTMLElement, id: string) => {
  const found = main.querySelector<HTMLElement>(`#${id}`);
  if (!found) throw new Error(`no section #${id}`);
  return found;
};
const heroOf = (main: HTMLElement) => {
  const hero = within(main).getByRole('heading', { level: 1 }).closest('section');
  if (!hero) throw new Error('the h1 is in no section');
  return hero;
};
/** What a terminal prints: an input line behind its prompt sign. */
const printed = (terminal: TerminalCapture) => terminal.lines.map((line) => (line.kind === 'input' ? `$ ${line.text}` : line.text));
const readersOf = (root: ParentNode) =>
  [...root.querySelectorAll('pre[data-lines="readers"] [data-line]')].map((line) => line.textContent ?? '');

describe("Tabrika's site (an open tool, its captures in)", () => {
  const tabrika: OpenProject = tabrikaCaptured;

  it('opens on one h1, its headline, under an Announcement to its repository: "Open source", "MIT licence, on GitHub"', () => {
    const { main } = renderSite(tabrika);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const title = within(main).getByRole('heading', { level: 1, name: tabrika.headline });
    const news = within(heroOf(main)).getByRole('link', { name: /Open source.*MIT licence, on GitHub/ });
    expect(news).toHaveAttribute('href', 'https://github.com/spiceopenlab/tabrika');
    expect(news.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('holds its install command in a Code with copy, and its hero clip in a browser window showing its address', () => {
    const { main } = renderSite(tabrika);
    const hero = heroOf(main);
    expect(within(hero).getByRole('button', { name: /^Copy code: brew install/ })).toBeInTheDocument();
    expect(hero.querySelector('pre code')?.textContent).toBe(`$ ${tabrika.install}`);
    const frame = hero.querySelector('[data-kind="browser"]');
    expect(frame).not.toBeNull();
    expect(frame?.textContent).toContain('github.com/spiceopenlab/tabrika');
    const video = frame?.querySelector('video');
    expect(video?.getAttribute('src')).toBe('/media/tabrika/tabrika-hero.mp4');
    expect(video?.getAttribute('poster')).toBe('/media/tabrika/tabrika-hero-poster.webp');
    expect(video?.getAttribute('preload')).toBe('metadata');
    expect(video?.hasAttribute('autoplay')).toBe(false);
    expect(within(hero).getByRole('button', { name: 'Play video' })).toBeInTheDocument();
  });

  it('writes no autoplay on any clip, and a poster on each', () => {
    const { main } = renderSite(tabrika);
    const clips = [...main.querySelectorAll('video')];
    expect(clips.length).toBeGreaterThan(0);
    for (const clip of clips) {
      expect(clip.hasAttribute('autoplay')).toBe(false);
      expect(clip.getAttribute('poster')).toMatch(/^\/media\/tabrika\/tabrika-[a-z0-9-]+-poster\.webp$/);
    }
  });

  it("names its works-with tools in words, as one still strip", () => {
    const { main } = renderSite(tabrika);
    const strip = within(main).getByRole('list', { name: 'Tabrika works with' });
    expect(within(strip).getAllByRole('listitem').map((item) => item.textContent)).toEqual(tabrika.worksWith);
  });

  it('shows the Spotlight of its three items, every title and description, as tabs', () => {
    const { main } = renderSite(tabrika);
    const tabs = within(main).getByRole('tablist', { name: 'What Tabrika does' });
    const items = within(tabs).getAllByRole('tab');
    expect(items).toHaveLength(3);
    tabrika.spotlights.forEach((item, index) => {
      expect(items[index]?.textContent).toContain(item.title);
      expect(items[index]?.textContent).toContain(item.description);
    });
    // the clip of the first item, and the capture of the third, as the media it names
    expect(main.querySelector('[data-spotlight] video')?.getAttribute('src')).toBe('/media/tabrika/tabrika-tab.mp4');
    expect(readersOf(main.querySelector('[data-spotlight]') ?? main)).toEqual(
      printed((tabrika.spotlights[2]?.media as { terminal: TerminalCapture }).terminal),
    );
  });

  it('shows the bento of every feature, its title and its body, in the content\'s order, each under its icon', () => {
    const { main } = renderSite(tabrika);
    const tiles = within(section(main, 'features')).getAllByRole('listitem');
    expect(tiles).toHaveLength(tabrika.features.length);
    tabrika.features.forEach((feature: ProjectFeature, index) => {
      const tile = tiles[index];
      if (!tile) throw new Error(`no tile ${index + 1}`);
      expect(within(tile).getByRole('heading', { level: 3, name: feature.title })).toBeInTheDocument();
      expect(within(tile).getByText(feature.body)).toBeInTheDocument();
      expect(tile.querySelector('svg')).not.toBeNull();
    });
    // the first tile holds its still
    expect(within(tiles[0] as HTMLElement).getByRole('img', { name: /agents' tab group collapsed/ })).toBeInTheDocument();
  });

  it('shows its Terminal in a terminal window beside its steps, every line in order, and the run that made it', () => {
    const { main } = renderSite(tabrika);
    const how = section(main, 'how');
    expect(readersOf(how)).toEqual(printed(tabrika.terminal));
    expect(how.querySelector('[data-kind="terminal"]')).not.toBeNull();
    expect(within(how).getByRole('button', { name: /^Copy/ })).toBeInTheDocument();
    expect(within(how).getAllByRole('listitem').map((step) => step.textContent)).toEqual(tabrika.howItWorks);
    expect(how).toHaveTextContent('A real run of tabrika 0.6.4, on 16 December 2026.');
  });

  it('closes on a call with its install command in a Code with copy, its repository and its licence', () => {
    const { main } = renderSite(tabrika);
    const call = section(main, 'get');
    expect(within(call).getByRole('heading', { level: 2, name: 'Get Tabrika' })).toBeInTheDocument();
    expect(within(call).getByRole('button', { name: 'Copy Install' })).toBeInTheDocument();
    expect(call.querySelector('pre code')?.textContent).toBe(`$ ${tabrika.install}`);
    expect(within(call).getByRole('link', { name: 'Tabrika on GitHub' })).toHaveAttribute('href', tabrika.repository);
    expect(call).toHaveTextContent('MIT');
  });

  it('links from its header: its home, its three sections, the lab, and its repository', () => {
    const { header } = renderSite(tabrika);
    const links = hrefs(header);
    for (const href of ['/', '#features', '#how', '#get', `${LAB.origin}/`, tabrika.repository]) expect(links).toContain(href);
    expect(within(header).getByRole('link', { name: 'Features' })).toHaveAttribute('href', '#features');
    // "Get it" is the menu's third link and the bar's own call
    expect(within(header).getAllByRole('link', { name: 'Get it' }).map((link) => link.getAttribute('href'))).toEqual(['#get', '#get']);
    for (const other of ['pepper', 'thali']) expect(links.join(' ')).not.toContain(other);
  });

  it("leaves a Spotlight item out when its file is not in the media list, and shows the other two", () => {
    here.media = FIXTURE_MEDIA.filter((entry) => entry.id !== 'tabrika-tab');
    const { main } = renderSite(tabrika);
    const tabs = within(main).getAllByRole('tab');
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      expect.stringContaining('Out of your way'),
      expect.stringContaining('Many agents at once'),
    ]);
    expect(within(main).queryByText('In its own tab')).toBeNull();
    expect(within(main).queryByText(tabrika.spotlights[0]?.description ?? '')).toBeNull();
    // no empty box in its place: every panel holds its media
    for (const panel of main.querySelectorAll('[data-spotlight-layer]')) expect(panel.childElementCount).toBeGreaterThan(0);
  });

  it('draws no hero window while its hero clip is not in the media list, and keeps its words and its headline', () => {
    here.media = FIXTURE_MEDIA.filter((entry) => entry.id !== 'tabrika-hero');
    const { main } = renderSite(tabrika);
    const hero = heroOf(main);
    expect(within(hero).getByRole('heading', { level: 1, name: tabrika.headline })).toBeInTheDocument();
    expect(hero.querySelector('[data-kind]')).toBeNull();
    expect(hero.querySelector('video')).toBeNull();
  });
});

describe.each([
  ['Pepper', pepper],
  ['Thali', thali],
])('%s\'s site (a coming-soon tool)', (_name, project) => {
  it('reads "Coming soon", and links no repository of its own', () => {
    const { main, header } = renderSite(project);
    expect(within(heroOf(main)).getByText('Coming soon')).toBeInTheDocument();
    expect(within(section(main, 'get')).getByRole('heading', { level: 2, name: 'Coming soon' })).toBeInTheDocument();
    for (const href of [...hrefs(main), ...hrefs(header)])
      expect(href).not.toMatch(new RegExp(`github\\.com/spiceopenlab/${project.slug}`, 'i'));
  });

  it('names no licence and holds no install command: no Code, no Copy, no "Get it" install', () => {
    const { main, header } = renderSite(project);
    for (const part of [main, header]) {
      expect(within(part).queryByText(/\blicen[cs]e\b/i)).toBeNull();
      expect(within(part).queryByText(/\bMIT\b|Apache|GPL/)).toBeNull();
      expect(within(part).queryByRole('button', { name: /^Copy/ })).toBeNull();
      expect(part.querySelector('[data-prompt]:not([data-line] *)')).toBeNull();
    }
    expect(within(header).queryByRole('link', { name: 'GitHub' })).toBeNull();
    expect(within(heroOf(main)).queryByRole('button', { name: /^Copy/ })).toBeNull();
  });

  it("leads its hero to its features and to the other tools, and its call to the lab's GitHub, once", () => {
    const { main, header } = renderSite(project);
    const hero = heroOf(main);
    expect(within(hero).getByRole('link', { name: 'See it work' })).toHaveAttribute('href', '#features');
    expect(within(hero).getByRole('link', { name: 'See the other tools' })).toHaveAttribute('href', `${LAB.origin}/`);
    expect(within(hero).getByRole('link', { name: /Follow the lab on GitHub/ })).toHaveAttribute('href', LAB.next.follow.href);
    expect(LAB.next.follow.href).toBe('https://github.com/spiceopenlab');
    const call = section(main, 'get');
    expect(hrefs(call)).toEqual(['https://github.com/spiceopenlab']);
    expect(within(header).getByRole('link', { name: 'Follow the lab' })).toHaveAttribute('href', 'https://github.com/spiceopenlab');
  });
});

describe("Pepper's site with its media recorded (a coming-soon tool)", () => {
  it('shows the line above its terminal: a real run of the version SPICE used that day, which readers can run once Pepper opens', () => {
    const { main } = renderSite(pepperCaptured);
    const how = section(main, 'how');
    expect(how).toHaveTextContent('A real run of pepper 0.9.1, on 16 December 2026: the version SPICE used that day.');
    expect(how).toHaveTextContent('You can run it yourself once Pepper opens.');
    expect(within(how).queryByRole('button', { name: /^Copy/ })).toBeNull();
    expect(readersOf(how)).toEqual(printed(pepperCaptured.terminal as TerminalCapture));
  });

  it("opens on a mesh and shows its clip, its three stills as a Spotlight that follows the scroll, and no install command", () => {
    const { main } = renderSite(pepperCaptured);
    expect(main.querySelector('[data-pattern="mesh"]')).not.toBeNull();
    expect(main.querySelector('[data-spotlight]')?.getAttribute('data-mode')).toBe('scroll');
    expect(heroOf(main).querySelector('video')?.getAttribute('poster')).toBe('/media/pepper/pepper-hero-poster.webp');
    expect(heroOf(main).querySelector('[data-kind="browser"]')?.textContent).toContain('localhost');
    // the Spotlight keeps each item's still mounted, the inactive ones out of the accessibility tree
    const spotlight = main.querySelector<HTMLElement>('[data-spotlight]') as HTMLElement;
    expect(within(spotlight).getAllByRole('img', { hidden: true }).map((image) => image.getAttribute('src'))).toEqual([
      '/media/pepper/pepper-page.webp',
      '/media/pepper/pepper-share.webp',
      '/media/pepper/pepper-app.webp',
    ]);
  });
});

describe("Pepper's site while its media are pending", () => {
  it('draws no ScreenFrame, no Spotlight and no Terminal, and keeps its words and its bento', () => {
    const { main } = renderSite(pepperPending);
    expect(main.querySelector('[data-kind]')).toBeNull();
    expect(main.querySelector('[data-spotlight]')).toBeNull();
    expect(within(main).queryByRole('tablist')).toBeNull();
    expect(main.querySelector('video, [data-line], [data-picture]')).toBeNull();
    expect(within(main).getByRole('heading', { level: 1, name: pepperPending.headline })).toBeInTheDocument();
    expect(within(main).getByText(pepperPending.summary)).toBeInTheDocument();
    const tiles = within(section(main, 'features')).getAllByRole('listitem');
    expect(tiles.map((tile) => within(tile).getByRole('heading', { level: 3 }).textContent)).toEqual(
      pepperPending.features.map((feature) => feature.title),
    );
    expect(within(section(main, 'how')).getAllByRole('listitem').map((step) => step.textContent)).toEqual(pepperPending.howItWorks);
  });

  it('keeps its call, its header and no line about a run', () => {
    const { main, header } = renderSite(pepperPending);
    expect(main).not.toHaveTextContent('A real run of');
    expect(within(section(main, 'get')).getByRole('link', { name: LAB.next.follow.label })).toHaveAttribute('href', LAB.next.follow.href);
    expect(hrefs(header)).toEqual(expect.arrayContaining(['#features', '#how', '#get']));
  });
});

describe('the line about a real run', () => {
  it.each(PROJECTS.map((project) => [project.name, project] as const))(
    '%s: names the tool, its version and the day, or the site shows no run at all',
    (_name, project) => {
      const { main } = renderSite(project);
      const text = main.textContent ?? '';
      if (project.terminal && project.terminal.capturedWith !== '')
        expect(text).toMatch(/A real run of \S+ \d+\.\d+\.\d+\S*, on \d{1,2} [A-Z][a-z]+ \d{4}/);
      else expect(text).not.toContain('A real run of');
      for (const run of text.match(/A real run of[^.]*/g) ?? []) expect(run).not.toMatch(/of , on|on —/);
    },
  );
});

describe("the header's links", () => {
  it.each(PROJECTS.map((project) => [project.name, project] as const))(
    "%s: its sections are #features, #how and #get on its home page, and /#features, /#how and /#get anywhere else",
    (_name, project) => {
      const sections = ['features', 'how', 'get'];
      const { header } = renderSite(project);
      const on = hrefs(header);
      for (const id of sections) expect(on).toContain(`#${id}`);
      for (const id of sections) expect(on).not.toContain(`/#${id}`);
    },
  );

  it.each(PROJECTS.map((project) => [project.name, project] as const))('%s: on its not-found page they lead home first', (_name, project) => {
    here.pathname = '/missing/';
    const { header } = renderSite(project);
    const links = hrefs(header);
    for (const id of ['features', 'how', 'get']) {
      expect(links).toContain(`/#${id}`);
      expect(links).not.toContain(`#${id}`);
    }
    // the lab stays an absolute address, and the mark and name still lead home
    expect(links).toContain(`${LAB.origin}/`);
    expect(within(header).getByRole('link', { name: project.name })).toHaveAttribute('href', '/');
    expect(within(header).getByRole('link', { name: project.name })).not.toHaveAttribute('aria-current');
  });
});

describe("Thali's site", () => {
  it('shows its examples as its own parts, rendered live: no clip, no still and no file of the media list', () => {
    const { main } = renderSite(thali);
    expect(main.querySelector('video, img[src^="/media/"]')).toBeNull();
    expect(heroOf(main).querySelector('[data-kind="app"]')).not.toBeNull();
    expect(within(heroOf(main)).getByText('Team')).toBeInTheDocument();
    // tokens: the same card in the four themes; modes: light and dark
    const spotlight = main.querySelector<HTMLElement>('[data-spotlight]');
    expect(spotlight?.querySelectorAll('[data-sp-theme]:not([data-sp-portal])').length).toBeGreaterThanOrEqual(6);
    expect(within(spotlight as HTMLElement).getAllByText('Team').length).toBeGreaterThanOrEqual(6);
  });

  it('gives its live parts a box of their own height, whole and never faded; a recorded clip keeps its 16:10 box and its fade', () => {
    const boxOf = (frame: Element | null) => frame?.querySelector<HTMLElement>('[data-part="media"]');
    const live = heroOf(renderSite(thali).main).querySelector('[data-kind="app"]');
    expect(boxOf(live)).toBeInstanceOf(HTMLElement);
    expect(boxOf(live)?.style.aspectRatio).toBe('');
    // a run of two lines has a window of two lines, never a mostly empty 16:10 one
    expect(boxOf(document.querySelector('#how [data-kind="terminal"]'))?.style.aspectRatio).toBe('');
    // the tabs sit at the card's foot, where a fade would hide them while they still take clicks and focus
    expect(live?.getAttribute('data-fade')).not.toBe('bottom');
    cleanup();
    const clip = heroOf(renderSite(tabrikaCaptured).main).querySelector('[data-kind="browser"]');
    // 16:10, however the DOM writes it ("1.6", "1.6 / 1")
    const [wide = 0, tall = 1] = (boxOf(clip)?.style.aspectRatio ?? '').split('/').map(Number);
    expect(wide / tall).toBeCloseTo(1.6);
    expect(clip?.getAttribute('data-fade')).toBe('bottom');
  });

  it("gives a Spotlight of live parts and terminals its media's height, and one with a recorded file 16:10", () => {
    expect(boxRatio((thali.spotlights ?? []).map(({ media }) => media))).toBe('auto');
    expect(boxRatio((tabrikaCaptured.spotlights ?? []).map(({ media }) => media))).toBe(1.6);
    expect(boxRatio([{ kind: 'live' }, { kind: 'file' }])).toBe(1.6);
  });

  it('draws its "Checked as you write" capture and its How it works run, each as a terminal of its own', () => {
    const { main } = renderSite(thali);
    const check = thali.spotlights?.find((item) => item.id === 'checked-as-you-write');
    expect(check?.media.kind).toBe('terminal');
    const lines = readersOf(main.querySelector('[data-spotlight]') ?? main);
    expect(lines).toEqual(printed((check?.media as { terminal: TerminalCapture }).terminal));
    expect(readersOf(section(main, 'how'))).toEqual(printed(thali.terminal as TerminalCapture));
    expect(lines).not.toEqual(readersOf(section(main, 'how')));
  });

  it('lists the tabs Thali, Salt, Pepper and Tabrika in that order, Thali selected at first, its card in Thali\'s scope', () => {
    const { main } = renderSite(thali);
    const tabs = within(heroOf(main)).getByRole('tablist', { name: 'Theme of the card' });
    const items = within(tabs).getAllByRole('tab');
    expect(items.map((tab) => tab.textContent)).toEqual(['Thali', 'Salt', 'Pepper', 'Tabrika']);
    expect(items.map((tab) => tab.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false', 'false']);
    const card = within(heroOf(main)).getByText('Team').closest('[data-sp-theme]');
    expect(card?.getAttribute('data-sp-theme')).toBe('thali');
  });

  it('sets the live card\'s scope to Pepper when the reader picks the tab "Pepper", and back to Thali on "Thali"', async () => {
    const user = userEvent.setup();
    const { main } = renderSite(thali);
    const hero = heroOf(main);
    const scope = () => within(hero).getByText('Team').closest('[data-sp-theme]')?.getAttribute('data-sp-theme');
    await user.click(within(hero).getByRole('tab', { name: 'Pepper' }));
    expect(within(hero).getByRole('tab', { name: 'Pepper' })).toHaveAttribute('aria-selected', 'true');
    expect(within(hero).getByRole('tab', { name: 'Thali' })).toHaveAttribute('aria-selected', 'false');
    expect(scope()).toBe('pepper');
    await user.click(within(hero).getByRole('tab', { name: 'Tabrika' }));
    expect(scope()).toBe('tabrika');
    await user.click(within(hero).getByRole('tab', { name: 'Thali' }));
    expect(scope()).toBe('thali');
  });

  it('reads "thali" for the card\'s scope on the server, before any tab is picked', () => {
    const html = renderToString(<ThaliLive />);
    const card = new DOMParser().parseFromString(html, 'text/html');
    expect(card.querySelectorAll('[data-sp-theme]:not([data-sp-portal])')).toHaveLength(1);
    expect(card.querySelector('[data-sp-theme]')?.getAttribute('data-sp-theme')).toBe('thali');
    expect(card.body.textContent).toContain('Team');
  });
});

describe.each(PROJECTS.map((project) => [project.name, project] as const))("%s's site holds every field its old project page drew", (_name, project) => {
  it('has its name, one line, summary, audience, features, steps, builtBy and status in its text', () => {
    renderSite(project);
    const text = (document.body.textContent ?? '').replace(/\s+/g, ' ');
    const status = project.status === 'open' ? 'Open source' : 'Coming soon';
    for (const words of [
      project.name,
      project.oneLine,
      project.summary,
      project.audience,
      project.builtBy,
      status,
      ...project.features.flatMap((feature) => [feature.title, feature.body]),
      ...project.howItWorks,
    ])
      expect(text, words).toContain(words);
  });
});
