import { describe, expect, it } from 'vitest';

import BadgeStyles from './Badge/Badge.styles';
import ButtonStyles from './Button/Button.styles';
import ColorPickerStyles from './ColorPicker/ColorPicker.styles';
import ContainerTabsStyles from './ContainerTabs/ContainerTabs.styles';
import InputStyles from './Input/Input.styles';
import MetricInputStyles from './MetricInput/MetricInput.styles';
import SelectStyles from './Select/Select.styles';
import Select2Styles from './Select2/Select2.styles';
import TextAreaStyles from './TextArea/TextArea.styles';
import TreeStyles from './Tree/Tree.styles';

/**
 * One scale for what sits side by side. A badge stood 2px taller than the button beside it, a select's words were a
 * size larger than the input's beside it, and a list's rows grew by other steps than a tree's: each was its own.
 */

const SIZES = ['xs', 'sm', 'md'] as const;
type Size = (typeof SIZES)[number];

const pick = (classes: string, pattern: RegExp): string[] =>
  classes
    .split(/\s+/)
    .filter(name => pattern.test(name))
    .toSorted();
const textOf = (classes: string): string[] => pick(classes, /^text-(xs|sm|base|lg)$/);
const paddingYOf = (classes: string): string[] => pick(classes, /^(py|p)-[\d.]+$/);

describe('controls side by side', () => {
  const button = (size: Size) => ButtonStyles.root({ size });

  it('a badge is a button’s height, padding and corners at each size, solid or outlined', () => {
    for (const size of SIZES) {
      const shape = (classes: string) => pick(classes, /^(py-|px-|text-(xs|sm|base)$|border$|rounded-)/);
      expect(shape(BadgeStyles.root({ size, solid: true, intent: 'success' }))).toEqual(shape(button(size)));
      expect(shape(BadgeStyles.root({ size, solid: false, intent: 'default' }))).toEqual(shape(button(size)));
    }
  });

  it('every field’s words are a button’s size at each size', () => {
    for (const size of SIZES) {
      const words = textOf(button(size));
      expect(textOf(InputStyles.input({ size }))).toEqual(words);
      // What a field draws besides an <input> — a select's chosen option — takes the field's own size.
      expect(textOf(InputStyles.root({ size }))).toEqual(words);
      expect(textOf(MetricInputStyles.input({ size }))).toEqual(words);
      expect(textOf(SelectStyles.input({ size }))).toEqual(words);
      expect(textOf(Select2Styles.root({ size }))).toEqual(words);
      expect(textOf(ColorPickerStyles.input({ size }))).toEqual(words);
      expect(textOf(TextAreaStyles.input({ size }))).toEqual(words);
    }
  });

  it('every field’s box is an input’s at each size', () => {
    for (const size of SIZES) {
      const box = (classes: string) => pick(classes, /^(py-|px-|border$|rounded-)/);
      expect(box(MetricInputStyles.inputContainer({ size }))).toEqual(box(InputStyles.inputContainer({ size })));
    }
  });
});

describe('rows of a list', () => {
  // A tree's rows are 24, 28 and 32px: a list's and a tab bar's step with them.
  it('a list’s rows, its messages and a tab step as a tree’s rows do', () => {
    const rows: Record<Size, string[]> = { xs: ['py-1'], sm: ['py-1'], md: ['py-1.5'] };
    for (const size of SIZES) {
      expect(paddingYOf(Select2Styles.listItem({ size }))).toEqual(rows[size]);
      expect(paddingYOf(Select2Styles.listMessage({ size }))).toEqual(rows[size]);
      expect(paddingYOf(ContainerTabsStyles.tab({ size }))).toEqual(rows[size]);
      expect(textOf(Select2Styles.listItem({ size }))).toEqual(textOf(ContainerTabsStyles.tab({ size })));
    }

    expect(pick(TreeStyles.item({ size: 'xs' }), /^min-h-/)).toEqual(['min-h-6']);
    expect(pick(TreeStyles.item({ size: 'sm' }), /^min-h-/)).toEqual(['min-h-7']);
    expect(pick(TreeStyles.item({ size: 'md' }), /^min-h-/)).toEqual(['min-h-8']);
  });
});
