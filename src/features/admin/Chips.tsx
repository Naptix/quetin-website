import s from './Chips.module.css';

export interface Chip<T extends string> { id: T; label: string; count?: number; /** Colour of the dot in front. */ dot?: string }

/** One choice out of many, with how much there is behind each. Wraps to more lines on a small screen. */
export function Chips<T extends string>({ label, value, chips, onChange }: { label: string; value: T; chips: Chip<T>[]; onChange: (id: T) => void }) {
  return (
    <div className={s.chips} role="group" aria-label={label}>
      {chips.map((c) => (
        <button key={c.id} type="button" aria-pressed={c.id === value} onClick={() => onChange(c.id)}>
          {c.dot && <span className={s.dot} style={{ background: c.dot }} />}{c.label}{c.count !== undefined && <> <span className={s.count}>{c.count}</span></>}
        </button>
      ))}
    </div>
  );
}
