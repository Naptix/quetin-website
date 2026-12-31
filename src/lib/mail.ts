/** One plain address. The same rule as `private.queue_mail` in the database, which sends the confirmation. */
export const isMail = (s: string) => /^[^\s@,;:<>()"\\]+@[^\s@,;:<>()"\\]+\.[^\s@,;:<>()"\\]+$/.test(s);

/** The extra message the shop can add. The database has the same limit. */
export const MAX_MESSAGE = 1000;

/**
 * Asks our own server to send the confirmation of this order right away. The database asks the same, but cannot reach a site
 * that is still behind a login. Whoever comes first sends it, so a customer never gets it twice. The order is safe either way.
 */
export const pushMail = (id: string) =>
  fetch('/.netlify/functions/bestelmail', { method: 'POST', body: JSON.stringify({ id }), keepalive: true, signal: AbortSignal.timeout(20_000) }).then(() => {}, () => {});
