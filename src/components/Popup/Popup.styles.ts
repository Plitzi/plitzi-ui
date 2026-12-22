import cva from '@/helpers/cvaWrapper';

export const variantKeys = {
  placement: ['left', 'right', 'floating'],
  size: ['xs', 'md', 'sm', 'lg', 'custom'],
  expanded: [true, false]
} as const;

export const STYLES_COMPONENT_NAME = 'Popup';

export default {
  root: cva('pointer-events-auto'),
  btn: cva('', {
    variants: {
      size: {
        lg: 'h-6 w-6',
        md: 'h-5 w-5',
        sm: 'h-4 w-4',
        xs: 'h-3 w-3',
        custom: ''
      }
    },
    compoundVariants: [],
    defaultVariants: {
      size: 'md'
    }
  }),
  sidePanelRoot: cva(''),
  sidePanel: cva('h-full flex grow bg-ui-panel', {
    variants: {
      placement: {
        left: '',
        right: 'flex-row-reverse'
      }
    },
    compoundVariants: [],
    defaultVariants: {
      placement: 'right'
    }
  }),
  sidePanelContainer: cva('flex flex-col grow', {
    variants: {
      placement: {
        left: 'min-w-0 overflow-y-auto',
        right: 'min-w-0 overflow-y-auto'
      }
    },
    compoundVariants: [],
    defaultVariants: {
      placement: 'right'
    }
  }),
  sidePanelItem: cva(''),
  // The header's ground runs the panel's width, its words inset by the accordion's own padding: a margin round it left
  // its hover ground short of the edges and flush against its title.
  sidePanelItemHeader: cva('border-ui-line-strong border-solid', {
    variants: {
      expanded: {
        true: 'border-b',
        false: ''
      }
    },
    compoundVariants: [],
    defaultVariants: {
      expanded: false
    }
  }),
  // The side the panel is resized from has the handle's 4px beside its content: the other is given as many, so what a
  // panel holds is as far from one edge as from the other, and starts under its title.
  sidePanelItemBody: cva('flex-col', {
    variants: {
      placement: {
        left: 'pl-1',
        right: 'pr-1'
      }
    },
    compoundVariants: [],
    defaultVariants: {
      placement: 'right'
    }
  }),
  sidebar: cva('')
};
