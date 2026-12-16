import { fireEvent, render } from '@testing-library/react';
import { useCallback } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import Form, { useForm } from '@components/Form';

const schema = z.object({ beta: z.boolean(), agree: z.boolean() });

type Values = z.infer<typeof schema>;

const Toggles = ({ defaults, onSubmit }: { defaults: Values; onSubmit: (values: Values) => void }) => {
  const form = useForm({ defaultValues: defaults, config: { schema } });

  const handleSubmit = useCallback((values: Values) => onSubmit(values), [onSubmit]);

  return (
    <Form form={form} onSubmit={handleSubmit}>
      <Form.Body>
        <Form.Switch name="beta" label="Beta" />
        <Form.Checkbox name="agree" label="Agree" />
      </Form.Body>
      <Form.Footer>
        <button type="submit">Save</button>
      </Form.Footer>
    </Form>
  );
};

/**
 * A switch and a checkbox show the state their field holds, and hold the state they show: a switch opened on `true`
 * showed off, and a checkbox put the change event itself in its field.
 */
describe('Form.Switch and Form.Checkbox', () => {
  it('show the state the form opens them with, and keep what they are turned to', async () => {
    const onSubmit = vi.fn();
    const { container, getByText } = render(<Toggles defaults={{ beta: true, agree: false }} onSubmit={onSubmit} />);
    const [beta, agree] = [...container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];

    expect(beta.checked).toBe(true);
    expect(agree.checked).toBe(false);

    fireEvent.click(beta);
    fireEvent.click(agree);
    fireEvent.click(getByText('Save'));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());

    expect(onSubmit.mock.calls[0][0]).toEqual({ beta: false, agree: true });
    expect(beta.checked).toBe(false);
    expect(agree.checked).toBe(true);
  });
});
