import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import Button from './Button';

describe('Button Tests', () => {
  it('Render Component', () => {
    render(<Button>Button</Button>);

    const description = screen.getByText('Button');
    expect(description).toBeDefined();
  });

  // It drew the last text alone and no number at all: a row of font weights was a row of blank buttons.
  it('draws a label of words, values and numbers whole, and names the button by it', () => {
    const count = 3;
    const name = 'Geist';
    const { rerender } = render(<Button>{count}</Button>);
    expect(screen.getByRole('button', { name: '3' })).toBeDefined();

    rerender(
      <Button iconPlacement="before">
        <Button.Icon icon="fa-solid fa-plus" />
        Add {count} of {name}
      </Button>
    );
    expect(screen.getByRole('button', { name: 'Add 3 of Geist' }).querySelector('i, svg')).not.toBeNull();
  });

  it('keeps every element it was given, in order', () => {
    render(
      <Button>
        <b>Save</b>
        {false}
        <span>now</span>
      </Button>
    );
    expect(screen.getByRole('button').textContent).toBe('Savenow');
  });
});
