import type { ReactNode } from 'react';

/**
 * The id a toast is known by on screen: the one it was given, else its text with its appearance — one message is one
 * toast however many times it is said. A page in a background tab runs no animation, so no toast closes there: what
 * a page said every minute while nobody looked was a column of the same toast when they came back.
 */
export const toastIdOf = (content: ReactNode, appearance: string, given?: string): string | undefined => {
  if (given !== undefined) {
    return given;
  }

  return typeof content === 'string' || typeof content === 'number' ? `${appearance}:${String(content)}` : undefined;
};

/** Whether the page is out of sight — a tab in the background, a minimised window: no animation runs there. */
export const pageHidden = (): boolean => typeof document !== 'undefined' && document.visibilityState === 'hidden';
