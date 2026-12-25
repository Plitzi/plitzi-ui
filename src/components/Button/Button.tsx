import clsx from 'clsx';
import { Children, cloneElement, isValidElement, useMemo } from 'react';

import Icon from '@components/Icon';
import useTheme from '@hooks/useTheme';

import type ButtonStyles from './Button.styles';
import type { variantKeys } from './Button.styles';
import type { IconProps } from '@components/Icon';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type { ReactElement, ReactNode, ButtonHTMLAttributes, RefObject } from 'react';

export type ButtonProps = {
  ref?: RefObject<HTMLButtonElement>;
  children?: ReactNode;
  testId?: string;
  iconPlacement?: 'before' | 'after' | 'both' | 'none';
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  title?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'content'> &
  useThemeSharedProps<typeof ButtonStyles, typeof variantKeys>;

const Button = ({
  ref,
  children,
  testId,
  className = '',
  iconPlacement = 'none',
  loading = false,
  disabled = false,
  type = 'button',
  size,
  intent,
  border,
  justify,
  items,
  aspect,
  ...buttonProps
}: ButtonProps) => {
  const classNameTheme = useTheme<typeof ButtonStyles, typeof variantKeys>('Button', {
    className,
    componentKey: ['root', 'icon'],
    variants: { intent, size, border, justify, items, disabled, aspect }
  });

  const { iconChildren, contentChildren } = useMemo(() => {
    let icon: ReactNode;
    // Everything the button was given but its icon, in order: a label written as words and a value (`Add {name}`)
    // arrives as several children, a number among them, and reads as one text.
    const content: ReactNode[] = [];
    Children.toArray(children).forEach(child => {
      if (typeof child === 'string' || typeof child === 'number') {
        const last = content.at(-1);
        if (typeof last === 'string') {
          content[content.length - 1] = `${last}${String(child)}`;
        } else if (child !== '') {
          content.push(String(child));
        }

        return;
      }

      if (!isValidElement(child)) {
        return;
      }

      if (child.type === Icon) {
        const childProps = child.props as IconProps;
        icon = cloneElement<IconProps>(child as ReactElement<IconProps>, {
          className: clsx(classNameTheme.icon, childProps.className),
          size,
          testId: testId ? `${testId}-icon` : undefined,
          ...childProps,
          intent: childProps.intent ?? 'custom'
        });
      } else if (child.type === 'i') {
        const childProps = child.props as IconProps;
        icon = cloneElement<IconProps & { 'data-testid'?: string }>(
          child as ReactElement<IconProps>,
          {
            className: clsx(classNameTheme.icon, childProps.className),
            size,
            'data-testid': testId ? `${testId}-icon` : undefined,
            ...childProps,
            intent: childProps.intent ?? 'custom'
          }
        );
      } else {
        content.push(child);
      }
    });

    return { iconChildren: icon, contentChildren: content.length > 1 ? content : content.at(0) };
  }, [children, classNameTheme.icon, size, testId]);

  return (
    <button
      ref={ref}
      type={type}
      data-testid={testId}
      className={classNameTheme.root}
      disabled={disabled}
      {...buttonProps}
    >
      {!loading && contentChildren && (
        <>
          {(iconPlacement === 'before' || iconPlacement === 'both') && contentChildren && iconChildren}
          {contentChildren}
          {(iconPlacement === 'after' || iconPlacement === 'both') && contentChildren && iconChildren}
        </>
      )}
      {!loading && !contentChildren && iconChildren}
      {loading && <i className="fa-solid fa-sync fa-spin text-base" />}
    </button>
  );
};

Button.Icon = Icon;

export default Button;
