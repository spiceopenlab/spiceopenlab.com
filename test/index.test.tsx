import { render, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import IndexPage from '../app/page';
import { SiteTheme } from '../app/theme';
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
    expect(PROJECTS.every((project) => project.status === 'coming-soon')).toBe(true);
    renderIndex();
    const cards = within(screen.getByRole('region', { name: 'Projects' })).getAllByRole('listitem');
    expect(cards).toHaveLength(3);
    const links = cards.map((card) => within(card).getByRole('link'));
    expect(links.map((link) => link.textContent)).toEqual(['Pepper', 'Tabrika', 'Design system']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/pepper/', '/tabrika/', '/design-system/']);
  });

  it('tags each card "Coming soon"', () => {
    renderIndex();
    const cards = within(screen.getByRole('region', { name: 'Projects' })).getAllByRole('listitem');
    for (const card of cards) expect(within(card).getByText('Coming soon')).toBeInTheDocument();
  });

  it('names the lab in its hero and has the section "About the lab"', () => {
    renderIndex();
    expect(screen.getByRole('heading', { level: 1, name: 'SPICE Open Lab' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'About the lab' })).toHaveAttribute('id', 'about');
  });

  it('ends with the next step: the code is private until it is ready, and the lab on GitHub', () => {
    renderIndex();
    const next = screen.getByRole('region', { name: 'What’s next' });
    expect(within(next).getByText('The code is private until it is ready.')).toBeInTheDocument();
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
