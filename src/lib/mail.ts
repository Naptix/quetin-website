/** One plain address. The same rule as `private.queue_mail` in the database, which sends the confirmation. */
export const isMail = (s: string) => /^[^\s@,;:<>()"\\]+@[^\s@,;:<>()"\\]+\.[^\s@,;:<>()"\\]+$/.test(s);
