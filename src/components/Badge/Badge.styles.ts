import cva from '@/helpers/cvaWrapper';

export const variantKeys = {
  intent: ['default', 'success', 'error', 'warning', 'info', 'custom'],
  size: ['xs', 'sm', 'md', 'lg', 'xl'],
  solid: [true, false]
} as const;

export const STYLES_COMPONENT_NAME = 'Badge';

export default {
  root: cva('flex relative rounded-sm', {
    variants: {
      intent: {
        default: '',
        success: '',
        error: '',
        warning: '',
        info: '',
        custom: ''
      },
      size: {
        // As tall as a Button of the same size beside it: its padding, its line, and a border on every badge.
        xs: 'py-1 px-2 text-xs gap-1',
        sm: 'py-1.5 px-3 text-sm gap-1.5',
        md: 'p-2.5 gap-2.5',
        lg: 'p-3 gap-3',
        xl: 'p-4 gap-4'
      },
      solid: {
        // A solid badge draws its border in no colour: one height with an outlined one, whose border is its intent's.
        true: 'border border-transparent',
        false: ''
      }
    },
    compoundVariants: [
      { solid: true, intent: 'default', className: 'bg-ui-line-strong' },
      {
        solid: false,
        intent: 'default',
        className: 'bg-gray-500/10 border-ui-line-strong border text-ui-fg-muted dark:bg-ui-line-strong/20'
      },
      { solid: true, intent: 'info', className: 'bg-blue-400 dark:bg-blue-600' },
      {
        solid: false,
        intent: 'info',
        className: 'bg-blue-500/10 border-blue-500 border text-blue-600 dark:bg-blue-500/20 dark:text-blue-400'
      },
      { solid: true, intent: 'success', className: 'bg-green-400 dark:bg-green-600' },
      {
        solid: false,
        intent: 'success',
        className: 'bg-green-500/10 border-green-500 border text-green-600 dark:bg-green-500/20 dark:text-green-400'
      },
      { solid: true, intent: 'warning', className: 'bg-orange-400 dark:bg-orange-600' },
      {
        solid: false,
        intent: 'warning',
        className:
          'bg-orange-500/10 border-orange-500 border text-orange-600 dark:bg-orange-500/20 dark:text-orange-400'
      },
      { solid: true, intent: 'error', className: 'bg-red-400 dark:bg-red-600' },
      {
        solid: false,
        intent: 'error',
        className: 'bg-red-500/10 border-red-500 border text-red-600 dark:bg-red-500/20 dark:text-red-400'
      }
    ],
    defaultVariants: {
      intent: 'success',
      size: 'md',
      solid: true
    }
  }),
  iconContainer: cva('flex items-center', {
    variants: {
      size: {
        xs: '',
        sm: '',
        md: '',
        lg: '',
        xl: ''
      }
    },
    compoundVariants: [],
    defaultVariants: {
      size: 'md'
    }
  }),
  icon: cva('', {
    variants: {
      intent: {
        default: '',
        success: '',
        error: '',
        warning: '',
        info: ''
      },
      size: {
        xs: '',
        sm: '',
        md: '',
        lg: '',
        xl: ''
      }
    },
    compoundVariants: [],
    defaultVariants: {
      intent: 'default',
      size: 'md'
    }
  }),
  content: cva('grow basis-0 min-w-0')
};
