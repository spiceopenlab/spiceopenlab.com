import { render, screen, within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import IndexPage from '../app/page';
import { SiteShell } from '../components/site-shell';
import { LAB } from '../content/lab';
import { PROJECTS } from '../content/projects';
import { SITES } from '../content/sites';

/** The export's links end in a slash (`trailingSlash: true` in next.config.mjs); Next reads it from this flag. */
beforeAll(() => {
  vi.stubEnv('__NEXT_TRAILING_SLASH', 'true');
});

afterAll(() => {
  vi.unstubAllEnvs();
});

/** The index as www draws it: through the shell, as the layout does, its header and footer around the one `main`. */
function renderIndex() {
  render(
    <SiteShell site={SITES.www}>
      <IndexPage />
    </SiteShell>,
  );
  // what the page itself holds: the shell's header and footer are read by their own tests
  return { container: screen.getByRole('main') };
}

describe('the index', () => {
  it('lists the three projects in order, each a card linking to its page', () => {
    expect(PROJECTS.map((project) => project.status)).toEqual(['coming-soon', 'open', 'coming-soon']);
    renderIndex();
    const cards = within(screen.getByRole('region', { name: LAB.projects.title })).getAllByRole('listitem');
    expect(cards).toHaveLength(3);
    const links = cards.map((card) => within(card).getByRole('link'));
    expect(links.map((link) => link.textContent)).toEqual(['Pepper', 'Tabrika', 'Thali']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/pepper/', '/tabrika/', '/thali/']);
  });

  it('draws each card in its project\'s own theme, with its logo', () => {
    renderIndex();
    const cards = within(screen.getByRole('region', { name: LAB.projects.title })).getAllByRole('listitem');
    expect(cards.map((card) => card.querySelector('[data-sp-theme]')?.getAttribute('data-sp-theme'))).toEqual([
      'pepper',
      'tabrika',
      'thali',
    ]);
    expect(cards.map((card) => card.querySelector('[data-avatar] img')?.getAttribute('src'))).toEqual([
      '/projects/pepper.svg',
      '/projects/tabrika.svg',
      '/projects/thali.svg',
    ]);
  });

  it('tags Tabrika "Open source" and the other two "Coming soon"', () => {
    renderIndex();
    const cards = within(screen.getByRole('region', { name: LAB.projects.title })).getAllByRole('listitem');
    const [pepper, tabrika, kit] = cards;
    if (!pepper || !tabrika || !kit) throw new Error('three cards expected');
    expect(within(tabrika).getByText('Open source')).toBeInTheDocument();
    expect(within(tabrika).queryByText('Coming soon')).toBeNull();
    for (const card of [pepper, kit]) expect(within(card).getByText('Coming soon')).toBeInTheDocument();
  });

  it('opens on the lab title, its two actions and no example session', () => {
    renderIndex();
    const title = screen.getByRole('heading', { level: 1, name: 'The AI team’s tools, in the open' });
    const hero = title.closest('section');
    if (!hero) throw new Error('no hero');
    expect(within(hero).getByRole('link', { name: LAB.actions.projects.label })).toHaveAttribute('href', LAB.actions.projects.href);
    expect(within(hero).getByRole('link', { name: LAB.actions.github.label })).toHaveAttribute('href', LAB.actions.github.href);
    expect(screen.queryByRole('log')).toBeNull();
  });

  it('has the sections "How we work" and "About the lab"', () => {
    renderIndex();
    expect(screen.getByRole('region', { name: 'How we work' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'About the lab' })).toHaveAttribute('id', 'about');
  });

  it('ends with the next step: each open project links its code from its page, and the lab on GitHub', () => {
    renderIndex();
    const next = screen.getByRole('region', { name: 'What’s next' });
    expect(within(next).getByText('Each open project links its code from its own page.')).toBeInTheDocument();
    expect(within(next).getByRole('link', { name: /Follow SPICE Open Lab on GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/spiceopenlab',
    );
  });

  it('links to no repository and to no package registry', () => {
    const { container } = renderIndex();
    const hrefs = [...container.querySelectorAll('a[href]')].map((link) => link.getAttribute('href') ?? '');
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(href).not.toMatch(/github\.com\/spiceopenlab\/./i);
      expect(href).not.toMatch(/npmjs\.com/i);
    }
  });
});

describe('the index through the shell', () => {
  it('sits in one main region between the lab\'s header and its footer', () => {
    renderIndex();
    expect(screen.getAllByRole('main')).toHaveLength(1);
    const header = screen.getByRole('banner');
    expect(within(header).getByRole('link', { name: LAB.name })).toHaveAttribute('href', '/');
    for (const project of PROJECTS)
      expect(within(header).getAllByRole('link', { name: project.name })[0]).toHaveAttribute('href', `/${project.slug}/`);
    expect(within(screen.getByRole('contentinfo')).getByText(LAB.footer.tagline)).toBeInTheDocument();
  });
});

describe("a tool host's index", () => {
  afterEach(() => {
    vi.stubEnv('SITE', undefined);
  });

  it.each(PROJECTS.map((project) => [project.name, project.slug] as const))(
    "%s: is that tool's own site, its h1 its headline, with a header that leads to its own sections and the lab and to no other tool",
    (name, slug) => {
      vi.stubEnv('SITE', slug);
      const site = SITES[slug as 'pepper' | 'tabrika' | 'thali'];
      render(
        <SiteShell site={site}>
          <IndexPage />
        </SiteShell>,
      );
      expect(screen.getAllByRole('main')).toHaveLength(1);
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 1, name: site.project.headline })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 1, name })).toBeNull();
      const header = screen.getByRole('banner');
      expect(within(header).getByRole('link', { name })).toHaveAttribute('href', '/');
      const hrefs = [...header.querySelectorAll('a[href]')].map((link) => link.getAttribute('href') ?? '');
      for (const href of ['#features', '#how', '#get', `${LAB.origin}/`]) expect(hrefs).toContain(href);
      for (const other of PROJECTS.filter((project) => project.slug !== slug)) {
        expect(hrefs.join(' ')).not.toContain(other.slug);
        expect(within(header).queryByRole('link', { name: other.name })).toBeNull();
      }
      // the sections its header leads to are on the page
      const main = screen.getByRole('main');
      for (const id of ['features', 'how', 'get']) expect(main.querySelector(`#${id}`), `#${id}`).not.toBeNull();
      // no other tool's site is drawn: the lab's cards are www's
      expect(screen.queryByRole('region', { name: LAB.projects.title })).toBeNull();
    },
  );

  it.each(PROJECTS.map((project) => [project.name, project.slug] as const))(
    '%s: names its repository once it is open, and no repository of its own before',
    (_name, slug) => {
      vi.stubEnv('SITE', slug);
      const site = SITES[slug as 'pepper' | 'tabrika' | 'thali'];
      render(
        <SiteShell site={site}>
          <IndexPage />
        </SiteShell>,
      );
      const own = [...screen.getByRole('main').querySelectorAll('a[href]'), ...screen.getByRole('banner').querySelectorAll('a[href]')]
        .map((link) => link.getAttribute('href') ?? '')
        .filter((href) => /github\.com\/spiceopenlab\/./i.test(href));
      if (site.project.status === 'open') expect(own).toContain(site.project.repository);
      else expect(own).toEqual([]);
    },
  );
});
