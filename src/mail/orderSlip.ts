import { jsPDF } from 'jspdf';
import { autoTable, type RowInput } from 'jspdf-autotable';
import { SHOP } from '../data/shop';
import { describeOrder, TEST, WEIGHED, type MailOrder } from './order';

/** The files for the slip, base64. The built-in PDF fonts lack letters such as ş and ł, which do occur in customers' names. */
export interface SlipAssets { serif: string; regular: string; bold: string; logo: string }

const M = 18;
const RIGHT = 210 - M;
const INK = '#1d1815', MUTED = '#5c534d', RULE = '#d3c6b2', GOLD = '#a98549', WINE = '#5a1018';

/** The order slip the customer brings along: A4, base64. Prints well in black and white too. */
export function orderSlip(o: MailOrder, assets: SlipAssets): Buffer {
  const d = describeOrder(o);
  const doc = new jsPDF({ format: 'a4', compress: true });
  doc.setProperties({ title: `Bestelbon ${o.code}`, author: SHOP.legalName });
  doc.setLanguage('nl');
  for (const [file, name, style] of [['serif', 'Caslon', 'normal'], ['regular', 'Franklin', 'normal'], ['bold', 'Franklin', 'bold']] as const) {
    doc.addFileToVFS(`${file}.ttf`, assets[file]);
    doc.addFont(`${file}.ttf`, name, style);
  }
  const put = (text: string | string[], x: number, y: number, { size = 10.5, font = 'Franklin', style = 'normal', color = INK, align = 'left' as 'left' | 'right' } = {}) =>
    doc.setFont(font, style).setFontSize(size).setTextColor(color).text(text, x, y, { align });

  doc.addImage(assets.logo, 'PNG', M, 12, 30, 30, undefined, 'FAST');
  put(SHOP.legalName, RIGHT, 20, { align: 'right', style: 'bold' });
  put([SHOP.address, SHOP.city, SHOP.phone, SHOP.vat], RIGHT, 25.5, { align: 'right', size: 9.5, color: MUTED });
  doc.setDrawColor(GOLD).setLineWidth(0.4).line(M, 48, RIGHT, 48);

  put('Bestelbon', M, 63, { font: 'Caslon', size: 26, color: WINE });
  put(o.code, RIGHT, 63, { font: 'Caslon', size: 34, color: WINE, align: 'right' });
  put('Uw bestelnummer bij het afhalen', RIGHT, 69, { size: 9, color: MUTED, align: 'right' });

  let y = 78;
  const facts = [['Naam', o.name], ['Telefoon', o.phone], ['Afhalen', d.when], ['Waar', d.where], ...(o.note ? [['Opmerking', o.note]] : [])];
  for (const [label, value] of facts) {
    put(label, M, y, { color: MUTED });
    const lines = doc.setFont('Franklin', label === 'Afhalen' ? 'bold' : 'normal').setFontSize(10.5).splitTextToSize(value, RIGHT - M - 32) as string[];
    // A very long remark would push the dishes off the page; the shop has it in full.
    const shown = lines.length > 12 ? [...lines.slice(0, 12), '…'] : lines;
    put(shown, M + 32, y, { style: label === 'Afhalen' ? 'bold' : 'normal' });
    y += 6.2 + (shown.length - 1) * 4.3;
  }

  const body: RowInput[] = d.rows.map((r) => [r.quantity, [r.name, ...r.extras].join('\n'), r.price]);
  autoTable(doc, {
    startY: y + 2,
    margin: { left: M, right: M, top: M, bottom: 22 },
    theme: 'plain',
    styles: { font: 'Franklin', fontSize: 10.5, textColor: INK, lineColor: RULE, lineWidth: { bottom: 0.2 }, cellPadding: { top: 2.2, bottom: 2.2, left: 0, right: 3 } },
    headStyles: { fontStyle: 'normal', fontSize: 9, textColor: MUTED, lineColor: INK, lineWidth: { bottom: 0.3 } },
    footStyles: { fontStyle: 'bold', fontSize: 12, textColor: INK, lineColor: INK, lineWidth: { top: 0.3 } },
    columnStyles: { 0: { cellWidth: 32 }, 2: { cellWidth: 32, halign: 'right', cellPadding: { top: 2.2, bottom: 2.2, left: 0, right: 0 } } },
    rowPageBreak: 'avoid',
    showFoot: 'lastPage',
    head: [['Hoeveelheid', 'Gerecht', { content: 'Prijs, btw incl.', styles: { halign: 'right', cellPadding: { top: 2.2, bottom: 2.2, left: 0, right: 0 } } }]],
    body,
    foot: [[{ content: 'Te betalen bij het afhalen', colSpan: 2 }, { content: d.total, styles: { halign: 'right', cellPadding: { top: 2.2, bottom: 2.2, left: 0, right: 0 } } }]],
  });

  let end = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  if (end > 270) { doc.addPage(); end = M; }
  for (const remark of [...(d.weighed ? [WEIGHED] : []), ...(d.test ? [TEST] : [])]) {
    put(remark, M, end, { size: 9, color: MUTED });
    end += 5;
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    put(`Vragen over uw bestelling? Bel ${SHOP.phone}.`, M, 285, { size: 9, color: MUTED });
    put(pages > 1 ? `${o.code}, blad ${page} van ${pages}` : o.code, RIGHT, 285, { size: 9, color: MUTED, align: 'right' });
  }
  return Buffer.from(doc.output('arraybuffer'));
}
