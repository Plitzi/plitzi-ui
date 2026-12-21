import cva from '@/helpers/cvaWrapper';

export const variantKeys = {
  active: [true, false],
  size: ['xs', 'sm', 'md', 'custom']
} as const;

export const STYLES_COMPONENT_NAME = 'ContainerTabs';

export default {
  root: cva('flex flex-col'),
  content: cva('flex'),
  tabs: cva('flex bg-ui-raised border border-ui-line rounded-lg p-1 select-none gap-0.5'),
  tab: cva(
    'flex items-center justify-center rounded-md basis-0 grow cursor-pointer px-3 font-medium transition-colors duration-150 select-none',
    {
      variants: {
        active: {
          true: 'bg-ui-active text-ui-fg shadow-sm',
          false: 'text-ui-fg-subtle hover:text-ui-fg'
        },
        size: {
          // A step per size, as a list's rows have: sm and md were one height.
          md: 'py-1.5 text-sm',
          sm: 'py-1 text-sm',
          xs: 'py-1 text-xs',
          custom: 'py-1 text-sm'
        }
      },
      compoundVariants: [],
      defaultVariants: {
        active: false,
        size: 'md'
      }
    }
  )
};
