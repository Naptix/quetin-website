import * as Dialog from '@radix-ui/react-dialog';
import { LOCATIONS, PICKUP_DAYS } from '../../data/shop';
import { BACKEND } from '../../lib/backend';
import { euro } from '../../lib/format';
import { SITE_LIVE } from '../../lib/site';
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
              <Dialog.Title>{SITE_LIVE ? 'Uw bestelling is ontvangen' : 'Testbestelling bewaard'}</Dialog.Title>
              <p className={s.nr}>{order.no}</p>
              <Dialog.Description>Afhalen op {PICKUP_DAYS[order.date].label} om {order.time}, {LOCATIONS[order.loc].full}.</Dialog.Description>
              {order.lines.map((line, i) => <OrderLine key={i} line={line} />)}
              <div className={panel.sum}><span>Bij afhalen</span><strong>{hasWeighed(order.lines) ? '± ' : ''}{euro(orderTotal(order.lines))}</strong></div>
              {BACKEND && order.mail && <p>Wij mailen uw bevestiging met bestelbon naar {order.mail}. Niets ontvangen? Kijk ook bij uw ongewenste mail.</p>}
              <p className="small">{SITE_LIVE ? 'Noteer uw bestelnummer of neem een schermafbeelding. U betaalt bij het afhalen.' : `Dit is een test: de winkel maakt deze bestelling niet klaar. Ze staat wel in het overzicht van de zaak${BACKEND ? '' : ' in deze browser'}.`}</p>
              <div className={s.acts}>
                {!SITE_LIVE && <ButtonLink href="/beheer/" onClick={onClose}>Bekijk als de zaak</ButtonLink>}
                <Dialog.Close asChild><Button variant="line">Sluiten</Button></Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
