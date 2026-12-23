import clsx from 'clsx';
import { useCallback, useEffect, useMemo, useRef } from 'react';

import Input from '@components/Input';
import useTheme from '@hooks/useTheme';

import type Select2Styles from './Select2.styles';
import type { variantKeys } from './Select2.styles';
import type InputStyles from '@components/Input/Input.styles';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type { KeyboardEvent, MouseEvent, RefObject } from 'react';

type SelectInputProps = {
  className?: string;
  placeholder?: string;
  value?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  listId?: string;
  activeId?: string;
  onChange?: (value: string) => void;
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void;
} & useThemeSharedProps<typeof Select2Styles & typeof InputStyles, typeof variantKeys>;

const SelectInput = ({
  className = '',
  size = 'md',
  placeholder = '',
  value = '',
  disabled = false,
  autoFocus = true,
  listId,
  activeId,
  onChange,
  onKeyDown
}: SelectInputProps) => {
  className = useTheme<typeof Select2Styles, typeof variantKeys>('Select2', {
    className,
    componentKey: 'searchInput',
    variants: { size }
  });
  const ref = useRef<HTMLInputElement>(undefined) as RefObject<HTMLInputElement>;

  useEffect(() => {
    if (autoFocus) {
      ref.current.focus();
    }
  }, [autoFocus]);

  const handleClick = useCallback((e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  }, []);

  const containerProps = useMemo(() => ({ onClick: handleClick }), [handleClick]);

  const handleChange = useCallback((value: string) => onChange?.(value), [onChange]);

  return (
    <Input
      ref={ref}
      className={clsx('select2__input', className)}
      placeholder={placeholder}
      value={value}
      disabled={disabled}
      size={size}
      label=""
      clearable
      containerProps={containerProps}
      onClick={handleClick}
      onChange={handleChange}
      role="combobox"
      aria-expanded
      aria-autocomplete="list"
      aria-controls={listId}
      aria-activedescendant={activeId}
      aria-label={placeholder}
      onKeyDown={onKeyDown}
    />
  );
};

export default SelectInput;
