/** A dot that travels from the pressed button to the order, so it is clear where the dish went. */
export function flyToCart(button: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // The order is a panel on a wide screen and a bar at the bottom on a phone; only one of them is visible.
  const cart = [...document.querySelectorAll<HTMLElement>('[data-cart]')].find((el) => el.getClientRects().length);
  if (!cart) return;
  const a = button.getBoundingClientRect();
  const b = cart.getBoundingClientRect();
  const x = a.left + a.width / 2;
  const y = a.top + a.height / 2;
  const dx = b.left + Math.min(b.width / 2, 120) - x;
  const dy = Math.max(b.top, 0) + 32 - y;

  const dot = document.createElement('span');
  dot.className = 'fly-dot';
  dot.style.left = `${x}px`;
  dot.style.top = `${y}px`;
  document.body.append(dot);
  dot.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.4)' },
      { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${dy * 0.5 - 90}px)) scale(1.2)`, offset: 0.5 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.3)`, opacity: 0.4 },
    ],
    { duration: 620, easing: 'cubic-bezier(0.45, 0, 0.3, 1)' },
  ).finished.finally(() => dot.remove());
}
