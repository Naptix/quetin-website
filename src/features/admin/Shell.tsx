import { useSyncExternalStore, type ReactNode } from 'react';
import logo from '../../assets/logo.png';
import s from './Shell.module.css';

/** `hidden` pages are reached from the account menu instead of the bar. */
export interface View { id: string; label: string; content: ReactNode; hidden?: boolean }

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
          <a className={s.brand} href="#bestellingen"><img src={logo.src} alt="" width={44} height={44} /> Quetin beheer</a>
          {views.length > 0 && (
            <nav aria-label="Beheer">
              {views.filter((v) => !v.hidden).map((v) => <a key={v.id} href={`#${v.id}`} aria-current={v === view ? 'page' : undefined}>{v.label}</a>)}
            </nav>
          )}
          {account}
        </div>
      </header>
      <main>{children ?? view?.content}</main>
    </>
  );
}
