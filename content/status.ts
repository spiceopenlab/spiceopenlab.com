import type { TagProps } from '@spiceopenlab/ui/tag';
import type { ProjectStatus } from './project';

export type StatusTagProps = {
  label: string;
  tone: NonNullable<TagProps['tone']>;
  icon: NonNullable<TagProps['icon']>;
};

const TAGS: Record<ProjectStatus, StatusTagProps> = {
  'coming-soon': { label: 'Coming soon', tone: 'neutral', icon: 'clock' },
  open: { label: 'Open source', tone: 'success', icon: 'check' },
};

/** The one mapping from a project's status to the kit Tag's words, tone and icon. */
export function statusTag(status: ProjectStatus): StatusTagProps {
  return TAGS[status];
}
