/** Lets the page travel to an element: a short run-up, a fast middle and a soft landing below the sticky header. */

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ease = (t: number) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
const STOP = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

let stopCurrent: (() => void) | undefined;

export function glideTo(target: Element, onArrive?: () => void) {
  stopCurrent?.();
  const root = document.documentElement;
  // Measured again on every frame: photos and the order form can still change the height of the page on the way.
  const goal = () => {
    const offset = (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
    const top = target.getBoundingClientRect().top + scrollY - offset;
    return Math.max(0, Math.min(top, root.scrollHeight - innerHeight));
  };
  if (reduced()) {
    scrollTo(0, goal());
    onArrive?.();
    return;
  }

  const from = scrollY;
  const duration = Math.min(1200, 500 + Math.sqrt(Math.abs(goal() - from)) * 12);
  const start = performance.now();
  let frame = 0;
  // The visitor always wins: scrolling, touching or typing ends the ride.
  const stop = () => {
    cancelAnimationFrame(frame);
    STOP.forEach((type) => removeEventListener(type, stop));
    stopCurrent = undefined;
  };
  STOP.forEach((type) => addEventListener(type, stop, { passive: true }));
  stopCurrent = stop;

  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    scrollTo(0, from + (goal() - from) * ease(t));
    if (t < 1) frame = requestAnimationFrame(tick);
    else {
      stop();
      onArrive?.();
    }
  };
  frame = requestAnimationFrame(tick);
}
