import * as Dialog from '@radix-ui/react-dialog';
import { LOCATIONS, PICKUP_DAYS } from '../../data/shop';
import { euro } from '../../lib/format';
import { hasWeighed, orderTotal } from '../../lib/pricing';
import type { Order } from '../../store/orders';
import { Button, ButtonLink } from '../../components/Button';
import { OrderLine } from './OrderLine';
import panel from './OrderPanel.module.css';
import s from './ConfirmDialog.module.css';

export function ConfirmDialog({ order, onClose }: { order: Order | null; onClose: () => void }) {
  return (
    <Dialog.Root open={!!order} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={s.overlay} />
        <Dialog.Content className={s.content}>
          {order && (
            <>
              <Dialog.Title>Proefbestelling bewaard</Dialog.Title>
              <p className={s.nr}>{order.no}</p>
              <Dialog.Description>Afhalen op {PICKUP_DAYS[order.date].label} om {order.time}, {LOCATIONS[order.loc].full}.</Dialog.Description>
              {order.lines.map(([id, q]) => <OrderLine key={id} id={id} qty={q} />)}
              <div className={panel.sum}><span>Bij afhalen</span><strong>{hasWeighed(order.lines) ? '± ' : ''}{euro(orderTotal(order.lines))}</strong></div>
              <p className="small">Niets is naar de winkel verstuurd: dit prototype is nog niet gekoppeld. De bestelling staat wel in het overzicht van de zaak in deze browser.</p>
              <div className={s.acts}>
                <ButtonLink href="/beheer/" onClick={onClose}>Bekijk als de zaak</ButtonLink>
                <Dialog.Close asChild><Button variant="line">Sluiten</Button></Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
