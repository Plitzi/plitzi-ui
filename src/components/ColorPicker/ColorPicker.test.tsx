import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';

import ColorPicker from './ColorPicker';
import { isValidVariable } from './ColorPickerHelper';

describe('ColorPicker Tests', () => {
  afterEach(() => vi.unstubAllGlobals());

  // Tabbing through a field holding `light-dark(…)`, `currentColor` or `auto` wrote white over it.
  it('writes nothing when it is only passed through', () => {
    const onChange = vi.fn();
    render(<ColorPicker label="Text" value="light-dark(#333, #eee)" onChange={onChange} />);
    fireEvent.focus(screen.getByLabelText('Text'));
    fireEvent.blur(screen.getByLabelText('Text'));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Text')).toHaveValue('light-dark(#333, #eee)');
  });

  it('goes back to the colour it had when what is typed is none', () => {
    const onChange = vi.fn();
    render(<ColorPicker label="Text" value="#ff0000" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'nothing' } });
    fireEvent.blur(screen.getByLabelText('Text'));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Text')).toHaveValue('#ff0000');
  });

  it('takes and paints a colour the browser knows and the picker does not', () => {
    vi.stubGlobal('CSS', { supports: (_: string, value: string) => value.startsWith('oklch(') });
    const onChange = vi.fn();
    render(<ColorPicker label="Text" value="#ff0000" onChange={onChange} />);
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'oklch(0.7 0.1 200)' } });
    fireEvent.blur(screen.getByLabelText('Text'));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('oklch(0.7 0.1 200)');
  });

  it('Render Component', () => {
    render(<ColorPicker />);

    const alpha = screen.getByText('A: 100%');
    expect(alpha).toBeDefined();
  });

  it('offers the site’s own colours, and writes the one chosen as it is named', () => {
    const onChange = vi.fn();
    render(
      <ColorPicker
        label="Text"
        value="#ff0000"
        swatches={[{ label: 'accent', value: 'var(--accent)', color: '#6d28d9' }]}
        onChange={onChange}
      />
    );
    fireEvent.keyDown(screen.getByRole('button', { name: 'Open the colour picker' }), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'accent' }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('var(--accent)');
    expect(screen.getByLabelText('Text')).toHaveValue('var(--accent)');
  });

  it('labels its input', () => {
    render(<ColorPicker label="Background" />);

    expect(screen.getByLabelText('Background')).toBe(screen.getByRole('textbox'));
  });

  it('keeps the id it is given', () => {
    render(<ColorPicker id="background" label="Background" />);

    expect(screen.getByLabelText('Background')).toHaveAttribute('id', 'background');
  });

  // A variable is a colour only the consumer can read: its swatch shows the colour it is said to be, none when unsaid.
  it('paints a variable it cannot read as the colour it is given for it', () => {
    const { container, rerender } = render(<ColorPicker allowVariables value="var(--brand)" displayColor="#ff0000" />);
    const painted = () =>
      [...container.querySelectorAll<HTMLElement>('div[style]')].map(swatch => swatch.style.backgroundColor);

    expect(painted()).toEqual(['rgb(255, 0, 0)', 'rgb(255, 0, 0)']);

    rerender(<ColorPicker allowVariables value="var(--brand)" />);
    expect(painted().filter(Boolean)).toEqual([]);
  });

  it('takes no typing when disabled', () => {
    render(<ColorPicker label="Background" disabled />);

    expect(screen.getByLabelText('Background')).toBeDisabled();
  });

  it('describes its input with the error message', () => {
    render(<ColorPicker label="Background" error="Not a colour" />);

    const input = screen.getByLabelText('Background');
    expect(input).toHaveAccessibleDescription('Not a colour');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('isValidVariable', () => {
  it('accepts valid HEX colors', () => {
    expect(isValidVariable('#fff')).toBe(true);
    expect(isValidVariable('#ffffff')).toBe(true);
    expect(isValidVariable('#ffffffff')).toBe(true);
  });

  it('rejects invalid HEX colors', () => {
    expect(isValidVariable('#ff')).toBe(false);
    expect(isValidVariable('#fffff')).toBe(false);
    expect(isValidVariable('#ggg')).toBe(false);
  });

  it('accepts CSS variables with var()', () => {
    expect(isValidVariable('var(--primary)')).toBe(true);
    expect(isValidVariable('var(--primary-color)')).toBe(true);
  });

  it('accepts direct CSS variables', () => {
    expect(isValidVariable('--primary')).toBe(true);
    expect(isValidVariable('--primary_color')).toBe(true);
  });

  it('rejects invalid CSS variable syntax', () => {
    expect(isValidVariable('var(primary)')).toBe(false);
    expect(isValidVariable('--primary color')).toBe(false);
    expect(isValidVariable('var(--primary')).toBe(false);
  });

  it('rejects non-HEX color formats even if tinycolor supports them', () => {
    expect(isValidVariable('rgb(0,0,0)')).toBe(false);
    expect(isValidVariable('hsl(0, 0%, 0%)')).toBe(false);
    expect(isValidVariable('red')).toBe(false);
  });

  it('trims whitespace correctly', () => {
    expect(isValidVariable('  #fff ')).toBe(true);
    expect(isValidVariable(' var(--color) ')).toBe(true);
  });

  it('rejects empty or random values', () => {
    expect(isValidVariable('')).toBe(false);
    expect(isValidVariable(' ')).toBe(false);
    expect(isValidVariable('test')).toBe(false);
  });

  describe('isValidVariable – mixed invalid formats', () => {
    it('rejects rgb/hsl mixed with CSS variables', () => {
      expect(isValidVariable('rgb(var(--r),0,0)')).toBe(false);
      expect(isValidVariable('rgba(var(--r),0,0,1)')).toBe(false);
      expect(isValidVariable('hsl(var(--h), 50%, 50%)')).toBe(false);
      expect(isValidVariable('hsla(var(--h), 50%, 50%, 1)')).toBe(false);
    });

    it('rejects HEX mixed with CSS variables', () => {
      expect(isValidVariable('#ffvar(--a)')).toBe(false);
      expect(isValidVariable('#ff--color')).toBe(false);
    });

    it('rejects nested or malformed var()', () => {
      expect(isValidVariable('var(var(--color))')).toBe(false);
      expect(isValidVariable('var(--color, #fff)')).toBe(false);
    });
  });
});
