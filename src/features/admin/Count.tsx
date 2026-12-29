import { useLayoutEffect, useRef } from 'react';
import { num } from '../../lib/format';

const DURATION = 600;

/** A figure that runs from its old to its new value. */
export function Count({ value, show = num }: { value: number; show?: (value: number) => string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  useLayoutEffect(() => {
    const el = ref.current;
    const from = shown.current;
    if (!el || from === value) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shown.current = value;
      return;
    }
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, now - start) / DURATION);
      shown.current = t === 1 ? value : Math.round(from + (value - from) * (1 - (1 - t) ** 3));
      el.textContent = show(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step(start);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = show(value);
    };
  }, [value, show]);
  return <span ref={ref}>{show(value)}</span>;
}
