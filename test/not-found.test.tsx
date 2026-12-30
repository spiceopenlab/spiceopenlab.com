import { render, screen, within } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import NotFound from '../app/not-found';
import { SiteShell } from '../components/site-shell';
import { PROJECTS } from '../content/projects';
import { SITES } from '../content/sites';

/** The export's links end in a slash (`trailingSlash: true` in next.config.mjs); Next reads it from this flag. */
beforeAll(() => {
  vi.stubEnv('__NEXT_TRAILING_SLASH', 'true');
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe('the not-found page', () => {
  it('says the page does not exist, and leads home and to each project', () => {
    render(
      <SiteShell site={SITES.www}>
        <NotFound />
      </SiteShell>,
    );
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: 'This page does not exist' })).toBeInTheDocument();
    expect([...main.querySelectorAll('a[href]')].map((link) => link.getAttribute('href'))).toContain('/');
    const projects = within(main).getByRole('navigation', { name: 'Projects' });
    for (const project of PROJECTS)
      expect(within(projects).getByRole('link', { name: project.name })).toHaveAttribute('href', `/${project.slug}/`);
  });
});

describe("a tool host's not-found page", () => {
  afterEach(() => {
    vi.stubEnv('SITE', undefined);
  });

  it.each(['pepper', 'tabrika', 'thali'] as const)('%s: says the page is not here, and leads to its own home and to the lab, no other tool', (slug) => {
    vi.stubEnv('SITE', slug);
    render(
      <SiteShell site={SITES[slug]}>
        <NotFound />
      </SiteShell>,
    );
    const main = screen.getByRole('main');
    expect(within(main).getByRole('heading', { level: 1, name: 'This page is not here' })).toBeInTheDocument();
    const hrefs = [...main.querySelectorAll('a[href]')].map((link) => link.getAttribute('href'));
    expect(hrefs).toContain('/');
    expect(hrefs).toContain('https://www.spiceopenlab.com/');
    for (const other of PROJECTS.filter((project) => project.slug !== slug)) expect(hrefs.join(' ')).not.toContain(other.slug);
  });
});
