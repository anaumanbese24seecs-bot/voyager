import { useEffect } from 'react';

const HEADING_SELECTOR = [
  'main h1',
  'main h2',
  'main h3',
  '.hero h1',
  '.hero-brand',
  '.home-atlas-heading h2',
  '.handpicked-heading h2',
  '.voyager-footer-cta-title',
].join(', ');

/**
 * Shared, scroll-linked parallax for section headings.
 *
 * Updates a CSS variable only — no sticky positioning and no extra animation
 * loop beyond the single rAF scheduled from scroll/resize events (Lenis drives
 * native scroll, so this stays in sync with it). The same progress value works
 * in both directions: scrolling down glides headings upward, scrolling up
 * reverses the glide naturally.
 */
export default function useHeadingParallax(pathname) {
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let raf = 0;
    let observer;

    const update = () => {
      raf = 0;
      const headings = Array.from(document.querySelectorAll(HEADING_SELECTOR));

      headings.forEach((el) => {
        if (reducedMotion.matches) {
          el.style.setProperty('--heading-shift', '0px');
          return;
        }

        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const height = Math.max(rect.height, 1);
        // Distance is deliberately subtle, but large display headings move a
        // little more than small ones so the effect reads consistently.
        const display = el.matches('.hero-brand, h1, h2, .home-atlas-heading h2, .handpicked-heading h2, .voyager-footer-cta-title');
        const distance = display ? 54 : 30;

        // 0 as the heading enters from the bottom, 0.5 at viewport centre,
        // 1 as it exits through the top. Shift is positive on entry and
        // negative on exit, so downward scroll always glides it upward.
        const enter = (vh - rect.top) / (vh + height);
        const progress = Math.min(1, Math.max(0, enter));
        const shift = (0.5 - progress) * distance;
        el.dataset.headingParallax = 'true';
        el.style.setProperty('--heading-shift', `${shift.toFixed(2)}px`);
      });
    };

    const schedule = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    // Headings that appear after an API load (section headers, detail pages)
    // need to be picked up without waiting for another scroll/resize event.
    if ('MutationObserver' in window) {
      observer = new MutationObserver(schedule);
      observer.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.querySelectorAll(HEADING_SELECTOR).forEach((el) => {
        delete el.dataset.headingParallax;
        el.style.removeProperty('--heading-shift');
      });
    };
  }, [pathname]);
}
