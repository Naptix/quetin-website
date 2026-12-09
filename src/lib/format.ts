const euroFmt = new Intl.NumberFormat('nl-BE', { style: 'currency', currency: 'EUR' });
const numFmt = new Intl.NumberFormat('nl-BE', { maximumFractionDigits: 2 });

export const euro = (v: number) => euroFmt.format(v);
export const num = (v: number) => numFmt.format(v);
