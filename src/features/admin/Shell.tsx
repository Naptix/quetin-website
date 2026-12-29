import * as Menu from '@radix-ui/react-dropdown-menu';
import { useSyncExternalStore, type ReactNode } from 'react';
import logo from '../../assets/logo.png';
import { useMarker } from './useMarker';
import s from './Shell.module.css';

/** `hidden` pages are reached from the account menu instead of the bar. Pages with the same `group` share one button in the bar that opens a list. */
export interface View { id: string; label: string; content: ReactNode; hidden?: boolean; group?: string }

function Group({ label, views, current }: { label: string; views: View[]; current?: View }) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className={s.group} aria-current={views.some((v) => v === current) ? 'page' : undefined}>
        {label}<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      </Menu.Trigger>
      <Menu.Portal><Menu.Content className={s.menu} align="start" sideOffset={4}>
        {views.map((v) => <Menu.Item key={v.id} asChild><a href={`#${v.id}`} aria-current={v === current ? 'page' : undefined}>{v.label}</a></Menu.Item>)}
      </Menu.Content></Menu.Portal>
    </Menu.Root>
  );
}

const subscribe = (changed: () => void) => {
  window.addEventListener('hashchange', changed);
  return () => window.removeEventListener('hashchange', changed);
};

/** The frame around every page of the shop's tool. The page is in the address (#profielen), so the back button works. */
export function Shell({ views = [], account, children }: { views?: View[]; account?: ReactNode; children?: ReactNode }) {
  const hash = useSyncExternalStore(subscribe, () => location.hash.slice(1));
  const view = views.find((v) => v.id === hash || (hash && v.id.startsWith(`${hash}-`))) ?? views[0];
  const nav = useMarker<HTMLElement>(`${view?.id} ${views.length}`);
  const inBar = views.filter((v) => !v.hidden);
  return (
    <>
      <header className={s.bar}>
        <div className={`container ${s.in}`}>
          <a className={s.brand} href="#bestellingen"><img src={logo.src} alt="" width={44} height={44} /> Quetin beheer</a>
          {views.length > 0 && (
            <nav ref={nav} aria-label="Beheer">
              {inBar.map((v, i) => v.group
                ? inBar[i - 1]?.group !== v.group && <Group key={v.group} label={v.group} views={inBar.filter((o) => o.group === v.group)} current={view} />
                : <a key={v.id} href={`#${v.id}`} aria-current={v === view ? 'page' : undefined}>{v.label}</a>)}
            </nav>
          )}
          {account}
        </div>
      </header>
      <main key={view?.id} className={s.main}>{children ?? view?.content}</main>
    </>
  );
}
