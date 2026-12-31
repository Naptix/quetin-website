import clsx from 'clsx';
import type { ButtonHTMLAttributes } from 'react';
import s from './Admin.module.css';

const ACTIONS = {
  edit: { text: 'Aanpassen', icon: 'M4 20h4L19 9l-4-4L4 16v4M13 7l4 4' },
  note: { text: 'Opmerkingen', icon: 'M4 5h16v11H11l-5 4v-4H4zM8 9h8M8 12h5' },
  mail: { text: 'Bevestiging mailen', icon: 'M3 6h18v12H3zM3 7l9 6 9-6' },
  remove: { text: 'Verwijderen', icon: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5' },
};

/** "Aanpassen" or "Verwijderen" beside an order or profile. `of` says which one, for screen readers. */
export function RowButton({ action, of, ...rest }: { action: keyof typeof ACTIONS; of: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const { text, icon } = ACTIONS[action];
  return (
    <button type="button" className={clsx(s.rowBtn, action !== 'edit' && s[action])} {...rest}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
      {text}<span className="vh">: {of}</span>
    </button>
  );
}
