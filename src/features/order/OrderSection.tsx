import * as Tabs from '@radix-ui/react-tabs';
import { useEffect, useRef, useState } from 'react';
import { MENU } from '../../data/menu';
import { storage } from '../../lib/storage';
import { useCart } from '../../store/cart';
import type { Order } from '../../store/orders';
import { ConfirmDialog } from './ConfirmDialog';
import { MenuRow } from './MenuRow';
import { OrderPanel } from './OrderPanel';
import s from './Menu.module.css';

type Place = (o: Omit<Order, 'no' | 'status'>) => string;

export function OrderSection({ placeOrder }: { placeOrder: Place }) {
  const { cart, lines, clear } = useCart();
  const [tab, setTab] = useState(() => storage.get('quetin.tab.v4', 'kalkoen'));
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [open, setOpen] = useState(false);
  const [placed, setPlaced] = useState<Order | null>(null);
  const panelTop = useRef<HTMLDivElement>(null);

  useEffect(() => storage.set('quetin.tab.v4', tab), [tab]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
  }, [open]);

  const changeTab = (next: string) => {
    setTab(next);
    const top = panelTop.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) panelTop.current?.scrollIntoView({ block: 'start' });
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
                const n = c.items.filter((i) => cart[i.id]).length;
                return (
                  <Tabs.Trigger key={c.id} value={c.id}>
                    <span>{c.title}</span>
                    {n > 0 && <small>{n} gekozen</small>}
                  </Tabs.Trigger>
                );
              })}
            </Tabs.List>
            <div ref={panelTop}>
              {MENU.map((c) => (
                <Tabs.Content key={c.id} value={c.id} className={s.panel}>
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
            onPlace={(v) => {
              const order = { ...v, lines };
              const no = placeOrder(order);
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
