import * as Tabs from '@radix-ui/react-tabs';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import clsx from 'clsx';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { LocationId, PickupDay } from '../../data/shop';
import { euro } from '../../lib/format';
import { orderTotal } from '../../lib/pricing';
import { scopeLabel } from '../../lib/production';
import type { Order, OrderChanges, Status } from '../../store/orders';
import { DownloadButton } from './DownloadButton';
import { NewOrderButton, type AddOrder } from './NewOrderButton';
import { OrdersList } from './OrdersList';
import { PickupPrint } from './PrintLists';
import { ProductionTable } from './ProductionTable';
import s from './Admin.module.css';

type DayFilter = 'alle' | PickupDay;
type LocFilter = 'alle' | LocationId;

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className={s.field} role="group" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      <ToggleGroup.Root type="single" className={s.seg} value={value} onValueChange={(v) => v && onChange(v as T)} aria-label={label}>
        {options.map(([v, l]) => <ToggleGroup.Item key={v} value={v}>{l}</ToggleGroup.Item>)}
      </ToggleGroup.Root>
    </div>
  );
}

interface Props {
  orders: Order[];
  onAdd: AddOrder;
  onStatus: (no: string, status: Status) => void;
  onSave: (no: string, changes: OrderChanges) => Promise<void>;
  /** Left out for staff who may not remove orders. */
  onDelete?: (no: string) => Promise<void>;
  intro: string;
  /** Something went wrong while loading or saving. */
  problem?: string;
  actions?: ReactNode;
}

export function AdminPage({ orders, onAdd, onStatus, onSave, onDelete, intro, problem, actions }: Props) {
  const [day, setDay] = useState<DayFilter>('alle');
  const [loc, setLoc] = useState<LocFilter>('alle');
  const [tab, setTab] = useState('orders');
  const [added, setAdded] = useState('');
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
  const active = filtered.filter((o) => o.status !== 'geannuleerd');
  const unreadable = active.filter((o) => o.unreadable?.length);
  const revenue = active.reduce((sum, o) => sum + orderTotal(o.lines), 0);
  const toRoast = active.flatMap((o) => o.lines.filter(([, , precooked]) => precooked)).length;
  const days: PickupDay[] = day === 'alle' ? ['24/12', '31/12'] : [day];
  const locations: LocationId[] = loc === 'alle' ? ['M', 'S'] : [loc];
  const scope = scopeLabel(days, locations);

  return (
    <div className={`container ${s.page}`}>
      <h1>Feestbestellingen</h1>
      <p className={`small ${s.intro}`}>{intro}</p>
      <div role="alert">
        {problem && <p className={s.problem}>{problem}</p>}
        {unreadable.length > 0 && <p className={s.problem}>Niet alle gerechten van {unreadable.map((o) => o.no).join(', ')} staan nog op de kaart. Die gerechten tellen niet mee in de productielijst: bel de klant even na.</p>}
      </div>

      <div className={s.figs}>
        <div><strong>{active.length}</strong>bestellingen</div>
        <div><strong>{filtered.filter((o) => o.status === 'nieuw').length}</strong>nog te bevestigen</div>
        <div><strong>{toRoast}</strong>af te bakken</div>
        <div><strong>± {euro(Math.round(revenue)).replace(/,00$/, '')}</strong>geschatte omzet</div>
      </div>

      <div className={s.toolbar}>
        <Segmented label="Afhaaldag" value={day} onChange={setDay} options={[['alle', 'Alle dagen'], ['24/12', '24 december'], ['31/12', '31 december']]} />
        <Segmented label="Afhaalplaats" value={loc} onChange={setLoc} options={[['alle', 'Beide'], ['M', 'Winkel'], ['S', 'Afhaalpunt']]} />
        {actions && <div className={s.actions}>{actions}</div>}
      </div>

      {pickup && <div className={s.printOnly}><PickupPrint orders={filtered} days={days} locations={locations} /></div>}
      <Tabs.Root value={tab} onValueChange={setTab} className={clsx(pickup && s.screenOnly)}>
        <div className={s.tabsRow}>
          <Tabs.List className={s.tabsList} aria-label="Weergave">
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
              ? <button type="button" className={s.tool} onClick={printPickup}>Afhaallijst afdrukken</button>
              : <DownloadButton orders={active} scope={scope} />}
          </div>
        </div>
        <p className={s.added} role="status">{added}</p>
        <Tabs.Content value="orders"><OrdersList orders={filtered} scope={scope} onStatus={onStatus} onSave={onSave} onDelete={onDelete} /></Tabs.Content>
        <Tabs.Content value="production"><ProductionTable orders={active} days={days} locations={locations} /></Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
