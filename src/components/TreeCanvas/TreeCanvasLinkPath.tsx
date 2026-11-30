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
    componentKey: ['link', 'linkHead', 'linkHalo', 'linkPulse'],
    variants: { tone, dashed, presence }
  });
  const drawn = presence === 'highlighted' || presence === 'emphasized';
  const emphasized = presence === 'emphasized';
  // The line itself marches when it is the one pointed at; else, brought forward, it draws itself from its start.
  const motion = emphasized ? 'tree-canvas-march' : drawn && !dashed ? 'tree-canvas-draw' : '';

  return (
    <g data-tree-canvas-link={presence} data-tone={tone} data-dashed={dashed || undefined}>
      {emphasized && <path className={`${classNames.linkHalo} tree-canvas-glow`} d={path} />}
      {/* `pathLength` 1 to draw itself: its dash is the whole length. */}
      <path
        className={motion ? `${classNames.link} ${motion}` : classNames.link}
        d={path}
        pathLength={motion === 'tree-canvas-draw' ? 1 : undefined}
      />
      {drawn && !dashed && (
        <path
          className={`${classNames.linkPulse} ${emphasized ? 'tree-canvas-pulse-fast' : 'tree-canvas-pulse'}`}
          d={path}
          pathLength={1}
        />
      )}
      <path className={drawn ? `${classNames.linkHead} tree-canvas-head` : classNames.linkHead} d={head} />
    </g>
  );
};

export default TreeCanvasLinkPath;
