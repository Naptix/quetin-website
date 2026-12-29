import { ITEMS } from '../../data/menu';
import { LOCATIONS, PICKUP_DAYS, type LocationId, type PickupDay } from '../../data/shop';
import { euro } from '../../lib/format';
import { hasWeighed, isWeighed, linePrice, orderTotal, qtyLabel, sizeLabel } from '../../lib/pricing';
import { byNumber, type Order } from '../../store/orders';
import s from './PrintLists.module.css';

/** On paper: per order one row with its number and contact details, below it the dishes and the total. In the same order as on the screen. */
export function OrdersPrint({ orders, scope }: { orders: Order[]; scope: string }) {
  return (
    <table className={s.orders}>
      <colgroup><col /><col /><col /><col /><col /></colgroup>
      <thead><tr><th colSpan={5}>Bestellingen, {scope}</th></tr></thead>
      {orders.filter((o) => o.status !== 'geannuleerd').map((o) => (
        <tbody key={o.no}>
          <tr className={s.who}><th>{o.no}</th><td><b>{o.name}</b></td><td>{o.tel}</td><td>{o.mail}</td><td>{o.date} om {o.time}</td></tr>
          <tr>
            <td colSpan={5}>
              <ul>
                {o.lines.map((line, i) => {
                  const item = ITEMS[line[0]];
                  return (
                    <li key={i}>
                      <span>{item.roastable ? sizeLabel(line) : qtyLabel(item, line[1])}</span>
                      <span>{item.name}{item.unit === 'pack' && item.detail && `, ${item.detail}`}{line[2] && <b className={s.roast}>afbakken</b>}{line[3] && <mark>{line[3]}</mark>}</span>
                      <span>{isWeighed(item) ? '± ' : ''}{euro(linePrice(line))}</span>
                    </li>
                  );
                })}
              </ul>
              {!!o.unreadable?.length && <p>Let op: {o.unreadable.length} {o.unreadable.length === 1 ? 'gerecht staat' : 'gerechten staan'} niet meer op de kaart en ontbreekt hier.</p>}
              {o.note && <p>Opmerking: {o.note}</p>}
              <p className={s.sum}>Totaal {hasWeighed(o.lines) ? '± ' : ''}{euro(orderTotal(o.lines))}</p>
            </td>
          </tr>
        </tbody>
      ))}
    </table>
  );
}

/** On paper: who comes to collect, in order of number. Every place and day has its own sheet. */
export function PickupPrint({ orders, days, locations }: { orders: Order[]; days: PickupDay[]; locations: LocationId[] }) {
  const sheets = days.flatMap((day) => locations.map((loc) => ({ day, loc, list: orders.filter((o) => o.date === day && o.loc === loc && o.status !== 'geannuleerd').sort(byNumber) })));
  return sheets.filter((sheet) => sheet.list.length).map(({ day, loc, list }) => (
    <table key={day + loc} className={s.pickup}>
      <thead>
        <tr className={s.sheet}><th colSpan={3}>Afhaallijst, {LOCATIONS[loc].label}, {PICKUP_DAYS[day].label}</th></tr>
        <tr><th>Nr.</th><th>Naam</th><th>Telefoon</th></tr>
      </thead>
      <tbody>{list.map((o) => <tr key={o.no}><td><b>{o.no}</b></td><td>{o.name}</td><td>{o.tel}</td></tr>)}</tbody>
    </table>
  ));
}
