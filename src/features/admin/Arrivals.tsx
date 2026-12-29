import { useState } from 'react';
import type { Order } from '../../store/orders';
import s from './Admin.module.css';

/** Tells that orders came in while the page was open, until it is closed or they are looked at. */
export function Arrivals({ orders, arrived, onShow }: { orders: Order[]; arrived: string[]; onShow: () => void }) {
  const [seen, setSeen] = useState(0);
  const names = arrived.slice(seen).map((no) => orders.find((o) => o.no === no)?.name).filter(Boolean);
  const done = () => setSeen(arrived.length);
  return (
    <div role="status" className={s.arrivals}>
      {names.length > 0 && (
        <div key={arrived.length} className={s.toast}>
          <p><b>{names.length === 1 ? 'Nieuwe bestelling' : `${names.length} nieuwe bestellingen`}</b><br />{names.slice(-3).reverse().join(', ')}{names.length > 3 && ' en meer'}</p>
          <button type="button" onClick={() => { onShow(); done(); }}>Bekijken</button>
          <button type="button" onClick={done}>Sluiten</button>
        </div>
      )}
    </div>
  );
}
