import { fireEvent, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import useFollowViewport from './useFollowViewport';

describe('useFollowViewport', () => {
  it('follows a scroll anywhere on the page and a resize, while active and mounted', () => {
    const follow = vi.fn();
    const { rerender, unmount } = renderHook(({ active }) => useFollowViewport(active, follow), {
      initialProps: { active: true }
    });

    // A scroll does not bubble: one of an inner list is heard on its way down.
    fireEvent.scroll(document.body);
    fireEvent(window, new Event('resize'));
    expect(follow).toHaveBeenCalledTimes(2);

    rerender({ active: false });
    fireEvent.scroll(document.body);
    expect(follow).toHaveBeenCalledTimes(2);

    rerender({ active: true });
    unmount();
    fireEvent(window, new Event('resize'));
    expect(follow).toHaveBeenCalledTimes(2);
  });
});
