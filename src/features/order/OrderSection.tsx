import * as Tabs from '@radix-ui/react-tabs';
import { useEffect, useRef, useState } from 'react';
import { MENU } from '../../data/menu';
import { glideTo } from '../../lib/glide';
import { storage } from '../../lib/storage';
import { useCart } from '../../store/cart';
import type { NewOrder, Order } from '../../store/orders';
import { ConfirmDialog } from './ConfirmDialog';
import { MenuRow } from './MenuRow';
import { OrderPanel } from './OrderPanel';
import s from './Menu.module.css';

type Place = (id: string, o: NewOrder) => Promise<string>;

export function OrderSection({ placeOrder }: { placeOrder: Place }) {
  const { cart, lines, clear } = useCart();
  const [tab, setTab] = useState(() => storage.get('quetin.tab.v4', 'kalkoen'));
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [open, setOpen] = useState(false);
  const [placed, setPlaced] = useState<Order | null>(null);
  /** One id per order: pressing the button again after a failed request must not create a second order. */
  const attempt = useRef({ id: '', content: '' });
  const panelTop = useRef<HTMLDivElement>(null);

  useEffect(() => storage.set('quetin.tab.v4', tab), [tab]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const changeTab = (next: string) => {
    setTab(next);
    const top = panelTop.current;
    if (top && top.getBoundingClientRect().top < 0) glideTo(top);
  };

  return (
    <section className={s.section} id="kaart">
      <div className="container">
        <div className={s.head}>
          <h2>De feestkaart</h2>
          <p>Dezelfde gerechten en prijzen als in onze folder. Kies wat u wil, wij zetten het klaar.</p>
        </div>
        <div className={s.layout}>
          <Tabs.Root className={s.tabs} value={tab} onValueChange={changeTab} orientation="vertical">
            <Tabs.List className={s.index} aria-label="Rubrieken">
              {MENU.map((c) => {
                const n = cart.filter((l) => c.items.some((i) => i.id === l.id)).length;
                return (
                  <Tabs.Trigger key={c.id} value={c.id}>
                    <span>{c.title}</span>
                    {n > 0 && <small>{n} gekozen</small>}
                  </Tabs.Trigger>
                );
              })}
            </Tabs.List>
            <div ref={panelTop}>
              {/* Every category stays in the page, so search engines find all dishes and not only the open tab. */}
              {MENU.map((c) => (
                <Tabs.Content key={c.id} value={c.id} className={s.panel} forceMount hidden={c.id !== tab}>
                  <h2>{c.title}</h2>
                  <p className={s.intro}>{c.intro ?? 'Prijzen zoals in de folder.'}</p>
                  {c.items.map((item) => <MenuRow key={item.id} item={item} />)}
                </Tabs.Content>
              ))}
            </div>
          </Tabs.Root>
          <OrderPanel
            step={step}
            onStep={setStep}
            open={open}
            onOpenChange={setOpen}
            onPlace={async (v) => {
              const order = { ...v, lines };
              const content = JSON.stringify(order);
              if (attempt.current.content !== content) attempt.current = { id: crypto.randomUUID(), content };
              const no = await placeOrder(attempt.current.id, order);
              attempt.current = { id: '', content: '' };
              setPlaced({ ...order, no, status: 'nieuw' });
              clear();
              setStep('cart');
              setOpen(false);
            }}
          />
        </div>
      </div>
      <ConfirmDialog order={placed} onClose={() => setPlaced(null)} />
    </section>
  );
}
