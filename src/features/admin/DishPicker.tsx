import { useId, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { MENU, type MenuItem } from '../../data/menu';
import { fullName } from '../../lib/pricing';
import f from '../order/Checkout.module.css';
import s from './DishPicker.module.css';

/** Without capitals and accents, so "consomme" finds "Consommé". */
const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const SEARCHABLE = MENU.map((category) => ({
  id: category.id,
  title: category.title,
  items: category.items.map((item) => ({ item, text: plain(`${item.name} ${item.detail ?? ''} ${category.title}`) })),
}));

interface Props {
  id: string;
  ref: Ref<HTMLInputElement>;
  isChosen: (item: MenuItem) => boolean;
  onPick: (item: MenuItem) => void;
}

/** A list of all dishes that narrows down while typing. */
export function DishPicker({ id, ref, isChosen, onPick }: Props) {
  const listId = useId();
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const words = plain(query).split(/\s+/).filter(Boolean);
  const groups = SEARCHABLE
    .map((c) => ({ ...c, items: c.items.filter(({ text }) => words.every((w) => text.includes(w))).map(({ item }) => item) }))
    .filter((c) => c.items.length);
  const found = groups.flatMap((c) => c.items);
  const optionId = (item: MenuItem) => `${listId}-${item.id}`;

  const move = (to: number) => {
    setActive(to);
    document.getElementById(optionId(found[to]))?.scrollIntoView({ block: 'nearest' });
  };
  const pick = (item: MenuItem) => {
    setQuery('');
    setActive(0);
    setOpen(false);
    onPick(item);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    // Enter chooses a dish here, it never saves the order.
    e.preventDefault();
    if (!open) setOpen(true);
    else if (!found.length) return;
    else if (e.key === 'Enter') pick(found[active]);
    else move((active + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length);
  };

  return (
    <div className={s.picker}>
      <input
        ref={ref} id={id} className={f.field} type="text" role="combobox" autoComplete="off" placeholder="Zoek of kies een gerecht"
        aria-expanded={open} aria-autocomplete="list" aria-controls={open ? listId : undefined}
        aria-activedescendant={open && found[active] ? optionId(found[active]) : undefined}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); list.current?.scrollTo(0, 0); }}
        onClick={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      <svg className={s.arrow} viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      {open && (
        // Keeps the focus in the search field while clicking or scrolling in the list.
        <div ref={list} className={s.list} id={listId} role="listbox" aria-label="Gerechten" onMouseDown={(e) => e.preventDefault()}>
          {groups.map((c) => (
            <div key={c.id} role="group" aria-labelledby={`${listId}-${c.id}-title`}>
              <div className={s.group} id={`${listId}-${c.id}-title`} role="presentation">{c.title}</div>
              {c.items.map((item) => (
                <div key={item.id} id={optionId(item)} role="option" aria-selected={item === found[active]} className={s.option} onMouseMove={() => setActive(found.indexOf(item))} onClick={() => pick(item)}>
                  {fullName(item)}{isChosen(item) && <span className={s.chosen}>al gekozen</span>}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
      <p className={s.none} role="status">{open && !found.length && 'Geen gerecht gevonden.'}</p>
    </div>
  );
}
