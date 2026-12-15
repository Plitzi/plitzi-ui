import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';

import Accordion from './Accordion';

const item = (id: string) => (
  <Accordion.Item key={id} id={id}>
    <Accordion.Item.Header title={id} />
    <Accordion.Item.Content>{id}</Accordion.Item.Content>
  </Accordion.Item>
);

describe('Accordion tests', () => {
  it('Renders Accordion Component', () => {
    render(<Accordion />);
    expect(Accordion).toBeDefined();
  });

  // A popup's side panels closed and opened again one by one: the first, alone, had nothing to resize against, and
  // kept no divider once the next joined — none could be resized until a reload, where they mounted together.
  it('gives a panel its divider once another opens after it', () => {
    const { rerender } = render(
      <Accordion multi alwaysOpen grow defaultValue={['a']}>
        {[item('a')]}
      </Accordion>
    );
    expect(screen.queryByRole('separator')).toBeNull();

    rerender(
      <Accordion multi alwaysOpen grow defaultValue={['a', 'b']}>
        {[item('a'), item('b')]}
      </Accordion>
    );
    expect(screen.getAllByRole('separator')).toHaveLength(1);

    rerender(
      <Accordion multi alwaysOpen grow defaultValue={['a']}>
        {[item('a')]}
      </Accordion>
    );
    expect(screen.queryByRole('separator')).toBeNull();
  });
});
