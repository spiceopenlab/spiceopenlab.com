// axe-core over each tool's site in the shell, as the layout draws it: no violation, one h1, one main, and heading levels that
// never skip. jsdom has no layout, so the colour-contrast rule (which reads painted colours) is off here; the kit's own tests
// check contrast per theme and mode.
import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SiteShell } from '../components/site-shell';
import { ToolSite } from '../components/tool-site/tool-site';
import type { MediaEntry } from '../content/media';
import type { Project } from '../content/project';
import { PROJECTS } from '../content/projects';
import { SITES, type ToolKey } from '../content/sites';
import { FIXTURE_MEDIA } from './fixtures/site/media';
import { pepperCaptured, pepperPending, tabrikaCaptured } from './fixtures/site/projects/captured';

const here = vi.hoisted(() => ({ media: [] as readonly MediaEntry[] }));

// the stand-in media list: the clips and stills a recorded site draws
vi.mock('../content/media', async (original) => {
  const actual = await original<typeof import('../content/media')>();
  return {
    ...actual,
    mediaOf: (tool: string, media: readonly MediaEntry[] = here.media) => actual.mediaOf(tool, media),
    mediaById: (id: string, media: readonly MediaEntry[] = here.media) => actual.mediaById(id, media),
  };
});

// axe's icon-ligature check measures text on a canvas, which jsdom lacks: a context that measures every character alike finds
// no ligature, so no text is taken for an icon
beforeAll(() => {
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    writable: true,
    value(this: HTMLCanvasElement) {
      return { canvas: this, font: '', measureText: () => ({ width: 10 }), fillText() {}, clearRect() {}, getImageData: () => ({ data: [] }) };
    },
  });
});

beforeEach(() => {
  here.media = FIXTURE_MEDIA;
});

/** A tool's site through the shell, as its host draws it. */
function renderSite(project: Project) {
  render(
    <SiteShell site={{ ...SITES[project.slug as ToolKey], project }}>
      <ToolSite project={project} />
    </SiteShell>,
  );
  return document.body;
}

/** The levels of every heading, in document order, the hidden ones (a Spotlight's inactive panels) left out. */
function headingLevels(root: HTMLElement): number[] {
  return [...root.querySelectorAll<HTMLElement>('h1, h2, h3, h4, h5, h6, [role="heading"]')]
    .filter((heading) => !heading.closest('[aria-hidden="true"], [hidden], [inert]'))
    .map((heading) => Number(heading.getAttribute('aria-level') ?? heading.tagName.slice(1)));
}

const SITES_DRAWN: [string, Project][] = [
  ...PROJECTS.map((project): [string, Project] => [`${project.name}'s site`, project]),
  ['Tabrika with its captures in', tabrikaCaptured],
  ['Pepper with its media recorded', pepperCaptured],
  ['Pepper with its media pending', pepperPending],
];

describe.each(SITES_DRAWN)('%s, through the shell', (_name, project) => {
  it('has no axe violation (colour contrast aside, as jsdom has no layout)', async () => {
    const body = renderSite(project);
    const { violations } = await axe.run(body, { rules: { 'color-contrast': { enabled: false } } });
    expect(
      violations.map((violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`),
    ).toEqual([]);
  });

  it('has one h1 and one main region', () => {
    renderSite(project);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getAllByRole('banner')).toHaveLength(1);
    expect(screen.getAllByRole('contentinfo')).toHaveLength(1);
  });

  it('never skips a heading level: the first is the h1, and each next is at most one deeper than the one before', () => {
    const levels = headingLevels(renderSite(project));
    expect(levels[0]).toBe(1);
    levels.forEach((level, index) => {
      if (index > 0) expect(level, `heading ${index + 1} of ${levels.join(', ')}`).toBeLessThanOrEqual((levels[index - 1] ?? 0) + 1);
    });
  });
});

describe('the check itself', () => {
  it('finds a violation in a page that has one, so a clean result means something', async () => {
    document.body.innerHTML = '<main><img src="/x.png"><button></button></main>';
    const { violations } = await axe.run(document.body, { rules: { 'color-contrast': { enabled: false } } });
    expect(violations.map((violation) => violation.id)).toEqual(expect.arrayContaining(['image-alt', 'button-name']));
  });
});
