import { avatarInitials } from '@spiceopenlab/ui/avatar';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SiteTheme, THEME_NOTE } from '../app/theme';
import { ProjectCard } from '../components/project-card';
import { ProjectPage } from '../components/project-page';
import { SiteShell } from '../components/site-shell';
import type { ComingSoonProject, Project } from '../content/project';
import { PROJECTS } from '../content/projects';
import { SITES } from '../content/sites';
import { example } from './fixtures/site/projects/example';

/** A project's page as www draws it: through the shell, as the layout does, its header and footer around the one `main`. */
function renderPage(project: Project) {
  render(
    <SiteShell site={SITES.www}>
      <ProjectPage project={project} />
    </SiteShell>,
  );
  // what the page itself holds: the shell's header and footer are read by their own tests
  return { container: screen.getByRole('main') };
}

/** The hero: the section that holds the page's one h1. */
function hero(name: string) {
  const section = screen.getByRole('heading', { level: 1, name }).closest('section');
  if (!section) throw new Error('the title is in no section');
  return section;
}

const comingSoon = PROJECTS.filter((project): project is ComingSoonProject => project.status === 'coming-soon');

describe('a coming-soon project page', () => {
  it.each(comingSoon.map((project) => [project.name, project] as const))('%s shows "Coming soon" beside its title', (name, project) => {
    renderPage(project);
    expect(within(hero(name)).getByText('Coming soon')).toBeInTheDocument();
    expect(within(hero(name)).getByText(project.oneLine)).toBeInTheDocument();
    expect(within(hero(name)).getByText(project.audience)).toBeInTheDocument();
  });

  it.each(comingSoon.map((project) => [project.name, project] as const))(
    '%s gives the next step: the code is private, the lab on GitHub and SPICE',
    (_name, project) => {
      renderPage(project);
      const next = screen.getByRole('region', { name: 'What’s next' });
      expect(within(next).getByText('The code is private until it is ready.')).toBeInTheDocument();
      expect(within(next).getByRole('link', { name: /Follow SPICE Open Lab on GitHub/ })).toHaveAttribute(
        'href',
        'https://github.com/spiceopenlab',
      );
      expect(within(next).getByRole('link', { name: /^SPICE/ })).toHaveAttribute('href', 'https://spice-finance.com');
    },
  );

  it.each(comingSoon.map((project) => [project.name, project] as const))(
    '%s has no repository link, no licence and no install command',
    (_name, project) => {
      const { container } = renderPage(project);
      const hrefs = [...container.querySelectorAll('a[href]')].map((link) => link.getAttribute('href') ?? '');
      for (const href of hrefs) expect(href).not.toMatch(/github\.com\/spiceopenlab\/./i);
      expect(container.textContent).not.toMatch(/licen[cs]e/i);
      expect(container.textContent).not.toMatch(/npm install|pnpm add|npx /);
      expect(container.querySelectorAll('code, pre')).toHaveLength(0);
      expect(screen.queryByRole('region', { name: 'Get started' })).toBeNull();
    },
  );

  it('shows the kit specimens and the theme line on Thali\'s page only', () => {
    const design = PROJECTS.find((project) => project.slug === 'thali');
    if (!design) throw new Error('no Thali entry');
    renderPage(design);
    const specimens = screen.getByRole('region', { name: 'A look at the parts' });
    for (const part of ['Button', 'Tag', 'Badge', 'Stat', 'Meter'])
      expect(within(specimens).getByRole('heading', { level: 3, name: part })).toBeInTheDocument();
    expect(within(specimens).getByText(THEME_NOTE)).toBeInTheDocument();
  });

  it('shows no specimens on another project page', () => {
    renderPage(comingSoon[0] as Project);
    expect(screen.queryByRole('region', { name: 'A look at the parts' })).toBeNull();
  });
});

describe('a project page\'s theme', () => {
  it.each(['pepper', 'tabrika', 'thali'])('%s: the page wears its own theme, and its hero shows its logo and no example session', (slug) => {
    const project = PROJECTS.find((entry) => entry.slug === slug);
    if (!project) throw new Error(`no project ${slug}`);
    renderPage(project);
    const scope = hero(project.name).closest('[data-sp-theme]');
    expect(scope?.getAttribute('data-sp-theme')).toBe(slug);
    expect(scope?.contains(screen.getByRole('region', { name: 'What it does' }))).toBe(true);
    expect(hero(project.name).querySelector('[data-avatar] img')?.getAttribute('src')).toBe(`/projects/${slug}.svg`);
    expect(screen.queryByRole('log')).toBeNull();
  });
});

describe('an open project page', () => {
  it('shows its repository, its licence and its install command, and no "Coming soon"', async () => {
    const { container } = renderPage(example);
    const start = screen.getByRole('region', { name: 'Get started' });
    expect(within(start).getByRole('link', { name: /Example project on GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/spiceopenlab/example',
    );
    expect(within(start).getByText(/Apache-2\.0/)).toBeInTheDocument();
    await screen.findAllByText(/npm install @spiceopenlab\/example/);
    expect(within(hero('Example project')).getByText('Open source')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Coming soon/);
    expect(screen.queryByText('The code is private until it is ready.')).toBeNull();
  });
});

describe('Tabrika, open', () => {
  it('links its public repository, names MIT and gives its install command, with no "Coming soon"', async () => {
    const tabrika = PROJECTS.find((project) => project.slug === 'tabrika');
    if (!tabrika) throw new Error('no Tabrika');
    const { container } = renderPage(tabrika);
    const start = screen.getByRole('region', { name: 'Get started' });
    expect(within(start).getByRole('link', { name: /Tabrika on GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/spiceopenlab/tabrika',
    );
    expect(within(start).getByText('Licence: MIT')).toBeInTheDocument();
    await screen.findAllByText(/brew install git node pnpm agent-browser && npx tabrika install chrome/);
    expect(within(hero('Tabrika')).getByText('Open source')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/Coming soon/);
    expect(container.textContent).not.toMatch(/git clone/);
  });
});

describe('a project with no mark', () => {
  const initials = avatarInitials(example.name);

  it('draws the initials in the kit Avatar on its card', () => {
    const { container } = render(
      <SiteTheme>
        <ul>
          <ProjectCard project={example} />
        </ul>
      </SiteTheme>,
    );
    const avatar = container.querySelector('[data-avatar]');
    expect(avatar).toHaveAttribute('data-state', 'initials');
    expect(avatar?.textContent).toBe(initials);
  });

  it('draws the initials in the kit Avatar in its hero', () => {
    renderPage(example);
    const avatar = hero('Example project').querySelector('[data-avatar]');
    expect(avatar).toHaveAttribute('data-state', 'initials');
    expect(avatar?.textContent).toBe(initials);
  });
});

describe('what a project does', () => {
  it.each(PROJECTS.map((project) => [project.name, project] as const))('%s opens with its summary, before its features', (_name, project) => {
    renderPage(project);
    const region = screen.getByRole('region', { name: 'What it does' });
    const summary = within(region).getByText(project.summary);
    const first = within(region).getByRole('heading', { level: 3, name: project.features[0]?.title ?? '' });
    expect(summary.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
