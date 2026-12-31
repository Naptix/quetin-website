import * as Tabs from '@radix-ui/react-tabs';
import clsx from 'clsx';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { LocationId, PickupDay } from '../../data/shop';
import { euro } from '../../lib/format';
import { orderTotal } from '../../lib/pricing';
import { productionList, scopeLabel } from '../../lib/production';
import type { Order, OrderChanges, Status } from '../../store/orders';
import { downloadBackup } from './backup';
import { Arrivals } from './Arrivals';
import { Count } from './Count';
import { DownloadButton } from './DownloadButton';
import { NewOrderButton, type AddOrder } from './NewOrderButton';
import { OrdersList, type Sort } from './OrdersList';
import { PickupPrint } from './PrintLists';
import { ProductionTable } from './ProductionTable';
import { PickupFilter } from './PickupFilter';
import { useMarker } from './useMarker';
import s from './Admin.module.css';

const NONE: string[] = [];
const wholeEuro = (v: number) => `± ${euro(v).replace(/,00$/, '')}`;

interface Props {
  orders: Order[];
  onAdd: AddOrder;
  onStatus: (no: string, status: Status) => void;
  onSave: (no: string, changes: OrderChanges) => Promise<void>;
  /** Left out for staff who may not remove orders. */
  onDelete?: (no: string) => Promise<void>;
  /** Left out in the demo, which cannot send mail. */
  onMail?: (no: string, message: string) => Promise<void>;
  intro: ReactNode;
  /** Numbers of the orders that came in while the page was open. */
  arrived?: string[];
  /** Something went wrong while loading or saving. */
  problem?: string;
  actions?: ReactNode;
}

export function AdminPage({ orders, onAdd, onStatus, onSave, onDelete, onMail, intro, arrived = NONE, problem, actions }: Props) {
  const [day, setDay] = useState<'alle' | PickupDay>('alle');
  const [loc, setLoc] = useState<'alle' | LocationId>('alle');
  const [tab, setTab] = useState('orders');
  const [sort, setSort] = useState<Sort>('besteld');
  const [category, setCategory] = useState('alle');
  const [added, setAdded] = useState('');
  const tabs = useMarker<HTMLDivElement>(tab);
  // The pick-up list only exists on paper: it replaces the open tab while its print window is open.
  const [pickup, setPickup] = useState(false);
  useEffect(() => {
    const done = () => setPickup(false);
    window.addEventListener('afterprint', done);
    return () => window.removeEventListener('afterprint', done);
  }, []);
  const printPickup = () => {
    flushSync(() => setPickup(true));
    window.print();
  };
  const filtered = useMemo(() => orders.filter((o) => (day === 'alle' || o.date === day) && (loc === 'alle' || o.loc === loc)), [orders, day, loc]);
  const active = useMemo(() => filtered.filter((o) => o.status !== 'geannuleerd'), [filtered]);
  const unreadable = active.filter((o) => o.unreadable?.length);
  const revenue = active.reduce((sum, o) => sum + orderTotal(o.lines), 0);
  const toRoast = active.flatMap((o) => o.lines.filter(([, , precooked]) => precooked)).length;
  const days: PickupDay[] = day === 'alle' ? ['24/12', '31/12'] : [day];
  const locations: LocationId[] = loc === 'alle' ? ['M', 'S'] : [loc];
  const scope = scopeLabel(days, locations);
  const production = useMemo(() => (tab === 'production' ? productionList(active) : []), [tab, active]);
  // A category without orders for this day or place falls back to everything.
  const chosen = production.some((c) => c.id === category) ? category : 'alle';

  return (
    <div className={`container ${s.page}`}>
      <h1>Feestbestellingen</h1>
      <p className={`small ${s.intro}`}>{intro}</p>
      <div role="alert">
        {problem && <p className={s.problem}>{problem}</p>}
        {unreadable.length > 0 && <p className={s.problem}>Niet alle gerechten van {unreadable.map((o) => o.no).join(', ')} staan nog op de kaart. Die gerechten tellen niet mee in de productielijst: bel de klant even na.</p>}
      </div>

      <div className={s.figs}>
        <div><strong><Count value={active.length} /></strong>bestellingen</div>
        <div><strong><Count value={filtered.filter((o) => o.status === 'nieuw').length} /></strong>nog te bevestigen</div>
        <div><strong><Count value={toRoast} /></strong>af te bakken</div>
        <div><strong><Count value={Math.round(revenue)} show={wholeEuro} /></strong>geschatte omzet</div>
      </div>

      <div className={s.toolbar}>
        <PickupFilter day={day} loc={loc} onDay={setDay} onLoc={setLoc} />
        {actions && <div className={s.actions}>{actions}</div>}
      </div>

      {pickup && <div className={s.printOnly}><PickupPrint orders={filtered} days={days} locations={locations} /></div>}
      <Tabs.Root value={tab} onValueChange={setTab} className={clsx(pickup && s.screenOnly)}>
        <div className={s.tabsRow}>
          <Tabs.List ref={tabs} className={s.tabsList} aria-label="Weergave">
            <Tabs.Trigger value="orders">Bestellingen</Tabs.Trigger>
            <Tabs.Trigger value="production">Productielijst</Tabs.Trigger>
          </Tabs.List>
          <div className={s.tools}>
            {tab === 'orders' && (
              <NewOrderButton
                date={day === 'alle' ? '' : day} loc={loc === 'alle' ? '' : loc} onAdd={onAdd}
                onAdded={(no, name) => setAdded(`Bestelling ${no} van ${name} is toegevoegd.`)}
              />
            )}
            <button type="button" className={s.tool} onClick={() => window.print()}>{tab === 'orders' ? 'Bestellingen afdrukken' : 'Productielijst afdrukken'}</button>
            {tab === 'orders'
              ? <>
                <button type="button" className={s.tool} onClick={printPickup}>Afhaallijst afdrukken</button>
                <button type="button" className={s.tool} onClick={() => downloadBackup(orders)}>Reservekopie downloaden</button>
              </>
              : <DownloadButton categories={chosen === 'alle' ? production : production.filter((c) => c.id === chosen)} scope={scope} />}
          </div>
        </div>
        <p className={s.added} role="status">{added}</p>
        <Tabs.Content value="orders"><OrdersList orders={filtered} scope={scope} fresh={arrived} sort={sort} onSort={setSort} onStatus={onStatus} onSave={onSave} onDelete={onDelete} onMail={onMail} /></Tabs.Content>
        <Tabs.Content value="production"><ProductionTable orders={active} categories={production} scope={scope} chosen={chosen} onChoose={setCategory} /></Tabs.Content>
      </Tabs.Root>
      <Arrivals
        orders={orders} arrived={arrived}
        onShow={() => { setDay('alle'); setLoc('alle'); setSort('laatst'); setTab('orders'); document.querySelector('[role=tablist]')?.scrollIntoView({ block: 'start' }); }}
      />
    </div>
  );
}
