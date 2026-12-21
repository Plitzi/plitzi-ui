import cva from '@/helpers/cvaWrapper';

export const variantKeys = {
  intent: ['primary', 'custom'],
  size: ['md', 'sm', 'xs', 'custom'],
  error: [true, false],
  disabled: [true, false]
} as const;

export const STYLES_COMPONENT_NAME = 'Select';

export default {
  input: cva('py-0 pl-0 border-0 outline-none focus:ring-0 w-full truncate', {
    variants: {
      intent: {
        primary: 'bg-ui-raised text-ui-fg',
        custom: ''
      },
      error: {
        true: '',
        false: ''
      },
      disabled: {
        true: 'cursor-not-allowed',
        false: ''
      },
      size: {
        // A native select is as tall as its font's metrics, not its line: held to the line, it is a field's height in
        // any font (31px under the builder's where an input beside it was 32).
        md: 'h-5 text-sm pr-8 bg-size-[1.75rem_1.75rem] bg-position-[right_0rem_center]',
        sm: 'h-5 text-sm pr-6 bg-size-[1.5rem_1.5rem] bg-position-[right_0rem_center]',
        xs: 'h-4 text-xs pr-4 bg-size-[1.25rem_1.25rem] bg-position-[right_0rem_center]',
        custom: ''
      }
    },
    compoundVariants: [],
    defaultVariants: {
      intent: 'primary',
      size: 'md',
      error: false,
      disabled: false
    }
  })
};
