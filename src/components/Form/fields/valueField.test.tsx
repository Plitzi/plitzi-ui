import { fireEvent, render, waitFor } from '@testing-library/react';
import { useCallback } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import Form, { useForm } from '@components/Form';

const schema = z.object({ title: z.string().min(1, 'Say its title'), about: z.string(), size: z.string() });

type Values = z.infer<typeof schema>;
type FieldsProps = { defaults: Values; onSubmit: (values: Values) => void; onTitle?: (value: string) => void };

const Fields = ({ defaults, onSubmit, onTitle }: FieldsProps) => {
  const form = useForm({ defaultValues: defaults, config: { schema } });

  const handleSubmit = useCallback((values: Values) => onSubmit(values), [onSubmit]);

  return (
    <Form form={form} onSubmit={handleSubmit}>
      <Form.Body>
        <Form.Input name="title" label="Title" onChange={onTitle} />
        <Form.TextArea name="about" label="About" />
        <Form.Select name="size" label="Size">
          <option value="s">Small</option>
          <option value="l">Large</option>
        </Form.Select>
      </Form.Body>
      <Form.Footer>
        <button type="submit">Save</button>
      </Form.Footer>
    </Form>
  );
};

const draw = (defaults: Values, onTitle?: (value: string) => void) => {
  const onSubmit = vi.fn();
  const { container, getByText } = render(<Fields defaults={defaults} onSubmit={onSubmit} onTitle={onTitle} />);
  const [title, about, size] = ['title', 'about', 'size'].map(name => {
    const control = container.querySelector(`[name="${name}"]`);
    if (!control) {
      throw new Error(`No control named ${name}`);
    }

    return control as HTMLInputElement;
  });

  return { onSubmit, getByText, title, about, size, save: () => fireEvent.click(getByText('Save')) };
};

describe('a field whose control hands its value over as text', () => {
  it('shows what the form opens it with, and keeps what is written in it', async () => {
    const { onSubmit, title, about, size, save } = draw({ title: 'Menu', about: 'Of the day', size: 'l' });
    expect([title.value, about.value, size.value]).toEqual(['Menu', 'Of the day', 'l']);

    fireEvent.change(title, { target: { value: 'Dinner' } });
    fireEvent.change(about, { target: { value: 'Of tonight' } });
    fireEvent.change(size, { target: { value: 's' } });
    save();

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ title: 'Dinner', about: 'Of tonight', size: 's' });
    });
  });

  it('is one control as it is written in: it keeps the focus', () => {
    const { title } = draw({ title: '', about: '', size: 's' });
    title.focus();
    fireEvent.change(title, { target: { value: 'D' } });

    expect(title.isConnected).toBe(true);
    expect(document.activeElement).toBe(title);
  });

  it('tells its own onChange too, and shows its error', async () => {
    const onTitle = vi.fn();
    const { onSubmit, getByText, title, save } = draw({ title: 'Menu', about: '', size: 's' }, onTitle);
    fireEvent.change(title, { target: { value: '' } });
    expect(onTitle).toHaveBeenCalledWith('');

    save();
    await waitFor(() => {
      expect(getByText('Say its title')).toBeTruthy();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
