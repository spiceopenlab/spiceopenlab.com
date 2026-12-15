import type { Project } from '../project';
import { designSystem } from './design-system';
import { pepper } from './pepper';
import { tabrika } from './tabrika';

/** Every project, in the index's order. A new project adds its file here and its line to this list. */
export const PROJECTS: readonly Project[] = [pepper, tabrika, designSystem];

export const projectBySlug = (slug: string) => PROJECTS.find((project) => project.slug === slug);

/** A project's page, with the trailing slash the static export serves. */
export const projectHref = (project: Pick<Project, 'slug'>) => `/${project.slug}/`;
