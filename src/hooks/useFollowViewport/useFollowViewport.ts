import { useEffect } from 'react';

/**
 * Calls `follow` whenever what it is placed against may have moved — anything on the page scrolled, the window resized —
 * while `active`: what floats over a page is drawn apart from the element it belongs to, and is moved by hand.
 */
const useFollowViewport = (active: boolean, follow: () => void) => {
  useEffect(() => {
    if (!active) {
      return;
    }

    document.addEventListener('scroll', follow, true);
    window.addEventListener('resize', follow);

    return () => {
      document.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
    };
  }, [active, follow]);
};

export default useFollowViewport;
