import cva from '@/helpers/cvaWrapper';

export const variantKeys = {
  placement: ['left', 'right', 'top', 'bottom'],
  border: ['solid', 'none'],
  padding: ['normal', 'none'],
  size: ['xs', 'md', 'sm', 'lg', 'custom'],
  active: [true, false]
} as const;

export const STYLES_COMPONENT_NAME = 'Sidebar';

export default {
  // Narrower on a narrow window (below 1280 px — `max-[1280px]` is `width < 1280px`, as the builder's panels read it):
  // 44 px still holds its 32-px entries, and the canvas gets the rest.
  // Important: a consumer's stylesheet loaded after this one may say `w-14` again, and would win a tie.
  root: cva(
    'flex flex-col gap-5 border-ui-line bg-ui-panel w-14 max-[1280px]:w-11! items-center overflow-y-auto shrink-0',
    {
      variants: {
        border: {
          solid: 'border-solid',
          none: ''
        },
        placement: {
          top: 'border-b',
          bottom: 'border-t',
          left: 'border-r',
          right: 'border-l'
        },
        padding: {
          normal: '',
          none: ''
        }
      },
      compoundVariants: [
        {
          placement: 'top',
          padding: 'normal',
          className: 'px-4'
        },
        {
          placement: 'bottom',
          padding: 'normal',
          className: 'px-4'
        },
        {
          placement: 'left',
          padding: 'normal',
          className: 'py-4'
        },
        {
          placement: 'right',
          padding: 'normal',
          className: 'py-4'
        }
      ],
      defaultVariants: {
        placement: 'left',
        border: 'solid',
        padding: 'normal'
      }
    }
  ),
  // A button to a keyboard: its ring when reached by Tab, in the brand's colour on either theme.
  icon: cva(
    'shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500/60 dark:focus-visible:ring-primary-400/60',
    {
      variants: {
        // The open entry reads at a glance: a tinted ground, not only a colour on a glyph.
        active: {
          true: 'bg-primary-50 dark:bg-primary-400/15',
          false: ''
        },
        size: {
          lg: 'h-10 w-10 rounded-lg',
          md: 'h-8 w-8 rounded-lg',
          sm: 'h-6 w-6 rounded-sm',
          xs: 'h-4 w-4 rounded-xs',
          custom: ''
        }
      },
      compoundVariants: [],
      defaultVariants: {
        size: 'md',
        active: false
      }
    }
  ),
  separator: cva('w-6 bg-ui-active h-px shrink-0')
};
