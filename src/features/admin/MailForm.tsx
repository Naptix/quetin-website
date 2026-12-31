import { useId, useState } from 'react';
import { Button } from '../../components/Button';
import { MAX_MESSAGE } from '../../lib/mail';
import type { Order } from '../../store/orders';
import f from '../order/Checkout.module.css';
import d from '../order/ConfirmDialog.module.css';
import { useAction } from './Modal';
import { mailedAt } from './mailState';

/** Asks before mailing, takes an extra message along, and says whether the mail really left. */
export function MailForm({ order: o, onMail, onClose }: { order: Order; onMail: (message: string) => Promise<void>; onClose: () => void }) {
  const id = useId();
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAction();

  if (sent) {
    return (
      <>
        <p role="status">De mail is verzonden naar <b>{o.mail}</b>.</p>
        <div className={d.acts}><Button autoFocus onClick={onClose}>Sluiten</Button></div>
      </>
    );
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); void run(async () => { await onMail(message.trim()); setSent(true); }); }}>
      <p>{o.name} krijgt op <b>{o.mail}</b> de bestelling zoals ze nu in het beheer staat, met de bestelbon.{o.confirmation?.sentAt && ` De vorige mail vertrok op ${mailedAt(o.confirmation.sentAt)}.`}</p>
      <label className={f.label} htmlFor={id}>Extra bericht, mag leeg blijven</label>
      <textarea className={f.field} id={id} rows={4} maxLength={MAX_MESSAGE} value={message} aria-describedby={`${id}-hint`} onChange={(e) => setMessage(e.target.value)} />
      <p className="small" id={`${id}-hint`}>Komt bovenaan in de mail, niet op de bestelbon.</p>
      <p className={f.err} aria-live="polite">{error}</p>
      <div className={d.acts}>
        <Button type="submit" disabled={busy}>{busy ? 'Mail wordt verzonden' : 'Mail versturen'}</Button>
        <Button variant="line" disabled={busy} onClick={onClose}>Annuleren</Button>
      </div>
    </form>
  );
}
