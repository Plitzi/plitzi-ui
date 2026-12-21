import { describe, expect, it } from 'vitest';

import BadgeStyles from './Badge.styles';
import ButtonStyles from '../Button/Button.styles';

/** The classes that make a control's height: its vertical padding, its line, its border. */
const heightOf = (classes: string): string[] =>
  classes
    .split(/\s+/)
    .filter(name => /^(py-|p-\d|text-(xs|sm|base)$|border$)/.test(name))
    .toSorted();

describe('Badge', () => {
  // A pill beside a button of the same size stood 2px taller: its padding was its own, and a solid one had no border.
  it('is as tall as a Button of the same size, solid or outlined', () => {
    for (const size of ['xs', 'sm'] as const) {
      const button = heightOf(ButtonStyles.root({ size }));

      expect(button).toEqual(size === 'xs' ? ['border', 'py-1', 'text-xs'] : ['border', 'py-1.5', 'text-sm']);
      expect(heightOf(BadgeStyles.root({ size, solid: true, intent: 'success' }))).toEqual(button);
      expect(heightOf(BadgeStyles.root({ size, solid: false, intent: 'default' }))).toEqual(button);
    }
  });
});
