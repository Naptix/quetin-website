import { useLayoutEffect, useRef } from 'react';

/** Keeps --x and --w on a group at the place and width of the chosen item, so its background or underline can slide there. */
export function useMarker<T extends HTMLElement>(chosen: string) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const group = ref.current;
    if (!group) return;
    const place = () => {
      const item = group.querySelector<HTMLElement>('[data-state="on"], [data-state="active"], [aria-current="page"]');
      group.style.setProperty('--x', `${item?.offsetLeft ?? 0}px`);
      group.style.setProperty('--w', `${item?.offsetWidth ?? 0}px`);
    };
    place();
    // Slides only from the second time on: at first it simply is where it belongs.
    const ready = requestAnimationFrame(() => { group.dataset.ready = ''; });
    const resized = new ResizeObserver(place);
    resized.observe(group);
    return () => {
      cancelAnimationFrame(ready);
      resized.disconnect();
    };
  }, [chosen]);
  return ref;
}
