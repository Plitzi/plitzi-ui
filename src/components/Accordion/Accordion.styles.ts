import { cva } from 'class-variance-authority';

export const variantKeys = {
  intent: ['default'],
  grow: [true, false],
  size: ['xs', 'md', 'sm', 'lg', 'custom']
} as const;

export const STYLES_COMPONENT_NAME = 'Accordion';

export default {
  root: cva('overflow-auto', {
    variants: {
      intent: {
        default: []
      }
    },
    compoundVariants: [],
    defaultVariants: {
      intent: 'default'
    }
  }),
  item: cva('border-b border-ui-line last:border-b-0'),
  itemHeader: cva(
    'flex items-center justify-between font-semibold cursor-pointer select-none transition-colors duration-150 hover:bg-ui-hover text-ui-fg',
    {
      variants: {
        size: {
          // A list's rows, and a step more at lg: a header is a line, not a field.
          xs: 'px-1.5 py-1 text-xs h-6',
          sm: 'px-2 py-1 text-sm h-7',
          md: 'px-3 py-1.5 text-sm h-8',
          lg: 'px-3 py-2 text-base h-10',
          custom: ''
        }
      },
      compoundVariants: [],
      defaultVariants: {
        size: 'lg'
      }
    }
  ),
  itemHeaderSlot: cva('min-w-0 truncate'),
  itemHeaderIcon: cva(
    'flex items-center justify-center w-4 h-4 shrink-0 text-ui-fg-subtle transition-transform duration-150'
  ),
  itemHeaderIconError: cva('flex items-center justify-center text-red-500 dark:text-red-400'),
  itemHeaderIconWarning: cva('flex items-center justify-center text-orange-500 dark:text-orange-400'),
  itemContent: cva('flex', {
    variants: {
      grow: {
        true: 'overflow-auto basis-0 grow',
        false: ''
      }
    },
    compoundVariants: [],
    defaultVariants: {
      grow: true
    }
  }),
  // An 8px strip straddling the line between two items — over both, so it is grabbed from either side — whose line
  // shows on hover: a 4px one hidden until under the pointer was missed more often than found.
  itemDivider: cva(
    'relative z-10 -my-1 h-2 w-full shrink-0 cursor-row-resize touch-none before:absolute before:inset-x-0 before:top-1/2 before:h-0.5 before:-translate-y-1/2 before:bg-primary-400 before:opacity-0 before:transition-opacity before:duration-200 hover:before:opacity-100'
  )
};
