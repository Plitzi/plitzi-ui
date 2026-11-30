import { describe, expect, it } from 'vitest';

import { isWithin, layoutTree } from './layout';

import type { TreeCanvasItem } from './layout';

const options = { nodeWidth: 100, nodeHeight: 50, gapX: 20, gapY: 30, gapStack: 10, columnSize: 2 };

const leaf = (id: string): TreeCanvasItem<null> => ({ id, data: null });

const at = (layout: ReturnType<typeof layoutTree<null>>, id: string) => layout.nodes.find(node => node.item.id === id);

describe('layoutTree', () => {
  it('draws the top level as groups: a frame around each subtree, its heading at the top left, no connector to it', () => {
    const layout = layoutTree(
      [
        { id: 'space', data: null, container: true, children: [leaf('home')] },
        {
          id: 'businesses',
          data: null,
          container: true,
          children: [{ id: 'dashboard', data: null, container: true, children: [leaf('today')] }]
        }
      ],
      { ...options, groups: true }
    );

    // A frame is its content (at least a node) and 24 around it; the next one a gap further.
    expect(layout.groups).toEqual([
      { id: 'space', x: 0, y: 0, width: 180, height: 163, tone: 'neutral' },
      { id: 'businesses', x: 200, y: 0, width: 180, height: 243, tone: 'neutral' }
    ]);
    expect(at(layout, 'space')).toMatchObject({ x: 24, y: 24, depth: 0 });
    expect(at(layout, 'home')).toMatchObject({ x: 56, y: 89, depth: 1, parentId: 'space' });
    expect(layout.edges.map(edge => edge.id)).toEqual(['dashboard->today']);
    expect(layout.width).toBe(380);
    expect(layout.height).toBe(243);
  });

  it('lays frames in rows near the aspect asked for, each in its tint, instead of one row growing to the right', () => {
    const frames = ['a', 'b', 'c', 'd'].map(id => ({
      id,
      data: null,
      tone: id === 'd' ? ('info' as const) : undefined,
      children: [leaf(`${id}-1`), leaf(`${id}-2`)]
    }));
    const row = layoutTree(frames, { ...options, groups: true });
    const rows = layoutTree(frames, { ...options, groups: true, groupsAspect: 1 });

    expect(new Set(row.groups.map(frame => frame.y))).toEqual(new Set([0]));
    // Wrapped into rows, the whole nearer a square than one row of them is.
    const off = (layout: { width: number; height: number }) => Math.abs(Math.log(layout.width / layout.height));
    expect(new Set(rows.groups.map(frame => frame.y)).size).toBeGreaterThan(1);
    expect(off(rows)).toBeLessThan(off(row));
    expect(rows.width).toBeLessThan(row.width);
    expect(rows.groups.map(frame => frame.tone)).toEqual(['neutral', 'neutral', 'neutral', 'info']);
    // What a frame holds moves with it.
    expect(at(rows, 'c-1')?.y).toBeGreaterThan(rows.groups[2].y);
  });

  it('stacks leaves in columns under their parent, a new column every `columnSize` of them', () => {
    const layout = layoutTree(
      [{ id: 'folder', data: null, container: true, children: [leaf('a'), leaf('b'), leaf('c')] }],
      options
    );

    // Two columns of 132 (an indent of 32 and a node of 100) and a gap: the folder is centred over both.
    expect(layout.width).toBe(284);
    expect(at(layout, 'folder')).toMatchObject({ x: 92, y: 0, depth: 0 });
    expect(at(layout, 'a')).toMatchObject({ x: 32, y: 80, depth: 1, parentId: 'folder' });
    expect(at(layout, 'b')).toMatchObject({ x: 32, y: 140 });
    expect(at(layout, 'c')).toMatchObject({ x: 184, y: 80 });
    expect(layout.height).toBe(190);
  });

  it('puts the top-level leaves in a column, and the items holding others side by side after it', () => {
    const layout = layoutTree(
      [leaf('page'), { id: 'folder', data: null, container: true, children: [leaf('inside')] }],
      options
    );

    expect(at(layout, 'page')).toMatchObject({ x: 32, y: 0, parentId: null });
    expect(at(layout, 'folder')).toMatchObject({ x: 168, y: 0 });
    expect(at(layout, 'inside')).toMatchObject({ x: 184, y: 80 });
  });

  it('draws an edge to every child: a step to a branch, a trunk into a leaf', () => {
    const layout = layoutTree(
      [{ id: 'p', data: null, children: [leaf('l'), { id: 'b', data: null, children: [leaf('x')] }] }],
      options
    );
    const toLeaf = layout.edges.find(edge => edge.to === 'l');
    const toBranch = layout.edges.find(edge => edge.to === 'b');

    expect(layout.edges).toHaveLength(3);
    expect(toLeaf?.path).toMatch(/H 32$/);
    expect(toBranch?.path).toMatch(/^M \d+ 50 V/);
  });

  it('keeps a folded branch in its place and draws nothing under it', () => {
    const layout = layoutTree([{ id: 'p', data: null, children: [leaf('a'), leaf('b')] }, leaf('c')], {
      ...options,
      collapsed: new Set(['p'])
    });

    expect(layout.nodes.map(node => node.item.id)).toEqual(['c', 'p']);
    expect(at(layout, 'p')).toMatchObject({ childCount: 2, collapsed: true, y: 0 });
    expect(layout.edges).toEqual([]);
  });

  it('answers nothing for nothing', () => {
    expect(layoutTree([], options)).toEqual({ nodes: [], edges: [], groups: [], width: 0, height: 0 });
  });
});

describe('isWithin', () => {
  const items: TreeCanvasItem<null>[] = [
    { id: 'a', data: null, children: [{ id: 'b', data: null, children: [leaf('c')] }] }
  ];

  it('knows an item and everything under it, and nothing else', () => {
    expect(isWithin(items, 'a', 'a')).toBe(true);
    expect(isWithin(items, 'a', 'c')).toBe(true);
    expect(isWithin(items, 'b', 'a')).toBe(false);
    expect(isWithin(items, 'missing', 'a')).toBe(false);
  });
});
