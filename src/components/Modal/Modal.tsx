import clsx from 'clsx';
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef
} from 'react';
import { createPortal } from 'react-dom';

import Card from '@components/Card';
import useOverlayEscape from '@hooks/useOverlayEscape';
import useTheme from '@hooks/useTheme';

import { firstField, focusablesIn, titleIn } from './helpers';

import type ModalStyles from './Modal.styles';
import type { variantKeys } from './Modal.styles';
import type { CardHeaderProps } from '@components/Card/CardHeader';
import type { useThemeSharedProps } from '@hooks/useTheme';
import type {
  CSSProperties,
  HTMLAttributes,
  KeyboardEvent,
  MouseEvent,
  ReactElement,
  ReactNode,
  RefObject
} from 'react';

export type ModalProps = {
  ref?: RefObject<HTMLDivElement>;
  children?: ReactNode;
  id?: string;
  style?: CSSProperties;
  container?: Element | DocumentFragment;
  open?: boolean;
  animation?: 'zoom' | 'fade' | 'flip' | 'door' | 'slideUp' | 'slideDown' | 'slideLeft' | 'slideRight';
  duration?: number;
  isClosing?: boolean;
  onClose?: (e?: MouseEvent) => void | Promise<void>;
} & Omit<HTMLAttributes<HTMLDivElement>, 'className'> &
  useThemeSharedProps<typeof ModalStyles, typeof variantKeys>;

const Modal = ({
  ref,
  className,
  children,
  style,
  animation,
  duration = 300,
  id: idProp,
  container,
  open,
  isClosing = false,
  size,
  onClose,
  onKeyDown,
  ...otherProps
}: ModalProps) => {
  const classNameTheme = useTheme<typeof ModalStyles, typeof variantKeys>('Modal', {
    className,
    componentKey: ['root', 'background', 'card']
  });
  const id = useId();
  const headerId = `${id}-header`;
  const rootRef = useRef<HTMLDivElement>(null);
  useImperativeHandle<HTMLDivElement | null, HTMLDivElement | null>(ref, () => rootRef.current, []);

  const handleClose = useCallback((e: MouseEvent) => void onClose?.(e), [onClose]);

  const handleEscape = useCallback(() => void onClose?.(), [onClose]);

  const handleAnimationEnd = useCallback(
    () => animation && isClosing && void onClose?.(),
    [animation, isClosing, onClose]
  );

  useOverlayEscape(!!open, onClose ? handleEscape : undefined);

  // Focus moves into an opened modal — unless something in it already took it — to its first field, so what is typed next
  // is written there, even when it was opened from inside an iframe that would otherwise keep the keys. Closed, it goes
  // back to what opened it.
  useEffect(() => {
    const root = rootRef.current;
    if (!open || !root) {
      return;
    }

    const opener = document.activeElement;
    if (!root.contains(opener)) {
      const field = firstField(root);
      (field ?? root).focus({ preventScroll: true });
      // What it starts with is written over, as tabbing into it does: "New page" is a name to replace.
      if (field instanceof HTMLInputElement) {
        field.select();
      }
    }

    return () => {
      const focused = document.activeElement;
      if (opener instanceof HTMLElement && opener.isConnected && (!focused || focused === document.body)) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [open]);

  // Named by its title, whatever its header draws it with. Read after every render: a header may arrive or change.
  const isNamed = 'aria-label' in otherProps || 'aria-labelledby' in otherProps;
  useEffect(() => {
    const root = rootRef.current;
    const title = root && !isNamed ? titleIn(root, headerId) : undefined;
    if (title) {
      title.id ||= `${headerId}-title`;
      root?.setAttribute('aria-labelledby', title.id);
    }
  });

  // Tab goes round inside it: past its last control it walked out to the page behind the veil.
  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      onKeyDown?.(e);
      const root = rootRef.current;
      // A dropdown opened from it is drawn elsewhere, and its keys are its own.
      if (e.key !== 'Tab' || e.defaultPrevented || !root || !(e.target instanceof Node) || !root.contains(e.target)) {
        return;
      }

      const focusables = focusablesIn(root);
      const leaving = e.shiftKey ? focusables.at(0) : focusables.at(-1);
      if (focusables.length > 0 && e.target !== leaving && !(e.shiftKey && e.target === root)) {
        return;
      }

      e.preventDefault();
      (e.shiftKey ? focusables.at(-1) : focusables.at(0))?.focus();
    },
    [onKeyDown]
  );

  useEffect(() => {
    if (open) {
      document.body.classList.add('modal-open');
    }

    return () => {
      if (open) {
        document.body.classList.remove('modal-open');
      }
    };
  }, [open]);

  if (!open) {
    return undefined;
  }

  return createPortal(
    <div
      ref={rootRef}
      data-id={idProp ?? id}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      className={clsx(classNameTheme.root, 'outline-none')}
      onKeyDown={handleKeyDown}
      {...otherProps}
    >
      <div className={classNameTheme.background} onClick={handleClose} />
      <Card
        className={clsx(classNameTheme.card, {
          [`modal--${animation}-${isClosing ? 'leave' : 'enter'}`]: animation
        })}
        intent="modal"
        size={size}
        closeable
        onClose={handleClose}
        onAnimationEnd={handleAnimationEnd}
        style={{ ...style, animationDuration: `${duration}ms` }}
      >
        {Children.map(children, child =>
          isValidElement(child) && child.type === Card.Header
            ? cloneElement(child as ReactElement<CardHeaderProps>, {
                id: headerId,
                ...(child.props as CardHeaderProps)
              })
            : child
        )}
      </Card>
    </div>,
    container ?? document.body
  );
};

Modal.Header = Card.Header;
Modal.HeaderIcon = Card.HeaderIcon;
Modal.Body = Card.Body;
Modal.Footer = Card.Footer;

export default Modal;
