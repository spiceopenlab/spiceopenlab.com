import { render, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import NotFound from '../app/not-found';
import { SiteTheme } from '../app/theme';
import { PROJECTS } from '../content/projects';

/** The export's links end in a slash (`trailingSlash: true` in next.config.mjs); Next reads it from this flag. */
beforeAll(() => {
  vi.stubEnv('__NEXT_TRAILING_SLASH', 'true');
});

afterAll(() => {
  vi.unstubAllEnvs();
});

describe('the not-found page', () => {
  it('says the page does not exist, and leads home and to each project', () => {
    const { container } = render(
      <SiteTheme>
        <NotFound />
      </SiteTheme>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'This page does not exist' })).toBeInTheDocument();
    expect([...container.querySelectorAll('a[href]')].map((link) => link.getAttribute('href'))).toContain('/');
    const projects = screen.getByRole('navigation', { name: 'Projects' });
    for (const project of PROJECTS)
      expect(within(projects).getByRole('link', { name: project.name })).toHaveAttribute('href', `/${project.slug}/`);
  });
});
