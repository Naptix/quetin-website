/** Movement on the public pages. Without JavaScript, or with "reduce motion" on, everything is simply visible. */
import { glideTo } from '../lib/glide';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const byHash = (hash: string) => (hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null);

/** After the ride the keyboard continues from the new place, as with a normal link. */
const land = (el: HTMLElement) => {
  if (!el.matches('a, button, input, [tabindex]')) {
    el.tabIndex = -1;
    el.dataset.landed = '';
  }
  el.focus({ preventScroll: true });
};

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element).closest?.<HTMLAnchorElement>('a[href*="#"]');
  if (!link || link.target || link.origin !== location.origin || link.pathname !== location.pathname) return;
  const target = byHash(link.hash);
  if (!target) return;
  e.preventDefault();
  if (location.hash !== link.hash) history.pushState(null, '', link.hash);
  glideTo(target, () => land(target));
});

// The holiday menu is drawn by React after the page has loaded, so the browser cannot jump to it by itself.
if (location.hash.length > 1 && !byHash(location.hash) && scrollY === 0) {
  const observer = new MutationObserver(() => {
    const target = byHash(location.hash);
    if (!target) return;
    observer.disconnect();
    setTimeout(() => { if (scrollY === 0) glideTo(target, () => land(target)); }, still ? 0 : 450);
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

/** Numbers that run to their value, from `data-count-from` (0 by default). The page holds the real value. */
const count = (el: HTMLElement) => {
  const to = Number(el.dataset.count);
  const from = Number(el.dataset.countFrom ?? 0);
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / 1600));
    el.textContent = String(Math.round(from + (to - from) * (1 - (1 - t) ** 4)));
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

if (!still) {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        seen.unobserve(target);
        target.classList.add('in');
        if (target instanceof HTMLElement && target.dataset.count) count(target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  document.querySelectorAll('[data-reveal], [data-stagger], [data-count]').forEach((el) => seen.observe(el));
}

/** Rows that scroll sideways, with buttons for whoever has no touch screen. */
document.querySelectorAll<HTMLElement>('[data-rail]').forEach((rail) => {
  const buttons = document.querySelectorAll<HTMLButtonElement>(`[data-rail-for="${rail.id}"]`);
  const update = () => {
    const max = rail.scrollWidth - rail.clientWidth - 2;
    buttons.forEach((b) => { b.disabled = Number(b.dataset.dir) < 0 ? rail.scrollLeft <= 2 : rail.scrollLeft >= max; });
  };
  buttons.forEach((b) => b.addEventListener('click', () => rail.scrollBy({ left: Number(b.dataset.dir) * rail.clientWidth * 0.7, behavior: still ? 'auto' : 'smooth' })));
  rail.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
});
