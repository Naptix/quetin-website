import * as ToggleGroup from '@radix-ui/react-toggle-group';
import { useMarker } from './useMarker';
import s from './Admin.module.css';

/** A choice between a few options, all visible at once. */
export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  const group = useMarker<HTMLDivElement>(value);
  return (
    <div className={s.field} role="group" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      <ToggleGroup.Root ref={group} type="single" className={s.seg} value={value} onValueChange={(v) => v && onChange(v as T)} aria-label={label}>
        {options.map(([v, l]) => <ToggleGroup.Item key={v} value={v}>{l}</ToggleGroup.Item>)}
      </ToggleGroup.Root>
    </div>
  );
}
