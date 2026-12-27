import { useId, useState } from 'react';
import type { Bar } from '../../lib/analysis';
import { num } from '../../lib/format';
import s from './Chart.module.css';

/** A round number at or above the highest bar, so the line at the top is easy to read. */
function niceTop(max: number) {
  if (max <= 4) return 4;
  const unit = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((n) => n * unit).find((n) => n >= max)!;
}

/** Bars over time. Hovering shows one bar's number; the table below has them all. */
export function Columns({ title, unit, bars, small }: { title: string; unit: [one: string, many: string]; bars: Bar[]; small?: boolean }) {
  const id = useId();
  const [active, setActive] = useState<number | null>(null);
  const top = niceTop(Math.max(...bars.map((b) => b.value)));
  const every = Math.ceil(bars.length / (small ? 4 : 10));
  const count = (n: number) => `${num(n)} ${n === 1 ? unit[0] : unit[1]}`;
  const shown = active === null ? undefined : bars[active];
  return (
    <figure className={s.chart} aria-labelledby={id}>
      <figcaption id={id}>{title}</figcaption>
      <div className={`${s.plot} ${small ? s.small : ''}`} aria-hidden="true" onPointerLeave={() => setActive(null)}>
        {[top, top / 2].map((n) => <span key={n} className={s.grid} style={{ bottom: `${(n / top) * 100}%` }}><span>{num(n)}</span></span>)}
        <div className={s.bars}>
          {bars.map((b, i) => (
            <div key={i} className={s.slot} data-active={i === active || undefined} onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
              <span className={s.bar} style={{ height: `${(b.value / top) * 100}%` }} />
              {i % every === 0 && <span className={`${s.tick} ${(i / every) % 2 ? s.extra : ''}`}>{b.label}</span>}
            </div>
          ))}
        </div>
        {shown && active !== null && (
          <div className={s.tip} style={{ left: `clamp(5rem, ${((active + 0.5) / bars.length) * 100}%, calc(100% - 5rem))` }}><strong>{count(shown.value)}</strong><br />{shown.title}</div>
        )}
      </div>
      <details>
        <summary>Toon als tabel<span className="vh">: {title}</span></summary>
        <table>
          <tbody>{bars.map((b, i) => <tr key={i}><th scope="row">{b.title}</th><td>{count(b.value)}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

/** A ranking: every row shows its name, a bar and its number. */
export function BarList({ title, bars, show = num }: { title: string; bars: Bar[]; show?: (value: number) => string }) {
  const id = useId();
  const max = Math.max(...bars.map((b) => b.value));
  return (
    <section className={s.chart} aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
      <ul className={s.list}>
        {bars.map((b) => (
          <li key={b.title}>
            <span>{b.label}</span> <span className={s.value}>{show(b.value)}</span>
            <span className={s.track} aria-hidden="true"><span style={{ width: `${(b.value / max) * 100}%` }} /></span>
          </li>
        ))}
      </ul>
    </section>
  );
}
