import * as Menu from '@radix-ui/react-dropdown-menu';
import { useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode } from 'react';
import logo from '../../assets/logo.png';
import { useMarker } from './useMarker';
import s from './Shell.module.css';

/** `hidden` pages are reached from the account menu instead of the bar. Pages with the same `group` share one button in the bar that opens a list. */
export interface View { id: string; label: string; content: ReactNode; hidden?: boolean; group?: string }

/** Opens when the mouse is on it. A click, a tap and the keyboard work too. */
function Group({ label, views, current }: { label: string; views: View[]; current?: View }) {
  const [open, setOpen] = useState(false);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Where the focus was before the mouse opened the list, to give it back afterwards. */
  const before = useRef<Element | null>(null);
  const enter = (e: PointerEvent) => {
    clearTimeout(closing.current);
    if (e.pointerType !== 'mouse' || open) return;
    before.current = document.activeElement;
    setOpen(true);
  };
  // A short wait, so the mouse can cross the gap between the button and the list.
  const leave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') closing.current = setTimeout(() => setOpen(false), 180);
  };
  return (
    <Menu.Root modal={false} open={open} onOpenChange={setOpen}>
      <Menu.Trigger
        className={s.group} onPointerEnter={enter} onPointerLeave={leave}
        // The mouse already opened it: a click must not close it again.
        onPointerDown={(e) => { if (e.pointerType === 'mouse' && open) e.preventDefault(); }}
        aria-current={views.some((v) => v === current) ? 'page' : undefined}>
        {label}<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      </Menu.Trigger>
      <Menu.Portal><Menu.Content
        className={s.menu} align="start" sideOffset={4} onPointerEnter={enter} onPointerLeave={leave}
        onCloseAutoFocus={(e) => {
          if (!before.current) return;
          e.preventDefault();
          if (before.current instanceof HTMLElement) before.current.focus({ preventScroll: true });
          before.current = null;
        }}
      >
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
