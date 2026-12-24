import { ReactLenis, useLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';

/**
 * Keeps GSAP ScrollTrigger in sync with Lenis when ScrollTrigger is present.
 * No-op when GSAP is not installed. Lenis still owns the RAF loop (autoRaf),
 * so this does not introduce a second animation loop.
 */
function ScrollTriggerBridge() {
  useLenis(() => {
    const ScrollTrigger = globalThis.ScrollTrigger ?? globalThis.gsap?.ScrollTrigger;
    if (ScrollTrigger?.update) ScrollTrigger.update();
  });

  return null;
}

export default function SmoothScroll({ children }) {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <ReactLenis
      root
      options={{
        // Single global RAF loop owned by Lenis.
        autoRaf: !prefersReducedMotion,
        // Keep native-feeling smoothness; anchors work with existing routes/links.
        anchors: true,
        // Let menus and lists with their own scrollbar scroll before the page does.
        allowNestedScroll: true,
        // Respect reduced-motion: fall back to immediate (non-animated) scrolling.
        ...(prefersReducedMotion ? { lerp: 1, duration: 0 } : {}),
      }}
    >
      <ScrollTriggerBridge />
      {children}
    </ReactLenis>
  );
}
