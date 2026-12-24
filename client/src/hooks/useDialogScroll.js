import { useEffect, useRef } from 'react';

/**
 * Keeps scrolling inside an open dialog: locks the page behind it and moves
 * focus into the returned element so arrow keys and Page Down scroll it too.
 * The dialog also needs `data-lenis-prevent`, or Lenis takes its wheel events.
 */
export function useDialogScroll(open) {
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const body = bodyRef.current;
    if (body && !body.contains(document.activeElement)) body.focus({ preventScroll: true });
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  return bodyRef;
}
