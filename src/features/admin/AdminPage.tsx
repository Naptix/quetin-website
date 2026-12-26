import * as Tabs from '@radix-ui/react-tabs';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { useMemo, useState, type ReactNode } from 'react';
import { ITEMS } from '../../data/menu';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../../data/shop';
import { euro } from '../../lib/format';
import { orderTotal } from '../../lib/pricing';
import type { Order, Status } from '../../store/orders';
import { OrdersList } from './OrdersList';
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
  onStatus: (no: string, status: Status) => void;
  intro: string;
  /** Something went wrong while loading or saving. */
  problem?: string;
  actions?: ReactNode;
}

export function AdminPage({ orders, onStatus, intro, problem, actions }: Props) {
  const [day, setDay] = useState<DayFilter>('alle');
  const [loc, setLoc] = useState<LocFilter>('alle');
  const filtered = useMemo(() => orders.filter((o) => (day === 'alle' || o.date === day) && (loc === 'alle' || o.loc === loc)), [orders, day, loc]);
  const active = filtered.filter((o) => o.status !== 'geannuleerd');
  const unreadable = active.filter((o) => o.unreadable);
  const revenue = active.reduce((sum, o) => sum + orderTotal(o.lines), 0);
  const turkeys = active.reduce((sum, o) => sum + o.lines.filter(([id]) => ITEMS[id]?.unit === 'stuffedTurkey').length, 0);

  return (
    <div className={`container ${s.page}`}>
      <h1>Feestbestellingen</h1>
      <p className={`small ${s.intro}`}>{intro}</p>
      <p className={s.printOnly}>
        {day === 'alle' ? 'Alle afhaaldagen' : `Afhalen op ${PICKUP_DAYS[day].label}`}, {loc === 'alle' ? 'beide afhaalplaatsen' : LOCATIONS[loc].full}. Afgedrukt op {new Date().toLocaleString('nl-BE', { dateStyle: 'short', timeStyle: 'short' })}.
      </p>
      <div role="alert">
        {problem && <p className={s.problem}>{problem}</p>}
        {unreadable.length > 0 && <p className={s.problem}>Niet alle gerechten van {unreadable.map((o) => o.no).join(', ')} staan nog op de kaart. Die gerechten tellen niet mee in de productielijst: bel de klant even na.</p>}
      </div>

      <div className={s.figs}>
        <div><strong>{active.length}</strong>bestellingen</div>
        <div><strong>{filtered.filter((o) => o.status === 'nieuw').length}</strong>nog te bevestigen</div>
        <div><strong>{turkeys}</strong>gevulde kalkoenen</div>
        <div><strong>± {euro(Math.round(revenue)).replace(/,00$/, '')}</strong>geschatte omzet</div>
      </div>

      <div className={s.toolbar}>
        <Segmented label="Afhaaldag" value={day} onChange={setDay} options={[['alle', 'Alle dagen'], ['24/12', '24 december'], ['31/12', '31 december']]} />
        <Segmented label="Afhaalplaats" value={loc} onChange={setLoc} options={[['alle', 'Beide'], ['M', 'Winkel'], ['S', 'Singelbeekstraat']]} />
        <div className={s.actions}>
          <button type="button" className={s.linkBtn} onClick={() => window.print()}>Afdrukken</button>
          {actions}
        </div>
      </div>

      <Tabs.Root defaultValue="orders">
        <Tabs.List className={s.tabsList} aria-label="Weergave">
          <Tabs.Trigger value="orders">Bestellingen</Tabs.Trigger>
          <Tabs.Trigger value="production">Productielijst</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="orders"><OrdersList orders={filtered} onStatus={onStatus} /></Tabs.Content>
        <Tabs.Content value="production"><ProductionTable orders={active} /></Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
