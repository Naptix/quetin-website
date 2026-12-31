import { SHOP } from '../data/shop';
import { describeOrder, TEST, type MailOrder } from './order';

/** The colours of src/styles/tokens.css, in the notation every mail program understands. */
const C = { paper: '#f9f2e6', card: '#fdf9f2', ink: '#1d1815', muted: '#5c534d', rule: '#d3c6b2', gold: '#a98549', wine: '#5a1018', honey: '#f8dfb4' };
/** Mail programs do not load web fonts: Georgia is the closest to the site's Libre Caslon that every device has. */
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "'Helvetica Neue',Helvetica,Arial,sans-serif";

export const LOGO_CID = 'logo@quetin';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Subject, plain text and HTML of the confirmation. `site` is the address of the website, for the link to the reheating guide. */
export function orderMail(o: MailOrder, site: string) {
  const d = describeOrder(o);
  const intro = o.again
    ? 'Hieronder vindt u uw feestbestelling zoals ze nu bij ons genoteerd staat. Deze mail en bestelbon vervangen de vorige.'
    : 'Hartelijk bedankt voor uw feestbestelling en het vertrouwen in onze zaak. Wij hebben alles goed ontvangen.';
  const change = 'Klopt er iets niet, of wilt u nog iets wijzigen? Bel ons dan zo snel mogelijk. Tijdens de feestdagen kunnen wij geen wijzigingen meer toestaan.';
  const wishes = [
    'Wij wensen u en uw dierbaren warme, liefdevolle en vooral smaakvolle feestdagen.',
    `Op een prachtig ${d.year + 1}, een goede gezondheid en nog veel mooie momenten waarvoor wij met plezier al dat lekkers mogen maken. Geniet van elkaar en laat het smaken!`,
  ];
  const guide = `${site}/feestdagen/opwarmingsgids/`;
  const subject = `${d.test ? '[Test] ' : ''}Uw feestbestelling ${o.code} bij ${SHOP.name}`;

  const text = [
    ...(d.test ? [TEST, ''] : []),
    `Beste ${o.name},`, '', ...(o.message ? [o.message, ''] : []), intro, '',
    `Uw bestelnummer: ${o.code}`, 'Hou dit nummer bij de hand als u uw bestelling komt afhalen.', '',
    `Afhalen: ${d.when}`, `Waar: ${d.where}`, 'Betalen: bij het afhalen', '',
    'UW BESTELLING (prijs per eenheid, btw inbegrepen)',
    ...d.rows.flatMap((r) => [`- ${r.quantity} ${r.name}: ${`${r.price} ${r.per}`.trim()}`, ...r.extras.map((e) => `  ${e}`)]),
    ...(o.note ? ['', `Uw opmerking: ${o.note}`] : []), '',
    d.payment, '',
    'Uw bestelbon zit als pdf in de bijlage.', '',
    `${change} ${SHOP.phone}`, '',
    `Zo warmt u alles op: ${guide}`, '',
    ...wishes, '', 'Feestelijke groeten,', 'Michelle, Fréderic en het hele Quetin-team', '',
    `${SHOP.legalName}, ${SHOP.address}, ${SHOP.city}, ${SHOP.phone}`,
  ].join('\n');

  const p = (content: string, style = '') => `<p style="margin:0 0 16px;${style}">${content}</p>`;
  const fact = (label: string, value: string) =>
    `<tr><td style="padding:10px 16px 10px 0;border-top:1px solid ${C.rule};color:${C.muted};font-size:14px;vertical-align:top;width:34%">${label}</td><td style="padding:10px 0;border-top:1px solid ${C.rule};vertical-align:top"><strong>${esc(value)}</strong></td></tr>`;
  const row = (r: (typeof d.rows)[number]) =>
    `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid ${C.rule};vertical-align:top;white-space:nowrap;color:${C.muted}">${esc(r.quantity)}</td>`
    + `<td style="padding:10px 12px 10px 0;border-bottom:1px solid ${C.rule};vertical-align:top">${esc(r.name)}${r.extras.map((e) => `<br><span style="font-size:14px;color:${C.muted}">${esc(e)}</span>`).join('')}</td>`
    + `<td align="right" style="padding:10px 0;border-bottom:1px solid ${C.rule};vertical-align:top;white-space:nowrap">${esc(r.price)}${r.per && `<br><span style="font-size:14px;color:${C.muted}">${r.per}</span>`}</td></tr>`;
  const table = (body: string, style = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${style}">${body}</table>`;
  const heading = (title: string) => `<h2 style="margin:32px 0 8px;font:400 22px/1.3 ${SERIF};color:${C.wine}">${title}</h2>`;

  const html = `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${esc(subject)}</title>
<style>@media (max-width:480px){.pad{padding-left:20px!important;padding-right:20px!important}.code{font-size:40px!important}}</style>
</head>
<body style="margin:0;padding:0;background:${C.paper};color:${C.ink};font:400 16px/1.55 ${SANS}">
<div style="display:none;max-height:0;overflow:hidden">Afhalen op ${esc(d.when)}. Uw bestelbon zit in de bijlage.</div>
${table(`<tr><td align="center" style="padding:24px 12px">
${table(`<tr><td align="center" style="padding:0 0 20px"><img src="cid:${LOGO_CID}" width="104" height="104" alt="Quetin" style="display:block;border:0"></td></tr>
${d.test ? `<tr><td style="padding:12px 24px;background:${C.honey};font-size:14px;text-align:center">${TEST}</td></tr>` : ''}
<tr><td class="pad" style="padding:36px 44px 40px;background:${C.card};border:1px solid ${C.rule};border-top:3px solid ${C.wine};font:400 16px/1.55 ${SANS};color:${C.ink}">
<h1 style="margin:0 0 20px;font:400 30px/1.2 ${SERIF};color:${C.wine}">${o.again ? 'Uw bestelling' : 'Bedankt voor uw bestelling'}</h1>
${p(`Beste ${esc(o.name)},`)}
${o.message ? `<p style="margin:0 0 16px;padding:14px 18px;background:${C.honey}">${esc(o.message).replace(/\n/g, '<br>')}</p>` : ''}
${p(intro)}
${table(`<tr><td align="center" style="padding:20px 16px 22px;background:${C.wine};color:#ffffff"><span style="font-size:14px">Uw bestelnummer</span><br><span class="code" style="font:400 48px/1.25 ${SERIF}">${esc(o.code)}</span><br><span style="font-size:14px">Hou dit nummer bij de hand als u komt afhalen.</span></td></tr>`, 'margin:24px 0 16px')}
${table(fact('Afhalen', d.when) + fact('Waar', d.where) + fact('Betalen', 'bij het afhalen'))}
${heading('Uw bestelling')}
${table(d.rows.map(row).join('\n'))}
${p(`Prijzen per eenheid, btw inbegrepen. ${d.payment}`, `margin-top:16px;font-size:14px;color:${C.muted}`)}
${o.note ? p(`<span style="color:${C.muted};font-size:14px">Uw opmerking</span><br>${esc(o.note).replace(/\n/g, '<br>')}`, 'margin-top:20px') : ''}
${heading('Goed om te weten')}
${p('Uw bestelbon zit als pdf in de bijlage.')}
${p(`${change} U bereikt ons op <a href="${SHOP.phoneHref}" style="color:${C.wine}">${SHOP.phone}</a>.`)}
${p(`Hoe u alles thuis opwarmt, leest u in onze <a href="${esc(guide)}" style="color:${C.wine}">opwarmingsgids</a>.`)}
<div style="margin:28px 0 24px;border-top:1px solid ${C.gold};font-size:0;line-height:0">&nbsp;</div>
${wishes.map((w) => p(w)).join('\n')}
${p('Feestelijke groeten,', 'margin-bottom:4px')}
<p style="margin:0;font:400 20px/1.4 ${SERIF};color:${C.wine}">Michelle, Fréderic en het hele Quetin-team</p>
</td></tr>
<tr><td align="center" style="padding:20px 16px;font:400 13px/1.6 ${SANS};color:${C.muted}">${SHOP.legalName}, ${SHOP.address}, ${SHOP.city}<br><a href="${SHOP.phoneHref}" style="color:${C.muted}">${SHOP.phone}</a>, ${SHOP.vat}</td></tr>`, 'max-width:600px')}
</td></tr>`, `background:${C.paper}`)}
</body>
</html>`;

  return { subject, text, html };
}
