export const isInViewport = (el?: HTMLElement) => {
  if (!el) {
    return false;
  }

  const rect = el.getBoundingClientRect();
  const { top, left, bottom, right } = rect;
  const { innerHeight, innerWidth } = window;
  const {
    documentElement: { clientHeight, clientWidth }
  } = document;

  return top >= 0 && left >= 0 && bottom <= (innerHeight || clientHeight) && right <= (innerWidth || clientWidth);
};

// Type Guard to check if the value is a function
export const isFunction = <T = unknown>(value: T | ((state: T) => T)): value is (prevState: T) => T =>
  typeof value === 'function';

export const isString = <T = unknown>(value: T | ((state: T) => T)): value is (prevState: T) => T =>
  typeof value === 'string';
