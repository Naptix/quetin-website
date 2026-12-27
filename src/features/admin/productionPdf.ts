import regular from '@expo-google-fonts/arimo/400Regular/Arimo_400Regular.ttf?url';
import bold from '@expo-google-fonts/arimo/700Bold/Arimo_700Bold.ttf?url';
import { jsPDF } from 'jspdf';
import { autoTable, type RowInput } from 'jspdf-autotable';
import { categoryColors, NOTE_COLOR, ROAST_COLORS, type ProductionCategory } from '../../lib/production';

const MARGIN = 12;

/** The built-in PDF fonts lack letters such as ş, ğ and ł, which do occur in customers' names. */
async function addFont(doc: jsPDF, url: string, style: 'normal' | 'bold') {
  const res = await fetch(url);
  if (!res.ok) throw new Error('font');
  let binary = '';
  for (const byte of new Uint8Array(await res.arrayBuffer())) binary += String.fromCharCode(byte);
  doc.addFileToVFS(`Arimo-${style}.ttf`, btoa(binary));
  doc.addFont(`Arimo-${style}.ttf`, 'Arimo', style);
}

/** The production list as an A4 file: every category starts on a new sheet, with its title and the dates on top of each page. */
export async function downloadProductionPdf(categories: ProductionCategory[], scope: string) {
  const doc = new jsPDF({ format: 'a4' });
  await Promise.all([addFont(doc, regular, 'normal'), addFont(doc, bold, 'bold')]);

  categories.forEach((category, index) => {
    if (index) doc.addPage();
    const colors = categoryColors(category.id);
    const columns = category.hasRoast ? 5 : 4;
    // Rows that may not be the last on a page: a dish's title, a row with a remark below it, and the row just before the total.
    const keepWithNext = category.items.flatMap((item) => [
      true,
      ...item.rows.flatMap((r, i) => { const last = i === item.rows.length - 1; return r.note ? [true, last] : [last]; }),
      false,
    ]);
    const body: RowInput[] = category.items.flatMap((item) => [
      [{ content: item.name, colSpan: columns, styles: { fillColor: colors.item, fontStyle: 'bold', fontSize: 12 } }],
      ...item.rows.flatMap((r): RowInput[] => [[
        { content: r.no, styles: { fontStyle: 'bold' as const } },
        r.quantity,
        ...(category.hasRoast ? [r.roast === null ? '' : { content: r.roast ? 'Ja' : 'Nee', styles: { fillColor: r.roast ? ROAST_COLORS.yes : ROAST_COLORS.no } }] : []),
        r.pickup,
        r.name,
      ], ...(r.note ? [['', { content: `Opmerking: ${r.note}`, colSpan: columns - 1, styles: { fillColor: NOTE_COLOR } }]] : [])]),
      [
        { content: 'Totaal', styles: { fillColor: colors.total, fontStyle: 'bold' } },
        { content: item.total, colSpan: category.hasRoast ? 1 : columns - 1, styles: { fillColor: colors.total, fontStyle: 'bold' } },
        ...(category.hasRoast ? [{ content: item.roastTotal, colSpan: 3, styles: { fillColor: colors.total, fontStyle: 'bold' as const } }] : []),
      ],
    ]);
    autoTable(doc, {
      startY: MARGIN,
      margin: MARGIN,
      theme: 'grid',
      styles: { font: 'Arimo', fontSize: 11, textColor: '#000000', lineColor: '#9ca3af', lineWidth: 0.2, cellPadding: 1.6 },
      headStyles: { fillColor: '#ffffff', textColor: '#000000', fontStyle: 'bold' },
      columnStyles: { 0: { cellWidth: 20 }, [category.hasRoast ? 3 : 2]: { cellWidth: 32 }, ...(category.hasRoast ? { 2: { cellWidth: 24 } } : {}) },
      rowPageBreak: 'avoid',
      didDrawCell: ({ section, row, table, settings }) => {
        if (section !== 'body') return;
        // Reserve room under the next row for the rows that have to stay with it.
        let room = MARGIN;
        for (let i = row.index + 1; keepWithNext[i]; i++) room += table.body[i + 1].height;
        settings.margin.bottom = room;
      },
      head: [
        [
          { content: category.title, colSpan: 2, styles: { fillColor: colors.bar, textColor: '#ffffff', fontSize: 16, lineWidth: 0 } },
          { content: scope, colSpan: columns - 2, styles: { fillColor: colors.bar, textColor: '#ffffff', fontSize: 12, halign: 'right', valign: 'middle', lineWidth: 0 } },
        ],
        ['Nr.', 'Hoeveelheid', ...(category.hasRoast ? ['Afbakken'] : []), 'Afhalen', 'Naam'],
      ],
      body,
    });
  });

  const pages = doc.getNumberOfPages();
  const printed = new Date().toLocaleString('nl-BE', { dateStyle: 'short', timeStyle: 'short' });
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page).setFont('Arimo', 'normal').setFontSize(9).setTextColor('#4b5563');
    doc.text(`Productielijst van ${printed}`, MARGIN, 292);
    doc.text(`Blad ${page} van ${pages}`, 210 - MARGIN, 292, { align: 'right' });
  }
  doc.save(`productielijst ${scope.replace(',', '')}.pdf`);
}
