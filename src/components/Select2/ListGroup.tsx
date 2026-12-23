import clsx from 'clsx';

import Flex from '@components/Flex';
import useTheme from '@hooks/useTheme';

import ListItem from './ListItem';

import type { Option, OptionGroup } from './Select2';
import type Select2Styles from './Select2.styles';
import type { variantKeys } from './Select2.styles';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type { ReactNode } from 'react';

export type ListGroupProps = {
  options?: Exclude<Option, OptionGroup>[];
  icon?: ReactNode;
  label?: string;
  value?: string;
  active?: Exclude<Option, OptionGroup>;
  activeId?: string;
  disabled?: boolean;
  allowRemoveOptions?: boolean;
  onChange?: (newValue?: Exclude<Option, OptionGroup>) => void;
  onRemove?: (option: Exclude<Option, OptionGroup>) => void;
} & useThemeSharedProps<typeof Select2Styles, typeof variantKeys>;

const ListGroup = ({
  className,
  options,
  icon,
  label = '',
  value = '',
  active,
  activeId,
  disabled = false,
  allowRemoveOptions = false,
  size,
  onChange,
  onRemove
}: ListGroupProps) => {
  const classNameTheme = useTheme<typeof Select2Styles, typeof variantKeys>('Select2', {
    className,
    componentKey: ['listGroup', 'listGroupLabel'],
    variants: { size, disabled }
  });

  return (
    <Flex
      role="group"
      aria-label={label}
      direction="column"
      className={clsx('select2__list-group', classNameTheme.listGroup)}
    >
      <div className={classNameTheme.listGroupLabel}>
        {icon}
        {label}
      </div>
      {options &&
        options.map((option, index) => (
          <ListItem
            key={index}
            label={option.label}
            value={option.value}
            isSelected={value === option.value}
            activeId={option === active ? activeId : undefined}
            option={option}
            disabled={disabled || option.disabled === true}
            size={size}
            allowRemoveOptions={allowRemoveOptions}
            onChange={onChange}
            onRemove={onRemove}
          />
        ))}
    </Flex>
  );
};

export default ListGroup;
