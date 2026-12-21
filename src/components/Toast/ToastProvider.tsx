import clsx from 'clsx';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { ToastContainer, toast } from 'react-toastify/unstyled';

import ToastContext from './ToastContext';
import { pageHidden, toastIdOf } from './utils';

import type { ToastSettings } from './ToastContext';
import type { ReactNode } from 'react';
import type {
  Id,
  Theme,
  ToastContent,
  ToastIcon,
  ToastOptions,
  ToastPosition,
  TypeOptions
} from 'react-toastify/unstyled';

export type { ToastPosition, ToastIcon, Theme as ToastTheme, TypeOptions as ToastTypeOptions };

export type ToastProviderProps = {
  children?: ReactNode;
  classNameToast?: string;
  classNameContainer?: string;
  isFixed?: boolean;
  containerId?: string;
};

/** A toast said while the page was hidden, and the moment its time runs out. */
type Held = { content: ReactNode; settings: ToastSettings; toastId: string | undefined; endsAt: number };

/**
 * Toasts, each living its time on the clock, seen or not. The library's `unstyled` build: the kit's stylesheet carries its
 * look (`Assets/index.scss`), and the other one writes a second copy into the page, over ours whatever ours says.
 *
 * A page in a background tab runs no animation, and a toast closes when its progress bar's animation ends — so every
 * toast said while nobody looked (a collaborator joining, a renewal, a save) waited there, and the tab came back full
 * of them. Here a toast that closes by itself is not drawn while the page is hidden: it is held with the moment it
 * would have closed, and drawn on return only for what is left of its time — a moment already past is gone, as it
 * would have been on a page someone watched. One already on screen whose time ran out while away is closed on return.
 * A toast that does not close by itself (`autoDismiss: false`) is drawn at once, once per id.
 */
const ToastProvider = ({
  children,
  classNameToast = '',
  classNameContainer = '',
  isFixed = true,
  containerId
}: ToastProviderProps) => {
  const id = useMemo(() => containerId ?? crypto.randomUUID(), [containerId]);
  const held = useRef<Held[]>([]);
  // The toasts on screen that close by themselves, and when: what the clock says on return.
  const ending = useRef(new Map<Id, number>());

  const draw = useCallback(
    (content: ReactNode, settings: ToastSettings, toastId: string | undefined, lasts?: number) => {
      const {
        appeareance = 'default',
        placement = 'top-right',
        autoDismiss = true,
        autoDismissTimeout = 5000,
        theme = 'light',
        icon
      } = settings;
      if (toastId !== undefined && toast.isActive(toastId, id)) {
        return;
      }

      let toastFinal: <TData = unknown>(content: ToastContent<TData>, options?: ToastOptions<TData>) => Id = toast;
      if (
        (appeareance as TypeOptions | undefined) &&
        appeareance !== 'default' &&
        (toast[appeareance] as typeof toast | undefined)
      ) {
        toastFinal = toast[appeareance];
      }

      const autoClose = autoDismiss ? (lasts ?? autoDismissTimeout) : false;
      // Its own id when it has none, so what closes it is told which one closed.
      const drawn: Id = toastId ?? crypto.randomUUID();
      toastFinal(content, {
        className: classNameToast,
        position: placement,
        autoClose,
        hideProgressBar: !autoDismiss,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        progress: undefined,
        theme,
        icon,
        containerId: id,
        onClose: () => {
          ending.current.delete(drawn);
        },
        toastId: drawn
      });
      if (autoClose !== false) {
        ending.current.set(drawn, Date.now() + autoClose);
      }
    },
    [classNameToast, id]
  );

  const addToast = useCallback(
    (content: ReactNode, settings: ToastSettings = {}) => {
      const toastId = toastIdOf(content, settings.appeareance ?? 'default', settings.id);
      if ((settings.autoDismiss ?? true) && pageHidden()) {
        // Said again while away: one toast, its time counted from the last time it was said.
        held.current = held.current.filter(entry => toastId === undefined || entry.toastId !== toastId);
        held.current.push({ content, settings, toastId, endsAt: Date.now() + (settings.autoDismissTimeout ?? 5000) });

        return;
      }

      draw(content, settings, toastId);
    },
    [draw]
  );

  useEffect(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }

    const onVisibility = () => {
      if (pageHidden()) {
        return;
      }

      const now = Date.now();
      for (const [drawn, endsAt] of ending.current) {
        if (endsAt <= now) {
          ending.current.delete(drawn);
          toast.dismiss({ id: drawn, containerId: id });
        }
      }

      const due = held.current;
      held.current = [];
      for (const entry of due) {
        if (entry.endsAt > now) {
          draw(entry.content, entry.settings, entry.toastId, entry.endsAt - now);
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [draw, id]);

  const toastContextValue = useMemo(() => ({ addToast }), [addToast]);

  return (
    <ToastContext value={toastContextValue}>
      <ToastContainer
        containerId={id}
        pauseOnFocusLoss={false}
        className={clsx(classNameContainer, { 'toast-container--absolute': !isFixed })}
      />
      {children}
    </ToastContext>
  );
};

export default ToastProvider;
