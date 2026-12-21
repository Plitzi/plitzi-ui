import { describe, expect, it } from 'vitest';

import AccordionStyles from './Accordion/Accordion.styles';
import AlertStyles from './Alert/Alert.styles';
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
 * One scale for what sits side by side: 26, 32 and 38px, a step of 6. sm was 34 — 8 above xs, 4 below md — and the
 * builder's header, all 32px, had none of the library's controls at its height. A badge stood 2px taller than the
 * button beside it, a select's words were a size larger than the input's beside it, and a list's rows grew by other
 * steps than a tree's: each was its own.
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

  it('a button is 26, 32 and 38px: its line, its padding and its border', () => {
    const height = (size: Size) => pick(ButtonStyles.root({ size }), /^(py-|text-(xs|sm)$|border$)/);

    expect(height('xs')).toEqual(['border', 'py-1', 'text-xs']);
    expect(height('sm')).toEqual(['border', 'py-1.25', 'text-sm']);
    expect(height('md')).toEqual(['border', 'py-2', 'text-sm']);
  });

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

describe('boxes of words', () => {
  // A notice beside a field had less room at its sides than the field (6px against 8) and the same corners at any size.
  it('an alert has a field’s room at its sides and a button’s corners at each size', () => {
    for (const size of SIZES) {
      expect(pick(AlertStyles.root({ size }), /^px-/)).toEqual(pick(InputStyles.inputContainer({ size }), /^px-/));
      expect(pick(AlertStyles.root({ size }), /^rounded-/)).toEqual(pick(ButtonStyles.root({ size }), /^rounded-/));
      expect(textOf(AlertStyles.root({ size }))).toEqual(textOf(ButtonStyles.root({ size })));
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

    // An accordion's header is a line too: a tree's row at each size.
    expect(pick(AccordionStyles.itemHeader({ size: 'xs' }), /^h-/)).toEqual(['h-6']);
    expect(pick(AccordionStyles.itemHeader({ size: 'sm' }), /^h-/)).toEqual(['h-7']);
    expect(pick(AccordionStyles.itemHeader({ size: 'md' }), /^h-/)).toEqual(['h-8']);
    expect(pick(TreeStyles.item({ size: 'xs' }), /^min-h-/)).toEqual(['min-h-6']);
    expect(pick(TreeStyles.item({ size: 'sm' }), /^min-h-/)).toEqual(['min-h-7']);
    expect(pick(TreeStyles.item({ size: 'md' }), /^min-h-/)).toEqual(['min-h-8']);
  });
});
