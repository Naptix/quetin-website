import * as Tabs from '@radix-ui/react-tabs';
import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { useMemo, useState } from 'react';
import { ITEMS } from '../../data/menu';
import type { LocationId, PickupDay } from '../../data/shop';
import { euro } from '../../lib/format';
import { orderTotal } from '../../lib/pricing';
import type { useOrders } from '../../store/orders';
import { OrdersList } from './OrdersList';
import { ProductionTable } from './ProductionTable';
import s from './Admin.module.css';

type Store = ReturnType<typeof useOrders>;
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

export function AdminPage({ store }: { store: Store }) {
  const [day, setDay] = useState<DayFilter>('alle');
  const [loc, setLoc] = useState<LocFilter>('alle');
  const filtered = useMemo(() => store.orders.filter((o) => (day === 'alle' || o.date === day) && (loc === 'alle' || o.loc === loc)), [store.orders, day, loc]);
  const revenue = filtered.reduce((sum, o) => sum + orderTotal(o.lines), 0);
  const turkeys = filtered.reduce((sum, o) => sum + o.lines.filter(([id]) => ITEMS[id]?.unit === 'stuffedTurkey').length, 0);

  return (
    <div className={`container ${s.page}`}>
      <h1>Feestbestellingen</h1>
      <p className="small">Zo ziet de zaak elke bestelling. Verzonnen voorbeelden zijn gemarkeerd; proefbestellingen uit deze browser komen erbij.</p>

      <div className={s.figs}>
        <div><strong>{filtered.length}</strong>bestellingen</div>
        <div><strong>{filtered.filter((o) => o.status === 'nieuw').length}</strong>nog te bevestigen</div>
        <div><strong>{turkeys}</strong>gevulde kalkoenen</div>
        <div><strong>± {euro(Math.round(revenue)).replace(/,00$/, '')}</strong>geschatte omzet</div>
      </div>

      <div className={s.toolbar}>
        <Segmented label="Afhaaldag" value={day} onChange={setDay} options={[['alle', 'Alle dagen'], ['24/12', '24 december'], ['31/12', '31 december']]} />
        <Segmented label="Afhaalplaats" value={loc} onChange={setLoc} options={[['alle', 'Beide'], ['M', 'Winkel'], ['S', 'Singelbeekstraat']]} />
        <div className={s.actions}>
          <button type="button" className={s.linkBtn} onClick={() => window.print()}>Afdrukken</button>
          <button type="button" className={s.linkBtn} onClick={store.reset}>Voorbeelden herstellen</button>
        </div>
      </div>

      <Tabs.Root defaultValue="orders">
        <Tabs.List className={s.tabsList} aria-label="Weergave">
          <Tabs.Trigger value="orders">Bestellingen</Tabs.Trigger>
          <Tabs.Trigger value="production">Productielijst</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="orders"><OrdersList orders={filtered} onStatus={store.setStatus} /></Tabs.Content>
        <Tabs.Content value="production"><ProductionTable orders={filtered} /></Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
