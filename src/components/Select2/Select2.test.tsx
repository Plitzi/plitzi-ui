import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, describe, it, expect, vi } from 'vitest';

import Select2 from './Select2';

const STATES = [
  { value: 'hover', label: 'Hover' },
  { value: 'focus', label: 'Focus' },
  { value: 'off', label: 'Off', disabled: true }
];

const trigger = () => screen.getByRole('combobox', { name: 'State' });

const search = () => screen.getByRole('combobox', { name: 'Search...' });

const shownActive = () => {
  const id = search().getAttribute('aria-activedescendant');

  return id ? document.getElementById(id)?.textContent : undefined;
};

describe('Select2 Tests', () => {
  beforeAll(() => {
    // jsdom lays nothing out, so it scrolls nothing.
    Element.prototype.scrollIntoView = () => undefined;
  });

  it('Render Component', () => {
    const { baseElement } = render(<Select2 options={[{ value: 'hello', label: 'Hello' }]} />);

    expect(baseElement).toBeTruthy();
  });

  it('is opened, walked and chosen from with the keyboard, and gives the focus back', () => {
    const onChange = vi.fn();
    render(<Select2 options={STATES} placeholder="State" onChange={onChange} />);
    expect(trigger().tabIndex).toBe(0);
    trigger().focus();

    fireEvent.keyDown(trigger(), { key: 'ArrowDown' });
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(search());

    fireEvent.keyDown(search(), { key: 'ArrowDown' });
    fireEvent.keyDown(search(), { key: 'ArrowDown' });
    expect(shownActive()).toBe('Focus');
    // A disabled option is passed over.
    fireEvent.keyDown(search(), { key: 'ArrowDown' });
    expect(shownActive()).toBe('Hover');

    fireEvent.keyDown(search(), { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith(STATES[0]);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger());
  });

  it('takes the first found of what is typed, and creates it where it can', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Select2 options={STATES} placeholder="State" onChange={onChange} />);
    fireEvent.click(trigger());
    fireEvent.change(search(), { target: { value: 'foc' } });
    fireEvent.keyDown(search(), { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith(STATES[1]);

    rerender(<Select2 options={STATES} placeholder="State" allowCreateOptions onChange={onChange} />);
    fireEvent.click(trigger());
    fireEvent.change(search(), { target: { value: 'foc' } });
    fireEvent.keyDown(search(), { key: 'Enter' });
    expect(onChange).toHaveBeenLastCalledWith({ value: 'foc', label: 'foc' });
  });

  it('closes with Escape where there is nothing to search in', () => {
    render(<Select2 options={STATES} placeholder="State" isSearchable={false} />);
    trigger().focus();
    fireEvent.keyDown(trigger(), { key: 'Enter' });
    expect(screen.getAllByRole('option')).toHaveLength(3);
    fireEvent.keyDown(trigger(), { key: 'Escape' });

    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(document.activeElement).toBe(trigger());
  });
});
