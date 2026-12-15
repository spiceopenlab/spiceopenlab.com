import { Tag } from '@spiceopenlab/ui/tag';
import type { ProjectStatus } from '../content/project';
import { statusTag } from '../content/status';

/** A project's status as the kit's Tag, its words, tone and icon from `statusTag`. */
export function StatusTag({ status }: { status: ProjectStatus }) {
  const { label, tone, icon } = statusTag(status);
  return (
    <Tag tone={tone} icon={icon}>
      {label}
    </Tag>
  );
}
