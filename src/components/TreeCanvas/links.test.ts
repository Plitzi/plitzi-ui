import { describe, expect, it } from 'vitest';

import { layoutTree } from './layout';
import { layoutLinks, linkPath } from './links';

import type { TreeCanvasItem } from './layout';

const SIZE = { nodeWidth: 100, nodeHeight: 50, gapX: 20, gapY: 30 };

const items: TreeCanvasItem<string>[] = [
  {
    id: 'folder',
    data: 'Folder',
    container: true,
    children: [
      { id: 'a', data: 'A' },
      { id: 'b', data: 'B' }
    ]
  },
  { id: 'job', data: 'Job' }
];

describe('linkPath', () => {
  it('leaves and arrives by the sides, beside or one above the other — never through the cards between', () => {
    expect(linkPath({ x: 0, y: 0 }, { x: 300, y: 0 }, 100, 50).path).toMatch(/^M 100 25 C .* 300 25$/);
    expect(linkPath({ x: 300, y: 0 }, { x: 0, y: 0 }, 100, 50).path).toMatch(/^M 300 25 C .* 100 25$/);
    // One above the other: out of a side and into the same one, round the column — the side facing where it comes from.
    expect(linkPath({ x: 0, y: 0 }, { x: 20, y: 200 }, 100, 50).path).toMatch(/^M 0 25 C -\d+ 25 -\d+ 225 20 225$/);
    expect(linkPath({ x: 20, y: 0 }, { x: 0, y: 200 }, 100, 50).path).toMatch(
      /^M 120 25 C 1\d\d 25 1\d\d 225 100 225$/
    );
  });
});

describe('layoutLinks', () => {
  it('draws a link whose end is folded away at the item that holds it — once — and none between one node and itself', () => {
    const folded = layoutTree(items, { ...SIZE, collapsed: new Set(['folder']) });
    const laid = layoutLinks(
      [
        { id: 'a-job', from: 'a', to: 'job' },
        { id: 'b-job', from: 'b', to: 'job' },
        { id: 'a-b', from: 'a', to: 'b' },
        { id: 'ghost', from: 'nobody', to: 'job' }
      ],
      items,
      folded.nodes,
      SIZE.nodeWidth,
      SIZE.nodeHeight
    );

    expect(laid.map(link => [link.id, link.from, link.to])).toEqual([['a-job', 'folder', 'job']]);
  });

  it('keeps a link of each tone between the same two items', () => {
    const open = layoutTree(items, SIZE);
    const laid = layoutLinks(
      [
        { id: 'call', from: 'a', to: 'job', tone: 'primary' },
        { id: 'redirect', from: 'a', to: 'job', tone: 'warning', dashed: true }
      ],
      items,
      open.nodes,
      SIZE.nodeWidth,
      SIZE.nodeHeight
    );

    expect(laid.map(link => [link.tone, link.dashed])).toEqual([
      ['primary', false],
      ['warning', true]
    ]);
  });
});
