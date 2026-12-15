import { Avatar } from '@spiceopenlab/ui/avatar';
import type { Project } from '../content/project';

/**
 * The project's mark in the kit's square Avatar; with no mark, the Avatar draws the project's initials. The name is written
 * beside it, so the mark is decorative.
 */
export function ProjectMark({ project, size }: { project: Pick<Project, 'name' | 'mark'>; size: 'lg' | 'xl' }) {
  return <Avatar name={project.name} src={project.mark?.src} shape="square" size={size} decorative />;
}
