import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

/** True while the page is being printed. What only exists on paper is made at that moment, so it never slows down the screen. */
export function usePrinting() {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    const paper = matchMedia('print');
    // The browser takes its picture right after this event, so the page has to be ready before it returns.
    const update = (on: boolean) => flushSync(() => setPrinting(on));
    const before = () => update(true);
    const after = () => update(paper.matches);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    paper.addEventListener('change', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
      paper.removeEventListener('change', after);
    };
  }, []);
  return printing;
}
