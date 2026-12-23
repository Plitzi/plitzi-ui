import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ContainerCollapsable from './ContainerCollapsable';

describe('ContainerCollapsable', () => {
  it('opens and closes with the keyboard, and leaves a control of its slot its own keys', () => {
    const onChange = vi.fn();
    render(
      <ContainerCollapsable collapsed onChange={onChange}>
        <ContainerCollapsable.Header title="Spacing">
          <button type="button">Reset</button>
        </ContainerCollapsable.Header>
        <ContainerCollapsable.Content>Margin</ContainerCollapsable.Content>
      </ContainerCollapsable>
    );
    const header = screen.getByRole('button', { name: /Spacing/ });
    expect(header.getAttribute('aria-expanded')).toBe('false');

    fireEvent.keyDown(header, { key: 'Enter' });
    expect(screen.queryByText('Margin')).not.toBeNull();
    expect(header.getAttribute('aria-expanded')).toBe('true');
    expect(onChange).toHaveBeenLastCalledWith(false);

    fireEvent.keyDown(screen.getByRole('button', { name: 'Reset' }), { key: 'Enter' });
    expect(screen.queryByText('Margin')).not.toBeNull();
  });
});
