import clsx from 'clsx';

import Flex from '@components/Flex';
import useTheme from '@hooks/useTheme';

import { isOptionGroup } from './helpers/utils';
import ListGroup from './ListGroup';
import ListItem from './ListItem';

import type { Option, OptionGroup } from './Select2';
import type Select2Styles from './Select2.styles';
import type { variantKeys } from './Select2.styles';
import type { useThemeSharedProps } from '@hooks/useTheme';

export type SelectListProps = {
  className?: string;
  options?: Option[];
  value?: string;
  /** Named for the field that lists it, for the readers that announce it. */
  id?: string;
  /** The option the keyboard is on, and the id it is pointed at by. */
  active?: Exclude<Option, OptionGroup>;
  activeId?: string;
  allowRemoveOptions?: boolean;
  onChange?: (newValue?: Exclude<Option, OptionGroup>) => void;
  onRemove?: (option: Exclude<Option, OptionGroup>) => void;
} & useThemeSharedProps<typeof Select2Styles, typeof variantKeys>;

const SelectList = ({
  className = '',
  options,
  value = '',
  id,
  active,
  activeId,
  size,
  allowRemoveOptions = false,
  onChange,
  onRemove
}: SelectListProps) => {
  className = useTheme<typeof Select2Styles, typeof variantKeys>('Select2', {
    className,
    componentKey: 'list',
    variants: { size }
  });

  return (
    <Flex id={id} role="listbox" direction="column" className={clsx('select2__list', className)}>
      {options?.map((option, index) => {
        const { label, icon } = option;
        if (isOptionGroup(option)) {
          return (
            <ListGroup
              key={index}
              label={label}
              icon={icon}
              options={option.options}
              value={value}
              active={active}
              activeId={activeId}
              disabled={option.disabled === true}
              size={size}
              allowRemoveOptions={allowRemoveOptions}
              onChange={onChange}
              onRemove={onRemove}
            />
          );
        }

        return (
          <ListItem
            key={index}
            isSelected={value === option.value}
            activeId={option === active ? activeId : undefined}
            label={label}
            icon={icon}
            value={option.value}
            option={option}
            disabled={option.disabled === true}
            size={size}
            allowRemoveOptions={allowRemoveOptions}
            onChange={onChange}
            onRemove={onRemove}
          />
        );
      })}
    </Flex>
  );
};

export default SelectList;
