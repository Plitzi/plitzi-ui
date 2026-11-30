import type { LaidOutNode, TreeCanvasFrameTone, TreeCanvasItem } from './layout';

/** The colour a link is drawn in: what kind of relation it is, as a legend names it — the frames' tones. */
export type TreeCanvasLinkTone = TreeCanvasFrameTone;

/**
 * A relation between two items anywhere in the forest — not a parent and its child, which the tree already draws: a
 * page that calls an action, a page that links to another. Drawn as a curve with an arrow from `from` to `to`.
 */
export type TreeCanvasLink = {
  id: string;
  from: string;
  to: string;
  tone?: TreeCanvasLinkTone;
  /** Drawn dashed: a relation that may not happen — a redirect, a run started later. */
  dashed?: boolean;
};

export type LaidOutLink = {
  id: string;
  from: string;
  to: string;
  tone: TreeCanvasLinkTone;
  dashed: boolean;
  path: string;
  /** The arrowhead at `to`, a closed triangle along the curve's last direction. */
  head: string;
};

const HEAD_LENGTH = 9;
const HEAD_WIDTH = 7;

type Point = { x: number; y: number };

/** The arrowhead at `tip`, pointing away from `from` — the curve's last control point. */
const headAt = (tip: Point, from: Point): string => {
  const length = Math.hypot(tip.x - from.x, tip.y - from.y) || 1;
  const ux = (tip.x - from.x) / length;
  const uy = (tip.y - from.y) / length;
  const baseX = tip.x - ux * HEAD_LENGTH;
  const baseY = tip.y - uy * HEAD_LENGTH;
  const half = HEAD_WIDTH / 2;

  return `M ${tip.x} ${tip.y} L ${baseX - uy * half} ${baseY + ux * half} L ${baseX + uy * half} ${baseY - ux * half} Z`;
};

/**
 * A curve from one node's box to another's, always by their sides: right to left when one stands beside the other, and
 * round the outside of the column when one stands above the other — never through the cards between them.
 */
export const linkPath = (
  from: Pick<LaidOutNode<unknown>, 'x' | 'y'>,
  to: Pick<LaidOutNode<unknown>, 'x' | 'y'>,
  nodeWidth: number,
  nodeHeight: number
): { path: string; head: string } => {
  const beside = to.x >= from.x + nodeWidth || to.x + nodeWidth <= from.x;
  if (beside) {
    const rightward = to.x > from.x;
    const start = { x: rightward ? from.x + nodeWidth : from.x, y: from.y + nodeHeight / 2 };
    const end = { x: rightward ? to.x : to.x + nodeWidth, y: to.y + nodeHeight / 2 };
    const pull = Math.max(48, Math.abs(end.x - start.x) / 2) * (rightward ? 1 : -1);
    const second = { x: end.x - pull, y: end.y };

    return {
      path: `M ${start.x} ${start.y} C ${start.x + pull} ${start.y} ${second.x} ${second.y} ${end.x} ${end.y}`,
      head: headAt(end, second)
    };
  }

  // One above the other: out of a side and into the same side, round the column's edge — straight down through the
  // middle, a link ran behind every card stacked between them. The side faces where the link comes from; level, the
  // right, away from the trunk a column of leaves hangs from on its left.
  const rightSide = from.x >= to.x;
  const start = { x: rightSide ? from.x + nodeWidth : from.x, y: from.y + nodeHeight / 2 };
  const end = { x: rightSide ? to.x + nodeWidth : to.x, y: to.y + nodeHeight / 2 };
  const reach = Math.max(36, Math.min(140, Math.abs(end.y - start.y) * 0.25));
  const edge = rightSide ? Math.max(start.x, end.x) + reach : Math.min(start.x, end.x) - reach;
  const second = { x: edge, y: end.y };

  return {
    path: `M ${start.x} ${start.y} C ${edge} ${start.y} ${second.x} ${second.y} ${end.x} ${end.y}`,
    head: headAt(end, second)
  };
};

/** Each item's parent, by id: where a folded item is found drawn. */
const parentsOf = <T>(items: TreeCanvasItem<T>[]): Map<string, string> => {
  const parents = new Map<string, string>();
  const walk = (list: TreeCanvasItem<T>[], parent?: string) => {
    for (const item of list) {
      if (parent !== undefined) {
        parents.set(item.id, parent);
      }

      walk(item.children ?? [], item.id);
    }
  };
  walk(items);

  return parents;
};

/**
 * Where each link is drawn. An end folded away is drawn at the nearest item that is shown — the folder that holds it —
 * so a relation never disappears with a fold; two links that come to the same pair of nodes this way are drawn once,
 * and one whose two ends meet in one node is not drawn. A link naming an item the forest does not have is left out.
 */
export const layoutLinks = <T>(
  links: readonly TreeCanvasLink[],
  items: TreeCanvasItem<T>[],
  nodes: LaidOutNode<T>[],
  nodeWidth: number,
  nodeHeight: number
): LaidOutLink[] => {
  const byId = new Map(nodes.map(node => [node.item.id, node]));
  const parents = parentsOf(items);
  const shownAs = (id: string): LaidOutNode<T> | undefined => {
    let current: string | undefined = id;
    while (current !== undefined) {
      const node = byId.get(current);
      if (node) {
        return node;
      }

      current = parents.get(current);
    }

    return undefined;
  };

  const drawn = new Set<string>();

  return links.flatMap(link => {
    const from = shownAs(link.from);
    const to = shownAs(link.to);
    const tone = link.tone ?? 'neutral';
    const key = `${from?.item.id ?? ''}→${to?.item.id ?? ''}:${tone}`;
    if (!from || !to || from === to || drawn.has(key)) {
      return [];
    }

    drawn.add(key);

    return [
      {
        id: link.id,
        from: from.item.id,
        to: to.item.id,
        tone,
        dashed: link.dashed ?? false,
        ...linkPath(from, to, nodeWidth, nodeHeight)
      }
    ];
  });
};
