import { useState } from 'react';
import { productionList } from '../../lib/production';
import type { Order } from '../../store/orders';
import s from './Admin.module.css';

/** The production list as a PDF file. */
export function DownloadButton({ orders, scope }: { orders: Order[]; scope: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed'>('idle');
  const download = async () => {
    setState('busy');
    try {
      // Loaded on demand: the PDF library is large and only needed here.
      const { downloadProductionPdf } = await import('./productionPdf');
      await downloadProductionPdf(productionList(orders), scope);
      setState('idle');
    } catch {
      setState('failed');
    }
  };
  return (
    <>
      <button type="button" className={s.tool} onClick={() => void download()} disabled={state === 'busy' || !orders.length}>{state === 'busy' ? 'Even geduld' : 'Download als pdf'}</button>
      <span className={s.toolError} role="status">{state === 'failed' && 'De pdf kon niet gemaakt worden. Probeer het opnieuw.'}</span>
    </>
  );
}
