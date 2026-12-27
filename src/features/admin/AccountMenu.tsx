import * as Menu from '@radix-ui/react-dropdown-menu';
import type { Account } from '../../store/accounts';
import { Avatar } from './Avatar';
import s from './Shell.module.css';

export function AccountMenu({ account, onSignOut }: { account: Account; onSignOut: () => void }) {
  const name = account.name || account.email;
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger className={s.me}><Avatar name={name} photo={account.photo} /><span className="vh">Menu van {name}</span></Menu.Trigger>
      <Menu.Content className={s.menu} align="end" sideOffset={8}>
        <Menu.Label className={s.who}><strong>{name}</strong><br /><span className="small">{account.role}</span></Menu.Label>
        <Menu.Item asChild><a href="#profiel">Profiel aanpassen</a></Menu.Item>
        {account.role === 'baas' && <Menu.Item asChild><a href="#profielen">Profielen beheren</a></Menu.Item>}
        <Menu.Separator className={s.line} />
        <Menu.Item className={s.out} onSelect={onSignOut}>Afmelden</Menu.Item>
      </Menu.Content>
    </Menu.Root>
  );
}
