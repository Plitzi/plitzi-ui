import useTheme from '@hooks/useTheme';

import type { LaidOutGroup } from './layout';
import type TreeCanvasStyles from './TreeCanvas.styles';
import type { variantKeys } from './TreeCanvas.styles';

export type TreeCanvasGroupProps = {
  group: LaidOutGroup;
  /** What a dragged item would land in. */
  dropTarget: boolean;
};

/** A group's frame, in its tint — or marked as where something dragged would land. */
const TreeCanvasGroup = ({ group, dropTarget }: TreeCanvasGroupProps) => {
  const classNames = useTheme<typeof TreeCanvasStyles, typeof variantKeys>('TreeCanvas', {
    componentKey: ['group', 'groupDropTarget'],
    variants: { tone: group.tone }
  });

  return (
    <div
      className={dropTarget ? classNames.groupDropTarget : classNames.group}
      data-tone={group.tone}
      style={{ left: group.x, top: group.y, width: group.width, height: group.height }}
      aria-hidden
    />
  );
};

export default TreeCanvasGroup;
