import { useSyncExternalStore, type ReactNode } from 'react';
import s from './Shell.module.css';

export interface View { id: string; label: string; content: ReactNode }

const subscribe = (changed: () => void) => {
  window.addEventListener('hashchange', changed);
  return () => window.removeEventListener('hashchange', changed);
};

/** The frame around every page of the shop's tool. The page is in the address (#profielen), so the back button works. */
export function Shell({ views = [], account, children }: { views?: View[]; account?: ReactNode; children?: ReactNode }) {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1));
  const view = views.find((v) => v.id === hash) ?? views[0];
  return (
    <>
      <header className={s.bar}>
        <div className={`container ${s.in}`}>
          <span className={s.brand}>Quetin beheer</span>
          {views.length > 1 && (
            <nav aria-label="Beheer">
              {views.map((v) => <a key={v.id} href={`#${v.id}`} aria-current={v === view ? 'page' : undefined}>{v.label}</a>)}
            </nav>
          )}
          {account}
        </div>
      </header>
      <main>{children ?? view?.content}</main>
    </>
  );
}
