import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import TreeCanvas from './TreeCanvas';

import type { TreeCanvasItem } from './layout';

// jsdom lays nothing out: the canvas has no size, so it fits nothing and draws at zoom 1 offset by its padding (48px).
const PADDING = 48;
const SIZE = { nodeWidth: 100, nodeHeight: 50, gapX: 20, gapY: 30 };

const items: TreeCanvasItem<string>[] = [
  { id: 'folder', data: 'Folder', container: true, children: [{ id: 'inside', data: 'Inside' }] },
  { id: 'page', data: 'Page' }
];

const renderCanvas = (props: Partial<Parameters<typeof TreeCanvas<string>>[0]> = {}) =>
  render(
    <TreeCanvas<string>
      testId="canvas"
      items={items}
      renderNode={(item, state) => (
        <span>
          {item.data}
          {state.dropTarget && ' — drop here'}
          {state.dimmed && ' — dimmed'}
        </span>
      )}
      {...SIZE}
      {...props}
    />
  );

/** Moves the pointer on the window, where a drag listens once it has started. */
const pointer = (type: 'pointermove' | 'pointerup', clientX: number, clientY: number) =>
  act(() => {
    window.dispatchEvent(new MouseEvent(type, { clientX, clientY }));
  });

describe('TreeCanvas', () => {
  it('draws every item where the layout puts it, and an edge from each parent to each child', () => {
    const { container } = renderCanvas();

    expect(screen.getByRole('tree')).toBeDefined();
    expect(screen.getAllByRole('treeitem')).toHaveLength(3);
    expect(container.querySelectorAll('path')).toHaveLength(1);
    expect(container.querySelector('[data-tree-canvas-node="inside"]')?.getAttribute('aria-level')).toBe('2');
  });

  it('selects an item that is clicked, and nothing when the empty canvas is', () => {
    const onSelect = vi.fn();
    renderCanvas({ onSelect });

    fireEvent.pointerDown(screen.getByText('Page'), { button: 0, clientX: 200, clientY: 60 });
    pointer('pointerup', 200, 60);
    expect(onSelect).toHaveBeenLastCalledWith('page');

    fireEvent.pointerDown(screen.getByTestId('canvas'), { button: 0, clientX: 600, clientY: 600 });
    pointer('pointerup', 600, 600);
    expect(onSelect).toHaveBeenLastCalledWith(undefined);
  });

  it('deletes the selected item with Delete, and only that one', () => {
    const onDelete = vi.fn();
    renderCanvas({ selectedId: 'page', onDelete });

    fireEvent.keyDown(screen.getByTestId('canvas'), { key: 'Delete' });

    expect(onDelete).toHaveBeenCalledWith('page');
  });

  it('zooms from the keyboard and says how far in it is', () => {
    renderCanvas();

    fireEvent.keyDown(screen.getByTestId('canvas'), { key: '+' });
    expect(screen.getByText('120%')).toBeDefined();

    fireEvent.keyDown(screen.getByTestId('canvas'), { key: '0' });
    expect(screen.getByText('100%')).toBeDefined();
  });

  it('keeps a group’s heading from being picked or moved, and takes a drop anywhere in its frame', () => {
    const onMove = vi.fn();
    const onSelect = vi.fn();
    renderCanvas({
      groups: true,
      onMove,
      onSelect,
      items: [
        { id: 'space', data: 'Space', container: true, children: [{ id: 'home', data: 'Home' }] },
        { id: 'shop', data: 'Shop', container: true, children: [{ id: 'cart', data: 'Cart' }] }
      ]
    });

    // A press on the heading is the canvas': nothing is selected.
    fireEvent.pointerDown(screen.getByText('Space'), { button: 0, clientX: PADDING + 30, clientY: PADDING + 30 });
    pointer('pointerup', PADDING + 30, PADDING + 30);
    expect(onSelect).not.toHaveBeenCalledWith('space');

    // `home` sits at 56, 89 in the first frame; the second frame spans 200–380 across, under 163 down.
    const home = { x: PADDING + 56 + 10, y: PADDING + 89 + 10 };
    fireEvent.pointerDown(screen.getByText('Home'), { button: 0, clientX: home.x, clientY: home.y });
    pointer('pointermove', PADDING + 220, PADDING + 150);
    pointer('pointerup', PADDING + 220, PADDING + 150);
    expect(onMove).toHaveBeenCalledWith('home', 'shop');
  });

  it('takes no drop in the frame of a group whose heading holds nothing that moves', () => {
    const onMove = vi.fn();
    renderCanvas({
      groups: true,
      onMove,
      items: [
        { id: 'space', data: 'Space', container: true, children: [{ id: 'home', data: 'Home' }] },
        { id: 'server', data: 'Server', children: [{ id: 'job', data: 'Job', movable: false }] }
      ]
    });

    const home = { x: PADDING + 56 + 10, y: PADDING + 89 + 10 };
    fireEvent.pointerDown(screen.getByText('Home'), { button: 0, clientX: home.x, clientY: home.y });
    pointer('pointermove', PADDING + 220, PADDING + 150);
    pointer('pointerup', PADDING + 220, PADDING + 150);
    expect(onMove).not.toHaveBeenCalled();
  });

  it('selects an item that does not move when it is pressed, and never drags it', () => {
    const onMove = vi.fn();
    const onSelect = vi.fn();
    renderCanvas({
      onMove,
      onSelect,
      items: [
        { id: 'folder', data: 'Folder', container: true, children: [{ id: 'inside', data: 'Inside' }] },
        { id: 'page', data: 'Page', movable: false }
      ]
    });
    const page = { x: PADDING + 32 + 10, y: PADDING + 10 };

    fireEvent.pointerDown(screen.getByText('Page'), { button: 0, clientX: page.x, clientY: page.y });
    pointer('pointermove', PADDING + 178, PADDING + 10);
    expect(screen.queryByText('Folder — drop here', { exact: false })).toBeNull();
    pointer('pointerup', PADDING + 178, PADDING + 10);
    expect(onMove).not.toHaveBeenCalled();
    expect(onSelect).toHaveBeenLastCalledWith('page');
  });

  it('draws a link between any two items, the selected item’s standing out and every other stepping back', () => {
    const links = [
      { id: 'page-inside', from: 'page', to: 'inside', tone: 'primary' as const },
      { id: 'inside-page', from: 'inside', to: 'page', dashed: true }
    ];
    const { container, rerender } = renderCanvas({ links });
    const drawn = () => [...container.querySelectorAll('[data-tree-canvas-link]')];

    expect(drawn().map(link => link.getAttribute('data-tree-canvas-link'))).toEqual(['normal', 'normal']);
    expect(drawn()[0].getAttribute('data-tone')).toBe('primary');
    expect(drawn()[1].getAttribute('data-dashed')).toBe('true');

    rerender(
      <TreeCanvas<string>
        testId="canvas"
        items={items}
        renderNode={item => <span>{item.data}</span>}
        {...SIZE}
        links={[...links, { id: 'folder-page', from: 'folder', to: 'page' }]}
        selectedId="inside"
      />
    );
    expect(drawn().map(link => link.getAttribute('data-tree-canvas-link'))).toEqual([
      'highlighted',
      'highlighted',
      'muted'
    ]);
  });

  it('draws, in focus mode, only the links of the item selected or under the pointer', () => {
    const links = [
      { id: 'page-inside', from: 'page', to: 'inside' },
      { id: 'folder-page', from: 'folder', to: 'page' }
    ];
    const { container } = renderCanvas({ links, linkMode: 'focus' });
    const drawn = () =>
      [...container.querySelectorAll('[data-tree-canvas-link]')].map(link =>
        link.getAttribute('data-tree-canvas-link')
      );

    expect(drawn()).toEqual([]);

    fireEvent.pointerEnter(container.querySelector('[data-tree-canvas-node="inside"]') as Element);
    expect(drawn()).toEqual(['highlighted']);

    fireEvent.pointerLeave(container.querySelector('[data-tree-canvas-node="inside"]') as Element);
    expect(drawn()).toEqual([]);
  });

  it('brings forward the links an item says are its own, a chain past its neighbours included', () => {
    const links = [
      { id: 'a', from: 'page', to: 'inside' },
      { id: 'b', from: 'inside', to: 'folder' }
    ];
    const { container } = renderCanvas({
      links,
      selectedId: 'page',
      linksOf: id => new Set(id === 'page' ? ['a', 'b'] : [])
    });

    expect(
      [...container.querySelectorAll('[data-tree-canvas-link]')].map(link => link.getAttribute('data-tree-canvas-link'))
    ).toEqual(['highlighted', 'highlighted']);
  });

  it('singles out, inside a selection, the links of the item under the pointer — light running along them — and the rest step back', () => {
    const links = [
      { id: 'page-inside', from: 'page', to: 'inside' },
      { id: 'page-folder', from: 'page', to: 'folder' }
    ];
    const { container } = renderCanvas({ links, selectedId: 'page' });
    const presence = () =>
      [...container.querySelectorAll('[data-tree-canvas-link]')].map(link =>
        link.getAttribute('data-tree-canvas-link')
      );

    expect(presence()).toEqual(['highlighted', 'highlighted']);
    fireEvent.pointerEnter(container.querySelector('[data-tree-canvas-node="inside"]') as Element);
    expect(presence()).toEqual(['emphasized', 'normal']);
    // The one pointed at marches, with its glow; every link brought forward carries a pulse along it.
    expect(container.querySelectorAll('.tree-canvas-march')).toHaveLength(1);
    expect(container.querySelectorAll('.tree-canvas-glow')).toHaveLength(1);
    expect(container.querySelectorAll('.tree-canvas-pulse-fast')).toHaveLength(1);
    expect(container.querySelectorAll('.tree-canvas-pulse')).toHaveLength(0);
  });

  it('fits everything in view again when asked to — a zoom of the author’s undone — and not before', () => {
    const { rerender } = renderCanvas({ fitKey: 'all' });
    fireEvent.keyDown(screen.getByTestId('canvas'), { key: '+' });
    expect(screen.getByText('120%')).toBeDefined();

    const again = (fitKey: string) =>
      rerender(
        <TreeCanvas<string>
          testId="canvas"
          items={items}
          renderNode={item => <span>{item.data}</span>}
          {...SIZE}
          fitKey={fitKey}
        />
      );
    again('all');
    expect(screen.getByText('120%')).toBeDefined();
    const layer = () => document.querySelector('.tree-canvas-enter');
    const before = layer();
    again('one');
    // jsdom lays nothing out: a fit there is the canvas at its starting zoom.
    expect(screen.getByText('100%')).toBeDefined();
    // Drawn anew, as one — never every piece easing from where it was.
    expect(layer()).not.toBe(before);
    expect(layer()?.getAttribute('data-fit-key')).toBe('one');
  });

  it('moves an item dropped onto a container into it, and nothing dropped onto nothing', () => {
    const onMove = vi.fn();
    renderCanvas({ onMove });
    // The top-level page heads the leaves' column at x 32; the folder holding `inside` follows at x 168.
    const page = { x: PADDING + 32 + 10, y: PADDING + 10 };
    const folder = { x: PADDING + 168 + 10, y: PADDING + 10 };

    fireEvent.pointerDown(screen.getByText('Page'), { button: 0, clientX: page.x, clientY: page.y });
    pointer('pointermove', folder.x, folder.y);
    expect(screen.getByText('Folder — drop here', { exact: false })).toBeDefined();
    pointer('pointerup', folder.x, folder.y);
    expect(onMove).toHaveBeenCalledWith('page', 'folder');

    onMove.mockClear();
    fireEvent.pointerDown(screen.getByText('Page'), { button: 0, clientX: page.x, clientY: page.y });
    pointer('pointermove', 900, 900);
    pointer('pointerup', 900, 900);
    expect(onMove).not.toHaveBeenCalled();
  });

  it('never drops a container into itself, and offers the top level only to what lives in one', () => {
    const onMove = vi.fn();
    renderCanvas({ onMove });
    const folder = { x: PADDING + 168 + 10, y: PADDING + 10 };

    fireEvent.pointerDown(screen.getByText('Folder'), { button: 0, clientX: folder.x, clientY: folder.y });
    pointer('pointermove', folder.x + 20, folder.y);
    expect(screen.queryByText('Move to the top level')).toBeNull();
    pointer('pointerup', folder.x + 20, folder.y);
    expect(onMove).not.toHaveBeenCalled();

    const inside = { x: PADDING + 184 + 10, y: PADDING + 80 + 10 };
    fireEvent.pointerDown(screen.getByText('Inside'), { button: 0, clientX: inside.x, clientY: inside.y });
    pointer('pointermove', inside.x + 30, inside.y);
    expect(screen.getByText('Move to the top level')).toBeDefined();
    pointer('pointerup', inside.x + 30, inside.y);
  });

  it('folds a branch away and back, with a button that says how many it holds', () => {
    const onToggleCollapsed = vi.fn();
    const { rerender } = renderCanvas({ onToggleCollapsed });

    fireEvent.click(screen.getByTitle('Fold'));
    expect(onToggleCollapsed).toHaveBeenCalledWith('folder');

    rerender(
      <TreeCanvas<string>
        items={items}
        renderNode={item => <span>{item.data}</span>}
        {...SIZE}
        collapsedIds={['folder']}
        onToggleCollapsed={onToggleCollapsed}
      />
    );
    expect(screen.queryByText('Inside')).toBeNull();
    expect(screen.getByTitle('Show the 1 inside')).toBeDefined();
  });

  it('walks the tree with the arrows, and opens what is selected with Enter or a double click', () => {
    const onSelect = vi.fn();
    const onActivate = vi.fn();
    const { rerender } = renderCanvas({ selectedId: 'folder', onSelect, onActivate });
    const tree = screen.getByRole('tree');

    fireEvent.keyDown(tree, { key: 'ArrowDown' });
    expect(onSelect).toHaveBeenLastCalledWith('inside');
    fireEvent.keyDown(tree, { key: 'ArrowLeft' });
    expect(onSelect).toHaveBeenLastCalledWith('page');
    fireEvent.keyDown(tree, { key: 'Enter' });
    expect(onActivate).toHaveBeenLastCalledWith('folder');

    rerender(
      <TreeCanvas<string>
        items={items}
        renderNode={item => <span>{item.data}</span>}
        {...SIZE}
        selectedId="inside"
        onSelect={onSelect}
        onActivate={onActivate}
      />
    );
    fireEvent.keyDown(screen.getByRole('tree'), { key: 'ArrowUp' });
    expect(onSelect).toHaveBeenLastCalledWith('folder');
    fireEvent.doubleClick(screen.getByText('Inside'));
    expect(onActivate).toHaveBeenLastCalledWith('inside');
  });

  it('dims everything a search did not find', () => {
    renderCanvas({ highlightIds: new Set(['page']) });

    expect(screen.getByText('Folder — dimmed')).toBeDefined();
    expect(screen.queryByText('Page — dimmed')).toBeNull();
    expect(document.querySelector('[data-tree-canvas-node="folder"]')?.getAttribute('data-dimmed')).toBe('true');
    expect(document.querySelector('[data-tree-canvas-node="page"]')?.hasAttribute('data-dimmed')).toBe(false);
  });
});
