const FIELDS = 'input:not([type="hidden"]), select, textarea, [contenteditable="true"]';

const FOCUSABLES = `a[href], button, iframe, ${FIELDS}, [tabindex]`;

/** Drawn, and not out of the way: a control folded or disabled takes no focus, and sent there it stays where it was. */
const takesFocus = (element: HTMLElement): boolean =>
  !element.matches(':disabled') && element.tabIndex >= 0 && element.closest('[hidden], [inert], .hidden') === null;

/** What Tab stops at inside `root`, in the order it is written. */
export const focusablesIn = (root: HTMLElement): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(FOCUSABLES)].filter(takesFocus);

/** The first thing to be written or chosen in it, or nothing where it only asks. */
export const firstField = (root: HTMLElement): HTMLElement | undefined =>
  [...root.querySelectorAll<HTMLElement>(FIELDS)].find(takesFocus);

/** What a dialog is called by: the heading of its header, or the header whole. */
export const titleIn = (root: HTMLElement, headerId: string): HTMLElement | undefined => {
  const header = [...root.querySelectorAll<HTMLElement>('[id]')].find(({ id }) => id === headerId);

  return header?.querySelector<HTMLElement>('h1, h2, h3, h4, h5, h6, [role="heading"]') ?? header;
};
