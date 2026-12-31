import { readFile } from 'node:fs/promises';
import { createTransport } from 'nodemailer';
import { SHOP } from '../../src/data/shop';
import type { MailOrder } from '../../src/mail/order';
import { LOGO_CID, orderMail } from '../../src/mail/orderMail';
import { orderSlip } from '../../src/mail/orderSlip';
import { DATABASE_KEY, DATABASE_URL } from '../database';

const FONTS = 'node_modules/@expo-google-fonts';
/** Files that travel with the function: see `included_files` in netlify.toml. */
const base64 = (path: string) => readFile(path, 'base64');

async function rpc<T>(name: string, body: object): Promise<T> {
  const res = await fetch(`${process.env.TEST_SUPABASE_URL ?? DATABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: process.env.TEST_SUPABASE_KEY ?? DATABASE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`${name}: ${res.status} ${await res.text()}`);
  return (res.status === 204 ? null : await res.json()) as T;
}

/**
 * Sends the confirmation of one order. The database calls this right after an order, and again later if it failed.
 * Safe to be public: it only accepts the id of an order, and the database hands each mail out once, to the address in the order.
 */
export default async function bestelmail(req: Request): Promise<Response> {
  const { MAIL_USER, MAIL_PASSWORD, MAIL_HOST = 'smtp.gmail.com', MAIL_PORT = '465', MAIL_FROM = MAIL_USER, MAIL_REPLY_TO, URL: site = 'https://quetin.be' } = process.env;
  // Checked first, so orders keep waiting until the mailbox is set up.
  if (!MAIL_USER || !MAIL_PASSWORD) return new Response('Mailbox niet ingesteld', { status: 503 });
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (req.method !== 'POST' || typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return new Response(null, { status: 400 });

  const order = await rpc<MailOrder | null>('claim_mail', { p_id: id });
  if (!order) return new Response('Niets te verzenden');
  try {
    const [serif, regular, bold, logo] = await Promise.all([
      base64(`${FONTS}/libre-caslon-text/400Regular/LibreCaslonText_400Regular.ttf`),
      base64(`${FONTS}/libre-franklin/400Regular/LibreFranklin_400Regular.ttf`),
      base64(`${FONTS}/libre-franklin/700Bold/LibreFranklin_700Bold.ttf`),
      base64('src/assets/logo.png'),
    ]);
    const port = Number(MAIL_PORT);
    await createTransport({
      host: MAIL_HOST, port, secure: port === 465, requireTLS: port === 587,
      // Google shows an app password in four groups; the spaces are not part of it.
      auth: { user: MAIL_USER, pass: MAIL_PASSWORD.replace(/\s/g, '') },
      connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
    }).sendMail({
      from: { name: `Slagerij ${SHOP.name}`, address: MAIL_FROM! },
      to: { name: '', address: order.email },
      replyTo: MAIL_REPLY_TO,
      ...orderMail(order, site),
      attachments: [
        { filename: `Bestelbon ${order.code}.pdf`, content: orderSlip(order, { serif, regular, bold, logo }), contentType: 'application/pdf' },
        { filename: 'quetin.png', content: logo, encoding: 'base64', contentType: 'image/png', cid: LOGO_CID, contentDisposition: 'inline' },
      ],
    });
  } catch (problem) {
    console.error('bestelmail', order.code, problem);
    await rpc('report_mail', { p_id: id, p_error: problem instanceof Error ? problem.message : 'Onbekend probleem' });
    return new Response('Niet verzonden', { status: 502 });
  }
  await rpc('report_mail', { p_id: id });
  return new Response('Verzonden');
}
