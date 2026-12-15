import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Icon from './Icon';

describe('an icon', () => {
  // An `<i>` with a click alone: no keyboard reached it, and a screen reader said nothing of it.
  it('that does something is a button named by its title, which Enter and Space press', () => {
    const onClick = vi.fn();
    render(<Icon icon="fa-solid fa-gear" title="Settings" onClick={onClick} />);

    const button = screen.getByRole('button', { name: 'Settings' });
    expect(button.getAttribute('tabindex')).toBe('0');

    fireEvent.keyDown(button, { key: 'Enter' });
    fireEvent.keyDown(button, { key: ' ' });
    fireEvent.keyDown(button, { key: 'a' });

    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('keeps the role, name and keys it is given, and is no button when it does nothing', () => {
    const onKeyDown = vi.fn();
    render(
      <>
        <Icon
          icon="fa-solid fa-trash"
          title="Delete"
          aria-label="Delete the page"
          onClick={vi.fn()}
          onKeyDown={onKeyDown}
        />
        <Icon icon="fa-solid fa-star" title="Favourite" testId="still" />
      </>
    );

    fireEvent.keyDown(screen.getByRole('button', { name: 'Delete the page' }), { key: 'Enter' });

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('still').getAttribute('role')).toBeNull();
  });

  it('disabled, is left out of the tab order and said so', () => {
    render(<Icon icon="fa-solid fa-gear" title="Settings" disabled onClick={vi.fn()} />);

    const button = screen.getByRole('button', { name: 'Settings' });
    expect(button.getAttribute('tabindex')).toBe('-1');
    expect(button.getAttribute('aria-disabled')).toBe('true');
  });
});
