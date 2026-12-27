import { useState } from 'react';
import type { NewOrder } from '../../store/orders';
import { Modal } from './Modal';
import { OrderEditor, type Draft } from './OrderEditor';
import s from './Admin.module.css';

export type AddOrder = (id: string, order: NewOrder) => Promise<string>;

interface Props {
  /** The day and place chosen in the filters, so they are already filled in. */
  date: Draft['date'];
  loc: Draft['loc'];
  onAdd: AddOrder;
  onAdded: (no: string, name: string) => void;
}

function NewOrderForm({ date, loc, onAdd, onAdded, onClose }: Props & { onClose: () => void }) {
  // Stays the same when saving is tried again, so an order never arrives twice.
  const [id] = useState(() => crypto.randomUUID());
  const [draft] = useState<Draft>({ name: '', tel: '', mail: '', note: '', date, loc, time: '', lines: [] });
  return <OrderEditor order={draft} onSave={async (order) => onAdded(await onAdd(id, order), order.name)} onClose={onClose} />;
}

/** The shop enters an order by hand, for example one taken over the phone. */
export function NewOrderButton(props: Props) {
  return (
    <Modal
      wide
      title="Bestelling toevoegen"
      trigger={(
        <button type="button" className={`${s.tool} ${s.addTool}`}>
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Bestelling toevoegen
        </button>
      )}
    >
      {(close) => <NewOrderForm {...props} onClose={close} />}
    </Modal>
  );
}
