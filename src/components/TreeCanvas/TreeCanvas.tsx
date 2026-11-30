import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import useTheme from '@hooks/useTheme';

import { layoutTree } from './layout';
import { layoutLinks } from './links';
import TreeCanvasControls from './TreeCanvasControls';
import TreeCanvasEdge from './TreeCanvasEdge';
import TreeCanvasGroup from './TreeCanvasGroup';
import TreeCanvasLinkPath from './TreeCanvasLinkPath';
import TreeCanvasNode from './TreeCanvasNode';
import TreeCanvasRootDrop from './TreeCanvasRootDrop';
import useTreeCanvasDrag from './useTreeCanvasDrag';
import useTreeCanvasViewport from './useTreeCanvasViewport';

import type { LaidOutNode, TreeCanvasItem } from './layout';
import type { LaidOutLink, TreeCanvasLink } from './links';
import type TreeCanvasStyles from './TreeCanvas.styles';
import type { variantKeys } from './TreeCanvas.styles';
import type { TreeCanvasLinkPresence } from './TreeCanvasLinkPath';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type { KeyboardEvent, ReactNode } from 'react';

export type TreeCanvasNodeState = {
  selected: boolean;
  dragging: boolean;
  /** The item a dragged one would be dropped into. */
  dropTarget: boolean;
  /** Outside `highlightIds` while there are some. */
  dimmed: boolean;
  /** Its children are folded away. */
  collapsed: boolean;
  childCount: number;
};

export type TreeCanvasProps<T> = {
  items: TreeCanvasItem<T>[];
  renderNode: (item: TreeCanvasItem<T>, state: TreeCanvasNodeState) => ReactNode;
  /** Every node's box: the layout is computed from it, so a node never draws outside it. */
  nodeWidth?: number;
  nodeHeight?: number;
  gapX?: number;
  gapY?: number;
  /** How many leaves one column holds before another starts beside it. */
  columnSize?: number;
  /**
   * The top level as groups: each a frame around everything under it, its own node the frame's heading — sections of
   * a map that are not items like the rest (`layoutTree`'s `groups`).
   */
  groups?: boolean;
  /** With `groups`: frames in rows that make the whole about this wide for its height (`layoutTree`'s `groupsAspect`). */
  groupsAspect?: number;
  minZoom?: number;
  maxZoom?: number;
  selectedId?: string;
  onSelect?: (id: string | undefined) => void;
  /** Double click, or Enter on the selected item: open it, whatever opening means here. */
  onActivate?: (id: string) => void;
  /** Dragging an item onto a container, or onto the top-level zone (`null`). Without it nothing can be dragged. */
  onMove?: (id: string, parentId: string | null) => void;
  /** Delete or Backspace on the selected item. */
  onDelete?: (id: string) => void;
  /** Items whose children are folded away. Without `onToggleCollapsed` nothing can be folded. */
  collapsedIds?: readonly string[];
  onToggleCollapsed?: (id: string) => void;
  /** While set, every other item is dimmed — what a search found, say. */
  highlightIds?: ReadonlySet<string>;
  /**
   * Relations between items anywhere in the forest, drawn over the tree's own connectors: each a curve with an arrow, in
   * its tone. Those of the selected item stand out and every other steps back; an end folded away is drawn at the item
   * that holds it.
   */
  links?: readonly TreeCanvasLink[];
  /**
   * `all` draws every link, the focused item's forward; `focus` draws only the links of the item selected — or, with
   * none selected, of the one under the pointer: a map with hundreds of relations stays readable.
   */
  linkMode?: 'all' | 'focus';
  /**
   * The links an item brings forward when it is selected or pointed at, by their ids: those that touch it, unless said
   * — a chain of them, say, from a page through what it runs to what that reaches.
   */
  linksOf?: (id: string) => ReadonlySet<string>;
  /** Brought into view whenever it changes, unless it is on screen already. */
  revealId?: string;
  /** Changed, the view fits everything again, centred — as when the canvas opened. */
  fitKey?: string | number;
  /** What the drop zone for the top level says. */
  rootDropLabel?: string;
  ariaLabel?: string;
  testId?: string;
  /** Laid over the canvas — toolbars, legends: position them absolutely. */
  children?: ReactNode;
} & useThemeSharedProps<typeof TreeCanvasStyles, typeof variantKeys>;

const ZOOM_STEP = 1.2;

/**
 * How a link moves, for whoever has not asked for less motion: drawn from its start as it is brought forward, its arrow
 * arriving after it, and — the one pointed at — light running along it.
 */
const LINK_MOTION = `
@keyframes tree-canvas-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes tree-canvas-march { to { stroke-dashoffset: -34; } }
@keyframes tree-canvas-pulse { from { stroke-dashoffset: 0.08; opacity: 1; } 85% { opacity: 1; } to { stroke-dashoffset: -1; opacity: 0; } }
@keyframes tree-canvas-glow { from { opacity: 0.12; } to { opacity: 0.32; } }
@keyframes tree-canvas-arrive { from { opacity: 0; } }
.tree-canvas-pulse, .tree-canvas-pulse-fast { stroke-dasharray: 0.08 2; stroke-dashoffset: 0.08; }
@media (prefers-reduced-motion: no-preference) {
  .tree-canvas-draw { stroke-dasharray: 1; animation: tree-canvas-draw 0.9s cubic-bezier(0.22, 1, 0.36, 1) both; }
  .tree-canvas-head { animation: tree-canvas-arrive 0.35s ease-out 0.6s both; }
  .tree-canvas-march { stroke-dasharray: 10 7; animation: tree-canvas-march 0.8s linear infinite; }
  .tree-canvas-pulse { animation: tree-canvas-pulse 2.2s cubic-bezier(0.45, 0, 0.55, 1) 0.9s infinite; }
  .tree-canvas-pulse-fast { animation: tree-canvas-pulse 1.1s cubic-bezier(0.45, 0, 0.55, 1) infinite; }
  .tree-canvas-glow { animation: tree-canvas-glow 1.2s ease-in-out infinite alternate; }
}
@media (prefers-reduced-motion: reduce) { .tree-canvas-pulse, .tree-canvas-pulse-fast { display: none; } }
`;

/** How what is shown arrives — as the canvas opens and whenever it changes whole: faded and lifted in, as one. */
const LAYER_MOTION = `
@keyframes tree-canvas-enter { from { opacity: 0; translate: 0 10px; } }
@media (prefers-reduced-motion: no-preference) {
  .tree-canvas-enter { animation: tree-canvas-enter 0.42s cubic-bezier(0.22, 1, 0.36, 1) both; }
}
`;

/** The way from the top level down to an item: every ancestor's id, and its own. */
const pathTo = <T,>(byId: Map<string, LaidOutNode<T>>, id: string | undefined): Set<string> => {
  const path = new Set<string>();
  let current = id ? byId.get(id) : undefined;
  while (current) {
    path.add(current.item.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }

  return path;
};

/**
 * A forest drawn as a chart you can move around in: laid out on its own — no node is ever placed by hand — panned and
 * zoomed like a design canvas, walked with the keyboard, folded branch by branch, with items moved by dropping them
 * into another.
 */
const TreeCanvas = <T,>({
  items,
  renderNode,
  nodeWidth = 200,
  nodeHeight = 150,
  gapX = 48,
  gapY = 64,
  columnSize,
  groups = false,
  groupsAspect,
  minZoom = 0.1,
  maxZoom = 2,
  selectedId,
  onSelect,
  onActivate,
  onMove,
  onDelete,
  collapsedIds,
  onToggleCollapsed,
  highlightIds,
  links,
  linkMode = 'all',
  linksOf,
  revealId,
  fitKey,
  rootDropLabel = 'Move to the top level',
  ariaLabel = 'Tree',
  testId,
  className,
  children
}: TreeCanvasProps<T>) => {
  const classNameTheme = useTheme<typeof TreeCanvasStyles, typeof variantKeys>('TreeCanvas', {
    className,
    componentKey: ['root', 'layer', 'edges']
  });
  const rootRef = useRef<HTMLDivElement>(null);
  const rootDropRef = useRef<HTMLDivElement>(null);
  const collapsed = useMemo(() => new Set(collapsedIds), [collapsedIds]);
  const layout = useMemo(
    () => layoutTree(items, { nodeWidth, nodeHeight, gapX, gapY, columnSize, collapsed, groups, groupsAspect }),
    [collapsed, columnSize, gapX, gapY, items, nodeHeight, nodeWidth, groups, groupsAspect]
  );
  const byId = useMemo(() => new Map(layout.nodes.map(node => [node.item.id, node])), [layout.nodes]);
  const selectedPath = useMemo(() => pathTo(byId, selectedId), [byId, selectedId]);
  const [hoveredId, setHoveredId] = useState<string>();
  const laidLinks = useMemo(
    () => (links ? layoutLinks(links, items, layout.nodes, nodeWidth, nodeHeight) : []),
    [items, layout.nodes, links, nodeHeight, nodeWidth]
  );

  const handleBackgroundClick = useCallback(() => onSelect?.(undefined), [onSelect]);

  const { viewport, zoomBy, fit, reveal, toCanvas, handleBackgroundPointerDown } = useTreeCanvasViewport(rootRef, {
    minZoom,
    maxZoom,
    contentWidth: layout.width,
    contentHeight: layout.height,
    onBackgroundClick: handleBackgroundClick,
    fitKey
  });
  const { drag, handleNodePointerDown } = useTreeCanvasDrag({
    items,
    nodes: layout.nodes,
    groups: layout.groups,
    nodeWidth,
    nodeHeight,
    rootDropRef,
    toCanvas,
    onSelect,
    onMove
  });

  const revealNode = useCallback(
    (id: string | undefined) => {
      const node = id ? byId.get(id) : undefined;
      if (node) {
        reveal(node.x, node.y, nodeWidth, nodeHeight);
      }
    },
    [byId, nodeHeight, nodeWidth, reveal]
  );

  useEffect(() => revealNode(revealId), [revealId, revealNode]);

  const handleZoomIn = useCallback(() => zoomBy(ZOOM_STEP), [zoomBy]);
  const handleZoomOut = useCallback(() => zoomBy(1 / ZOOM_STEP), [zoomBy]);

  // A group's heading is the frame's words, not an item: never selected, from the keyboard or otherwise.
  const isHeading = useCallback((id: string) => groups && byId.get(id)?.depth === 0, [byId, groups]);

  /** Selects an item from the keyboard and keeps it in view. */
  const step = useCallback(
    (id: string | undefined) => {
      if (id && !isHeading(id)) {
        onSelect?.(id);
        revealNode(id);
      }
    },
    [isHeading, onSelect, revealNode]
  );

  const handleArrow = useCallback(
    (key: string) => {
      const current = selectedId ? byId.get(selectedId) : undefined;
      if (!current) {
        step(layout.nodes.find(node => !isHeading(node.item.id))?.item.id);

        return;
      }

      const siblings = layout.nodes.filter(node => node.parentId === current.parentId);
      const index = siblings.indexOf(current);
      if (key === 'ArrowUp') {
        step(current.parentId ?? undefined);
      } else if (key === 'ArrowDown') {
        step(layout.nodes.find(node => node.parentId === current.item.id)?.item.id);
      } else if (key === 'ArrowLeft') {
        step(siblings.at(Math.max(0, index - 1))?.item.id);
      } else {
        step(siblings.at(Math.min(siblings.length - 1, index + 1))?.item.id);
      }
    },
    [byId, isHeading, layout.nodes, selectedId, step]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        handleArrow(e.key);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        onDelete?.(selectedId);
      } else if (e.key === 'Enter' && selectedId) {
        onActivate?.(selectedId);
      } else if (e.key === ' ' && selectedId && byId.get(selectedId)?.childCount) {
        e.preventDefault();
        onToggleCollapsed?.(selectedId);
      } else if (e.key === 'Escape') {
        onSelect?.(undefined);
      } else if (e.key === '+' || e.key === '=') {
        handleZoomIn();
      } else if (e.key === '-') {
        handleZoomOut();
      } else if (e.key === '0') {
        fit();
      }
    },
    [byId, fit, handleArrow, handleZoomIn, handleZoomOut, onActivate, onDelete, onSelect, onToggleCollapsed, selectedId]
  );

  const draggedParent = drag ? byId.get(drag.id)?.parentId : undefined;
  const dropTargetId = drag?.target?.kind === 'item' ? drag.target.id : undefined;
  const isDimmed = (id: string) => highlightIds !== undefined && !highlightIds.has(id);
  // What the links are drawn for: the item selected, else the one under the pointer.
  // The links an item brings forward: its own (`linksOf`), or those that touch it.
  const linksFor = useCallback(
    (id: string): ReadonlySet<string> =>
      linksOf
        ? linksOf(id)
        : new Set(laidLinks.filter(link => link.from === id || link.to === id).map(link => link.id)),
    [laidLinks, linksOf]
  );
  const selectedLinks = useMemo(() => (selectedId ? linksFor(selectedId) : undefined), [linksFor, selectedId]);
  // The item under the pointer: what it is part of stands out — inside the selection's, more still.
  const hoveredLinks = useMemo(
    () => (hoveredId && hoveredId !== selectedId ? linksFor(hoveredId) : undefined),
    [hoveredId, linksFor, selectedId]
  );
  // Pointing at part of the selection's chain singles that part out, and the rest of it steps back.
  const singled = useMemo(
    () => (selectedLinks && hoveredLinks ? [...hoveredLinks].some(id => selectedLinks.has(id)) : false),
    [hoveredLinks, selectedLinks]
  );
  const presenceOf = (link: LaidOutLink): TreeCanvasLinkPresence => {
    if (selectedLinks) {
      if (!selectedLinks.has(link.id)) {
        return 'muted';
      }

      if (!singled) {
        return 'highlighted';
      }

      return hoveredLinks?.has(link.id) ? 'emphasized' : 'normal';
    }

    if (hoveredLinks) {
      return hoveredLinks.has(link.id) ? 'highlighted' : 'muted';
    }

    return isDimmed(link.from) || isDimmed(link.to) ? 'muted' : 'normal';
  };
  const drawnLinks =
    linkMode === 'focus'
      ? laidLinks.filter(link => selectedLinks?.has(link.id) ?? hoveredLinks?.has(link.id) ?? false)
      : laidLinks;

  return (
    <div
      ref={rootRef}
      role="tree"
      aria-label={ariaLabel}
      tabIndex={0}
      data-testid={testId}
      className={classNameTheme.root}
      style={{
        backgroundImage: 'radial-gradient(circle, var(--tree-canvas-dot) 1px, transparent 1px)',
        backgroundSize: `${16 * viewport.zoom}px ${16 * viewport.zoom}px`,
        backgroundPosition: `${viewport.x}px ${viewport.y}px`
      }}
      onPointerDown={handleBackgroundPointerDown}
      onKeyDown={handleKeyDown}
    >
      <style>{LAYER_MOTION}</style>
      {/* What is shown changed whole (`fitKey`): drawn anew where it now is, arriving as one, rather than every frame,
          card and link easing from where it was at its own pace — frames stretched round cards already in place. */}
      <div
        key={fitKey ?? 'layer'}
        className={`${classNameTheme.layer} tree-canvas-enter`}
        data-fit-key={fitKey}
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`
        }}
      >
        {layout.groups.map(group => (
          <TreeCanvasGroup key={group.id} group={group} dropTarget={group.id === dropTargetId} />
        ))}
        <svg className={classNameTheme.edges} width={layout.width} height={layout.height} aria-hidden>
          {layout.edges.map(edge => (
            <TreeCanvasEdge
              key={edge.id}
              path={edge.path}
              highlighted={selectedPath.has(edge.to) || edge.from === selectedId}
              dimmed={isDimmed(edge.to)}
            />
          ))}
        </svg>
        {drawnLinks.length > 0 && (
          <svg className={classNameTheme.edges} width={layout.width} height={layout.height} aria-hidden>
            <style>{LINK_MOTION}</style>
            {drawnLinks.map(link => (
              <TreeCanvasLinkPath
                key={link.id}
                path={link.path}
                head={link.head}
                tone={link.tone}
                dashed={link.dashed}
                presence={presenceOf(link)}
              />
            ))}
          </svg>
        )}
        {layout.nodes.map(node => {
          const dragging = drag?.id === node.item.id;
          const state: TreeCanvasNodeState = {
            selected: node.item.id === selectedId,
            dragging,
            dropTarget: drag?.target?.kind === 'item' && drag.target.id === node.item.id,
            dimmed: isDimmed(node.item.id),
            collapsed: node.collapsed,
            childCount: node.childCount
          };

          return (
            <TreeCanvasNode
              key={node.item.id}
              node={node}
              width={nodeWidth}
              height={nodeHeight}
              selected={state.selected}
              dragging={dragging}
              dropTarget={state.dropTarget}
              dimmed={state.dimmed}
              offsetX={dragging ? drag.offsetX : 0}
              offsetY={dragging ? drag.offsetY : 0}
              onPointerDown={handleNodePointerDown}
              onActivate={onActivate}
              onToggle={onToggleCollapsed}
              onHover={links ? setHoveredId : undefined}
              heading={groups && node.depth === 0}
            >
              {renderNode(node.item, state)}
            </TreeCanvasNode>
          );
        })}
      </div>
      {/* Where the top level is groups, every item is in one: there is no top level to move to. */}
      {drag && draggedParent !== null && !groups && (
        <TreeCanvasRootDrop ref={rootDropRef} active={drag.target?.kind === 'root'} label={rootDropLabel} />
      )}
      <TreeCanvasControls zoom={viewport.zoom} onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} onFit={fit} />
      {children}
    </div>
  );
};

export default TreeCanvas;
