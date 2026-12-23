import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import Modal from './Modal';

describe('Modal Tests', () => {
  it('Render Component', () => {
    render(<Modal />);
  });

  it('closes on Escape, without the key reaching the page behind it', () => {
    const onClose = vi.fn();
    const behind = vi.fn();
    document.addEventListener('keydown', behind);
    render(<Modal open onClose={onClose} />);

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(behind).not.toHaveBeenCalled();
    document.removeEventListener('keydown', behind);
  });

  it('closes only the innermost of two open modals', () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <>
        <Modal open onClose={outer} />
        <Modal open onClose={inner} />
      </>
    );

    fireEvent.keyDown(document.body, { key: 'Escape' });

    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('lets an open dropdown inside it take the Escape first', () => {
    const onClose = vi.fn();
    const { getByRole } = render(
      <Modal open onClose={onClose}>
        <Modal.Body>
          <button type="button" aria-expanded="true">
            Pick
          </button>
        </Modal.Body>
      </Modal>
    );

    fireEvent.keyDown(getByRole('button', { name: 'Pick' }), { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('takes the focus when it opens', () => {
    const { getByRole } = render(<Modal open onClose={vi.fn()} />);

    expect(document.activeElement).toBe(getByRole('dialog'));
  });

  it('is called by its title, starts on its first field, keeps Tab inside and gives the focus back', () => {
    const dialog = (open: boolean) => (
      <>
        <button type="button">New page</button>
        <Modal open={open} onClose={vi.fn()}>
          <Modal.Header>
            <h4>Add a page</h4>
          </Modal.Header>
          <Modal.Body>
            <input aria-label="Name" />
            <button type="button">Create</button>
          </Modal.Body>
        </Modal>
      </>
    );
    const { rerender } = render(dialog(false));
    const opener = screen.getByRole('button', { name: 'New page' });
    opener.focus();
    rerender(dialog(true));

    expect(screen.getByRole('dialog', { name: 'Add a page' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Name' }));

    const last = screen.getByRole('button', { name: 'Create' });
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(last);

    rerender(dialog(false));
    expect(document.activeElement).toBe(opener);
  });

  it('leaves other keys alone', () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} />);

    fireEvent.keyDown(document.body, { key: 'Enter' });

    expect(onClose).not.toHaveBeenCalled();
  });
});
