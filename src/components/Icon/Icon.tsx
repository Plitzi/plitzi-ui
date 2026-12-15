import clsx from 'clsx';
import { Children, cloneElement, isValidElement, useCallback, useMemo } from 'react';

import useTheme from '@hooks/useTheme';

import { getIntent } from './utils';

import type IconStyles from './Icon.styles';
import type { variantKeys } from './Icon.styles';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type { HTMLAttributes, KeyboardEvent, ReactElement, ReactNode } from 'react';

export type IconProps = {
  children?: ReactNode;
  icon?: string;
  active?: boolean;
  disabled?: boolean;
  title?: string;
  testId?: string;
} & HTMLAttributes<HTMLElement> &
  useThemeSharedProps<typeof IconStyles, typeof variantKeys>;

type childProps = { className?: string; [key: string]: unknown };

const Icon = ({
  className,
  children,
  icon,
  active = false,
  disabled = false,
  testId,
  intent,
  size,
  cursor,
  title,
  ...props
}: IconProps) => {
  const classNameTheme = useTheme<typeof IconStyles, typeof variantKeys>('Icon', {
    className,
    componentKey: 'root',
    variants: {
      intent: getIntent(disabled, active, intent),
      size,
      cursor: disabled ? 'disabled' : cursor
    }
  });

  const { iconChildren } = useMemo(() => {
    const components = {
      iconChildren: undefined as ReactNode
    };

    Children.forEach(children, child => {
      if (!isValidElement(child)) {
        return;
      }

      components.iconChildren = cloneElement<childProps>(child as ReactElement<childProps>, {
        ...props,
        className: clsx(
          { 'h-[1em] w-[1em]': size !== 'custom' },
          classNameTheme,
          (child.props as childProps).className
        ),
        title
      });
    });

    return components;
  }, [children, classNameTheme, props, size, title]);

  const { onClick, onKeyDown, role } = props;
  // An icon that does something is a button to a keyboard and a screen reader too: reached with Tab, named by its
  // title, pressed with Enter and Space — as an `<i>` with a click alone, no keyboard reached it and nothing named it.
  const pressable = onClick !== undefined && role === undefined;
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented || disabled || (e.key !== 'Enter' && e.key !== ' ')) {
        return;
      }

      e.preventDefault();
      e.currentTarget.click();
    },
    [disabled, onKeyDown]
  );

  if (iconChildren) {
    return iconChildren;
  }

  return (
    <i
      {...(pressable
        ? {
            role: 'button',
            tabIndex: disabled ? -1 : 0,
            'aria-label': title,
            'aria-disabled': disabled || undefined
          }
        : {})}
      {...props}
      {...(pressable ? { onKeyDown: handleKeyDown } : {})}
      title={title}
      data-testid={testId}
      className={clsx(icon, classNameTheme)}
    />
  );
};

export default Icon;
