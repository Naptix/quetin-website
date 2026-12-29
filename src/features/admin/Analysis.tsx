import type { SupabaseClient } from '@supabase/supabase-js';
import { useMemo, useState } from 'react';
import { PAGES } from '../../data/pages';
import type { LocationId, PickupDay } from '../../data/shop';
import { belgianDay, orderAnalysis, perDay } from '../../lib/analysis';
import { euro } from '../../lib/format';
import { SITE_LIVE } from '../../lib/site';
import { useLiveOrders } from '../../store/liveOrders';
import type { Order } from '../../store/orders';
import { useSiteCounts, type SiteCounts } from '../../store/siteCounts';
import { BarList, Columns } from './Chart';
import { Count } from './Count';
import { PickupFilter } from './PickupFilter';
import { Segmented } from './Segmented';
import a from './Analysis.module.css';
import s from './Admin.module.css';

const PERIODS = { 7: '7 dagen', 30: '30 dagen', 90: '3 maanden', 365: '1 jaar' };
type Period = `${keyof typeof PERIODS}`;
const wholeEuro = (v: number) => euro(Math.round(v)).replace(/,00$/, '');

const aboutEuro = (v: number) => `± ${wholeEuro(v)}`;

const daysBefore = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

function Visits({ counts, days, orders }: { counts: SiteCounts; days: number; orders: Order[] }) {
  if (!counts.since) return <p className={s.empty}>Nog geen bezoek geteld. De eerste cijfers verschijnen zodra iemand de site opent.</p>;
  const from = daysBefore(counts.today, days - 1);
  const first = counts.since > from ? counts.since : from;
  const of = (kind: string) => counts.totals.filter((t) => t.kind === kind);
  const sum = (kind: string) => of(kind).reduce((total, t) => total + t.count, 0);
  const visits = sum('toestel');
  const views = sum('pagina');
  const online = orders.filter((o) => !o.byShop && o.createdAt && belgianDay(o.createdAt) >= first).length;
  const orderViews = of('pagina').find((p) => p.value === '/feestdagen/')?.count ?? 0;
  const change = counts.since <= daysBefore(from, days) && counts.previous ? Math.round((visits / counts.previous - 1) * 100) : null;
  const bars = (kind: string, name = (v: string) => v) => of(kind).map((t) => ({ label: name(t.value), title: name(t.value), value: t.count }));
  const hours = new Map(of('uur').map((t) => [Number(t.value), t.count]));

  return (
    <>
      <div className={s.figs}>
        <div><strong><Count value={visits} /></strong>{visits === 1 ? 'bezoek' : 'bezoeken'}{change !== null && <><br /><span className="small">{change === 0 ? 'evenveel als' : `${Math.abs(change)}% ${change > 0 ? 'meer' : 'minder'} dan`} de {days} dagen ervoor</span></>}</div>
        <div><strong><Count value={views} /></strong>pagina’s bekeken</div>
        <div><strong><Count value={orderViews} /></strong>keer de bestelpagina bekeken</div>
        <div><strong><Count value={online} /></strong>{online === 1 ? 'online bestelling' : 'online bestellingen'}</div>
      </div>
      <p className="small">Geteld sinds {new Date(counts.since).toLocaleDateString('nl-BE', { dateStyle: 'long', timeZone: 'UTC' })}. Een bezoek begint wanneer iemand vanaf een andere plek op de site komt. Wie later terugkomt, telt opnieuw mee.</p>
      <div className={a.charts}>
        <div className={a.full}><Columns title={first.slice(0, 7) !== counts.today.slice(0, 7) && days > 92 ? 'Bezoeken per maand' : 'Bezoeken per dag'} unit={['bezoek', 'bezoeken']} bars={perDay(new Map(counts.days.map((d) => [d.day, d.count])), first, counts.today)} /></div>
        <BarList title="Meest bekeken pagina’s" bars={bars('pagina', (path) => PAGES[path] ?? path).slice(0, 8)} />
        {visits > 0 && <BarList title="Hoe bezoekers binnenkomen" bars={bars('bron')} />}
        {visits > 0 && <BarList title="Toestel" bars={bars('toestel')} show={(v) => `${Math.round((v / visits) * 100)}%`} />}
        {visits > 0 && <Columns small title="Uur van de dag" unit={['bezoek', 'bezoeken']} bars={Array.from({ length: 24 }, (_, h) => ({ label: `${h}u`, title: `Tussen ${h} en ${h + 1} uur`, value: hours.get(h) ?? 0 }))} />}
      </div>
    </>
  );
}

function OrderFigures({ orders }: { orders: Order[] }) {
  const o = useMemo(() => orderAnalysis(orders), [orders]);
  if (!o.count) return <p className={s.empty}>Geen bestellingen voor deze keuze.</p>;
  return (
    <>
      <div className={s.figs}>
        <div><strong><Count value={o.count} /></strong>{o.count === 1 ? 'bestelling' : 'bestellingen'}</div>
        <div><strong><Count value={Math.round(o.revenue)} show={aboutEuro} /></strong>geschatte omzet</div>
        <div><strong><Count value={Math.round(o.average)} show={aboutEuro} /></strong>gemiddeld per bestelling</div>
        <div><strong><Count value={o.count - o.byShop} /></strong>online besteld, {o.byShop} zelf ingevoerd</div>
      </div>
      <div className={a.charts}>
        <BarList title="Populairste gerechten, in aantal bestellingen" bars={o.dishes.slice(0, 10)} />
        <BarList title="Geschatte omzet per categorie" bars={o.categories} show={wholeEuro} />
        {o.ordered.length > 1 && <div className={a.full}><Columns title="Wanneer er besteld werd" unit={['bestelling', 'bestellingen']} bars={o.ordered} /></div>}
        {o.pickups.map((p) => <Columns key={p.title} small title={`Drukte bij het afhalen: ${p.title}`} unit={['bestelling', 'bestellingen']} bars={p.bars} />)}
      </div>
    </>
  );
}

const Loading = ({ what, problem }: { what: string; problem: string }) => (problem ? <p className={s.problem} role="alert">{problem}</p> : <p role="status">{what} worden geladen.</p>);

/** For the boss: how the website is visited. */
export function SiteAnalysis({ db }: { db: SupabaseClient }) {
  const [period, setPeriod] = useState<Period>('30');
  const { counts, failed, loading } = useSiteCounts(db, Number(period));
  const { orders } = useLiveOrders(db);
  return (
    <div className={`container ${s.page}`}>
      <h1>Analyse van de website</h1>
      {!SITE_LIVE && <p className={`small ${s.intro}`}>Bezoek aan de voorbeeldsite. Vanaf de lancering beginnen de cijfers opnieuw.</p>}
      <div className={a.filter}><Segmented label="Periode" value={period} onChange={setPeriod} options={Object.entries(PERIODS).map(([days, label]) => [days as Period, label])} /></div>
      {counts && failed && <p className={s.problem} role="alert">De bezoekcijfers konden niet vernieuwd worden. Controleer de internetverbinding.</p>}
      {counts
        ? <div className={loading ? a.loading : undefined} aria-busy={loading}><Visits counts={counts} days={Number(period)} orders={orders ?? []} /></div>
        : <Loading what="De cijfers" problem={failed ? 'De bezoekcijfers konden niet geladen worden. Controleer de internetverbinding.' : ''} />}
    </div>
  );
}

/** For the boss: what is ordered this season, also for one day or place. */
export function OrderAnalysis({ db }: { db: SupabaseClient }) {
  const [day, setDay] = useState<'alle' | PickupDay>('alle');
  const [loc, setLoc] = useState<'alle' | LocationId>('alle');
  const { orders, problem } = useLiveOrders(db);
  const chosen = useMemo(() => orders?.filter((o) => (day === 'alle' || o.date === day) && (loc === 'alle' || o.loc === loc)), [orders, day, loc]);
  return (
    <div className={`container ${s.page}`}>
      <h1>Analyse van de bestellingen</h1>
      {!SITE_LIVE && <p className={`small ${s.intro}`}>Cijfers van de testbestellingen. Geannuleerde bestellingen tellen niet mee.</p>}
      <div className={a.filter}>
        <PickupFilter day={day} loc={loc} onDay={setDay} onLoc={setLoc} />
      </div>
      {(!chosen || problem) && <Loading what="De bestellingen" problem={problem} />}
      {chosen && <OrderFigures orders={chosen} />}
    </div>
  );
}
