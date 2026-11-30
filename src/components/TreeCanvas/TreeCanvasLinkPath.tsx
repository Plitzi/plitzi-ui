import useTheme from '@hooks/useTheme';

import type { TreeCanvasLinkTone } from './links';
import type TreeCanvasStyles from './TreeCanvas.styles';
import type { variantKeys } from './TreeCanvas.styles';

export type TreeCanvasLinkPresence = 'normal' | 'highlighted' | 'emphasized' | 'muted';

export type TreeCanvasLinkPathProps = {
  path: string;
  head: string;
  tone: TreeCanvasLinkTone;
  dashed: boolean;
  /**
   * `highlighted`, the focused item's; `emphasized`, of the item pointed at inside a selection's; `muted`, another's
   * focused or an end is out of a search.
   */
  presence: TreeCanvasLinkPresence;
};

/** One link: its curve, and the arrow where it arrives. */
const TreeCanvasLinkPath = ({ path, head, tone, dashed, presence }: TreeCanvasLinkPathProps) => {
  const classNames = useTheme<typeof TreeCanvasStyles, typeof variantKeys>('TreeCanvas', {
    componentKey: ['link', 'linkHead', 'linkFlow'],
    variants: { tone, dashed, presence }
  });
  const drawn = presence === 'highlighted' || presence === 'emphasized';

  return (
    <g data-tree-canvas-link={presence} data-tone={tone} data-dashed={dashed || undefined}>
      {/* Brought forward, a solid link draws itself from its start (`pathLength` 1: the dash is the whole length). */}
      <path
        className={drawn && !dashed ? `${classNames.link} tree-canvas-draw` : classNames.link}
        d={path}
        pathLength={drawn && !dashed ? 1 : undefined}
      />
      {presence === 'emphasized' && <path className={`${classNames.linkFlow} tree-canvas-flow`} d={path} />}
      <path className={drawn ? `${classNames.linkHead} tree-canvas-head` : classNames.linkHead} d={head} />
    </g>
  );
};

export default TreeCanvasLinkPath;
