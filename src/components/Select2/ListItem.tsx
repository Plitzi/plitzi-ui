import clsx from 'clsx';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import Icon from '@components/Icon';
import useTheme from '@hooks/useTheme';

import type { Option, OptionGroup } from './Select2';
import type Select2Styles from './Select2.styles';
import type { variantKeys } from './Select2.styles';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type { MouseEvent, ReactNode } from 'react';

export type ListItemProps = {
  className?: string;
  label?: string;
  icon?: ReactNode;
  value?: string;
  prefix?: string;
  suffix?: string;
  option?: Exclude<Option, OptionGroup>;
  isSelected?: boolean;
  /** The one the keyboard is on, and the id the field points at it by. */
  activeId?: string;
  disabled?: boolean;
  allowRemoveOptions?: boolean;
  onChange?: (newValue?: Exclude<Option, OptionGroup>) => void;
  onRemove?: (value: Exclude<Option, OptionGroup>) => void;
} & useThemeSharedProps<typeof Select2Styles, typeof variantKeys>;

const ListItem = ({
  className = '',
  label = '',
  icon,
  value = '',
  prefix = '',
  suffix = '',
  option,
  isSelected = false,
  activeId,
  disabled = false,
  allowRemoveOptions = false,
  size,
  onChange,
  onRemove
}: ListItemProps) => {
  const classNameTheme = useTheme<typeof Select2Styles, typeof variantKeys>('Select2', {
    className,
    componentKey: ['listItem', 'listItemLabelContainer', 'listItemIcon'],
    variants: { size, selected: isSelected, highlighted: activeId !== undefined, disabled }
  });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeId !== undefined) {
      ref.current?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeId]);

  const handleMouseDown = useCallback(
    (e: MouseEvent) => {
      if (disabled) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    [disabled]
  );

  const handleClick = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (disabled) {
        return;
      }

      if (option) {
        onChange?.(option);

        return;
      }

      onChange?.({ label, value });
    },
    [disabled, option, onChange, label, value]
  );

  const handleClickRemove = useCallback(
    (e: MouseEvent) => {
      e.stopPropagation();
      e.preventDefault();
      if (option) {
        onRemove?.(option);
      }
    },
    [onRemove, option]
  );

  const labelParsed = useMemo(() => {
    const labelArr = [];
    if (prefix) {
      labelArr.push(prefix);
    }

    if (label) {
      labelArr.push(label);
    }

    if (suffix) {
      labelArr.push(suffix);
    }

    return labelArr.join(' ');
  }, [label, prefix, suffix]);

  return (
    <div
      ref={ref}
      id={activeId}
      role="option"
      aria-selected={isSelected}
      aria-disabled={disabled || undefined}
      data-value={value}
      className={clsx('select2__list-item', classNameTheme.listItem)}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
    >
      <div className={classNameTheme.listItemLabelContainer}>
        {icon}
        {labelParsed}
      </div>
      {allowRemoveOptions && (
        <Icon
          className={classNameTheme.listItemIcon}
          intent="danger"
          icon="fa-solid fa-circle-xmark"
          title="Remove"
          onClick={handleClickRemove}
        />
      )}
    </div>
  );
};

export default ListItem;
