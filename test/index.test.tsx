import { render, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import IndexPage from '../app/page';
import { SiteTheme } from '../app/theme';
import { LAB } from '../content/lab';
import { PROJECTS } from '../content/projects';

/** The export's links end in a slash (`trailingSlash: true` in next.config.mjs); Next reads it from this flag. */
beforeAll(() => {
  vi.stubEnv('__NEXT_TRAILING_SLASH', 'true');
});

afterAll(() => {
  vi.unstubAllEnvs();
});

function renderIndex() {
  return render(
    <SiteTheme>
      <IndexPage />
    </SiteTheme>,
  );
}

describe('the index', () => {
  it('lists the three projects in order, each a card linking to its page', () => {
    expect(PROJECTS.map((project) => project.status)).toEqual(['coming-soon', 'open', 'coming-soon']);
    renderIndex();
    const cards = within(screen.getByRole('region', { name: LAB.projects.title })).getAllByRole('listitem');
    expect(cards).toHaveLength(3);
    const links = cards.map((card) => within(card).getByRole('link'));
    expect(links.map((link) => link.textContent)).toEqual(['Pepper', 'Tabrika', 'Design system']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/pepper/', '/tabrika/', '/design-system/']);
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

  it('shows an agent at work beside the title: two messages, the example mark and the three tools, each done', () => {
    renderIndex();
    expect(screen.getByRole('heading', { level: 1, name: 'The AI team’s tools, in the open' })).toBeInTheDocument();
    const log = screen.getByRole('log', { name: 'An example agent session' });
    expect(within(log).getByText('You')).toBeInTheDocument();
    expect(within(log).getByText('Agent')).toBeInTheDocument();
    expect(within(log).getByRole('button', { name: /Example session/ })).toBeInTheDocument();
    const calls = ['Tabrika: open screen', 'Design kit: check UI', 'Pepper: publish spec'];
    for (const name of calls) expect(within(log).getByText(name)).toBeInTheDocument();
    expect(within(log).getAllByText('Done')).toHaveLength(3);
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
