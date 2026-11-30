export type TreeCanvasItem<T> = {
  id: string;
  data: T;
  children?: TreeCanvasItem<T>[];
  /** Whether other items may be dropped into it — and, at the top level of groups, into its frame. */
  container?: boolean;
  /** `false`: pressed, it is selected, never dragged — an item the map shows but does not file. */
  movable?: boolean;
  /** At the top level of groups: its frame's tint, so frames of different kinds never read as one. */
  tone?: TreeCanvasFrameTone;
};

/** A group frame's tint: the same names as a link's tones. */
export type TreeCanvasFrameTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info';

export type TreeCanvasLayoutOptions = {
  nodeWidth: number;
  nodeHeight: number;
  /** Between siblings side by side. */
  gapX: number;
  /** Between a parent and its children. */
  gapY: number;
  /** Between leaves stacked in a column. */
  gapStack?: number;
  /** How many leaves one column holds before another starts beside it. */
  columnSize?: number;
  /** Items whose children are folded away: they keep their place, and nothing is drawn under them. */
  collapsed?: ReadonlySet<string>;
  /**
   * The top level as groups: each a frame around its whole subtree — its own node the frame's heading at its top left,
   * what it holds inside it, with no connector from the heading, which the frame already says.
   */
  groups?: boolean;
  /**
   * With `groups`: the frames laid in rows that make the whole about this wide for its height — `16 / 10`, a screen —
   * instead of one row that grows to the right with every frame. A frame is never split; one wider than the row has a
   * row of its own.
   */
  groupsAspect?: number;
  /** The width a row of frames may take before the next starts: worked out from `groupsAspect`. */
  groupsRowWidth?: number;
};

export type LaidOutNode<T> = {
  item: TreeCanvasItem<T>;
  parentId: string | null;
  depth: number;
  x: number;
  y: number;
  /** Its children, drawn or folded away. */
  childCount: number;
  collapsed: boolean;
};

export type LaidOutEdge = { id: string; from: string; to: string; path: string };

/** A frame around a top-level item and everything under it, where the top level is groups. */
export type LaidOutGroup = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tone: TreeCanvasFrameTone;
};

export type TreeCanvasLayout<T> = {
  nodes: LaidOutNode<T>[];
  edges: LaidOutEdge[];
  groups: LaidOutGroup[];
  width: number;
  height: number;
};

/** Between a group's frame and what it holds. */
const GROUP_PADDING = 24;

const EDGE_RADIUS = 8;
// A column of leaves hangs off a trunk this far in from its left edge, the leaves twice as far.
const TRUNK_INSET = 16;
const COLUMN_INDENT = TRUNK_INSET * 2;

const corner = (radius: number, from: number, to: number) => Math.min(radius, Math.abs(to - from) / 2);

/**
 * A right-angled connector from a parent's bottom to a child's top, its corners rounded — the step every org chart
 * draws, straight down when the child sits under its parent.
 */
const stepPath = (fromX: number, fromY: number, toX: number, toY: number): string => {
  if (fromX === toX) {
    return `M ${fromX} ${fromY} V ${toY}`;
  }

  const midY = (fromY + toY) / 2;
  const direction = toX > fromX ? 1 : -1;
  const radius = Math.min(corner(EDGE_RADIUS, fromX, toX), (toY - fromY) / 4);

  return [
    `M ${fromX} ${fromY}`,
    `V ${midY - radius}`,
    `Q ${fromX} ${midY} ${fromX + direction * radius} ${midY}`,
    `H ${toX - direction * radius}`,
    `Q ${toX} ${midY} ${toX} ${midY + radius}`,
    `V ${toY}`
  ].join(' ');
};

/**
 * From a parent's bottom to a leaf in a column: down to the gap, along it to the column's trunk, down the trunk, and in
 * to the leaf's left side. Leaves of one column share every segment but their last.
 */
const trunkPath = (fromX: number, fromY: number, midY: number, trunkX: number, toX: number, toY: number): string => {
  const radius = Math.min(EDGE_RADIUS, (toY - midY) / 2, (midY - fromY) / 2);
  const parts = [`M ${fromX} ${fromY}`];
  if (fromX === trunkX) {
    parts.push(`V ${toY - radius}`);
  } else {
    const direction = trunkX > fromX ? 1 : -1;
    const r = Math.min(radius, corner(EDGE_RADIUS, fromX, trunkX));
    parts.push(
      `V ${midY - r}`,
      `Q ${fromX} ${midY} ${fromX + direction * r} ${midY}`,
      `H ${trunkX - direction * r}`,
      `Q ${trunkX} ${midY} ${trunkX} ${midY + r}`,
      `V ${toY - radius}`
    );
  }

  parts.push(`Q ${trunkX} ${toY} ${trunkX + radius} ${toY}`, `H ${toX}`);

  return parts.join(' ');
};

// A folded item is still a branch: folding it must not move it from the row of branches into a column of leaves.
const isLeaf = <T>(item: TreeCanvasItem<T>) => (item.children ?? []).length === 0;

/**
 * Where every item of a forest sits — the way a sitemap is drawn: the items that hold others side by side, each centred
 * over what it holds; the leaves stacked in columns under their parent, so forty pages in one folder read as a block, not
 * as a row nobody can zoom out far enough to see. The top level follows the same rule. Positions are the top-left
 * corner of each node, in canvas units.
 */
export const layoutTree = <T>(items: TreeCanvasItem<T>[], options: TreeCanvasLayoutOptions): TreeCanvasLayout<T> => {
  const { nodeWidth, nodeHeight, gapX, gapY, gapStack = 16, columnSize = 6, collapsed, groups = false } = options;
  if (groups && options.groupsAspect !== undefined && options.groupsRowWidth === undefined) {
    // Rows of every width from the widest frame's to all of them in one, the one whose whole comes nearest the aspect
    // asked for: rows leave gaps under their shorter frames, so no width worked out from the frames' area lands on it.
    const target = options.groupsAspect;
    const row = layoutTree(items, { ...options, groupsAspect: undefined });
    const widest = row.groups.reduce((most, frame) => Math.max(most, frame.width), 0);
    const steps = 24;
    const off = (layout: TreeCanvasLayout<T>) => Math.abs(Math.log(layout.width / Math.max(1, layout.height) / target));

    return Array.from({ length: steps + 1 }, (_, step) => widest + ((row.width - widest) * step) / steps).reduce(
      (best, rowWidth) => {
        const candidate = layoutTree(items, { ...options, groupsRowWidth: rowWidth });

        return off(candidate) < off(best) ? candidate : best;
      },
      row
    );
  }

  const shown = (item: TreeCanvasItem<T>) => (collapsed?.has(item.id) ? [] : (item.children ?? []));
  const columnWidth = COLUMN_INDENT + nodeWidth;
  const rowStep = nodeHeight + gapStack;

  const split = (children: TreeCanvasItem<T>[]) => ({
    leaves: children.filter(isLeaf),
    branches: children.filter(child => !isLeaf(child))
  });

  const columnsOf = (leaves: number) => Math.ceil(leaves / columnSize);

  /** How wide the block of a set of children is: its columns of leaves, then its branches. */
  const contentWidth = (children: TreeCanvasItem<T>[]): number => {
    const { leaves, branches } = split(children);
    const columns = columnsOf(leaves.length);
    const leavesWidth = columns * columnWidth + Math.max(0, columns - 1) * gapX;
    const branchesWidth =
      branches.reduce((sum, branch) => sum + measure(branch), 0) + gapX * Math.max(0, branches.length - 1);

    return leavesWidth + (leavesWidth && branchesWidth ? gapX : 0) + branchesWidth;
  };

  const widths = new Map<string, number>();
  const measure = (item: TreeCanvasItem<T>): number => {
    const cached = widths.get(item.id);
    if (cached !== undefined) {
      return cached;
    }

    const width = Math.max(nodeWidth, contentWidth(shown(item)));
    widths.set(item.id, width);

    return width;
  };

  const nodes: LaidOutNode<T>[] = [];
  const edges: LaidOutEdge[] = [];
  let height = 0;

  const add = (node: LaidOutNode<T>) => {
    nodes.push(node);
    height = Math.max(height, node.y + nodeHeight);
  };

  /** Lays out a set of children from `left`, a row below `parent` — or as the top level when there is none. */
  const placeChildren = (
    children: TreeCanvasItem<T>[],
    left: number,
    top: number,
    depth: number,
    parent: LaidOutNode<T> | null,
    connect = true
  ) => {
    const { leaves, branches } = split(children);
    let x = left;
    const parentCenter = parent ? parent.x + nodeWidth / 2 : 0;
    const parentBottom = parent ? parent.y + nodeHeight : 0;
    const midY = top - gapY / 2;

    for (let column = 0; column < columnsOf(leaves.length); column++) {
      const trunkX = x + TRUNK_INSET;
      leaves.slice(column * columnSize, (column + 1) * columnSize).forEach((leaf, row) => {
        const node: LaidOutNode<T> = {
          item: leaf,
          parentId: parent?.item.id ?? null,
          depth,
          x: x + COLUMN_INDENT,
          y: top + row * rowStep,
          childCount: 0,
          collapsed: false
        };
        add(node);
        if (parent && connect) {
          edges.push({
            id: `${parent.item.id}->${leaf.id}`,
            from: parent.item.id,
            to: leaf.id,
            path: trunkPath(parentCenter, parentBottom, midY, trunkX, node.x, node.y + nodeHeight / 2)
          });
        }
      });
      x += columnWidth + gapX;
    }

    for (const branch of branches) {
      const width = measure(branch);
      const node: LaidOutNode<T> = {
        item: branch,
        parentId: parent?.item.id ?? null,
        depth,
        x: x + (width - nodeWidth) / 2,
        y: top,
        childCount: (branch.children ?? []).length,
        collapsed: collapsed?.has(branch.id) ?? false
      };
      add(node);
      if (parent && connect) {
        edges.push({
          id: `${parent.item.id}->${branch.id}`,
          from: parent.item.id,
          to: branch.id,
          path: stepPath(parentCenter, parentBottom, node.x + nodeWidth / 2, node.y)
        });
      }

      const children = shown(branch);
      const inner = contentWidth(children);
      placeChildren(children, x + (width - inner) / 2, top + nodeHeight + gapY, depth + 1, node);
      x += width + gapX;
    }
  };

  if (!groups) {
    placeChildren(items, 0, 0, 0, null);

    return { nodes, edges, groups: [], width: contentWidth(items), height };
  }

  // Side by side, each frame as wide as what it holds and as tall as its deepest item — in rows, when a row is bounded.
  const rowWidth = options.groupsRowWidth ?? Infinity;
  const frames: LaidOutGroup[] = [];
  let left = 0;
  let top = 0;
  let rowHeight = 0;
  let width = 0;
  for (const item of items) {
    const children = shown(item);
    const inner = Math.max(nodeWidth, contentWidth(children));
    const frameWidth = inner + GROUP_PADDING * 2;
    if (left > 0 && left + frameWidth > rowWidth) {
      top += rowHeight + gapY;
      left = 0;
      rowHeight = 0;
    }

    const heading: LaidOutNode<T> = {
      item,
      parentId: null,
      depth: 0,
      x: left + GROUP_PADDING,
      y: top + GROUP_PADDING,
      childCount: (item.children ?? []).length,
      collapsed: collapsed?.has(item.id) ?? false
    };
    add(heading);
    const first = nodes.length;
    placeChildren(children, left + GROUP_PADDING, heading.y + nodeHeight + gapY / 2, 1, heading, false);
    const bottom = nodes
      .slice(first)
      .reduce((most, node) => Math.max(most, node.y + nodeHeight), heading.y + nodeHeight);
    const frameHeight = bottom + GROUP_PADDING - top;
    frames.push({ id: item.id, x: left, y: top, width: frameWidth, height: frameHeight, tone: item.tone ?? 'neutral' });
    rowHeight = Math.max(rowHeight, frameHeight);
    width = Math.max(width, left + frameWidth);
    left += frameWidth + gapX;
  }

  return {
    nodes,
    edges,
    groups: frames,
    width,
    height: frames.reduce((most, frame) => Math.max(most, frame.y + frame.height), 0)
  };
};

/** Whether `candidate` is `ancestor` itself or somewhere under it — never a place to drop `ancestor` into. */
export const isWithin = <T>(items: TreeCanvasItem<T>[], ancestor: string, candidate: string): boolean => {
  const find = (list: TreeCanvasItem<T>[]): TreeCanvasItem<T> | undefined => {
    for (const item of list) {
      if (item.id === ancestor) {
        return item;
      }

      const found = find(item.children ?? []);
      if (found) {
        return found;
      }
    }

    return undefined;
  };

  const contains = (item: TreeCanvasItem<T>): boolean =>
    item.id === candidate || (item.children ?? []).some(child => contains(child));

  const root = find(items);

  return root ? contains(root) : false;
};
