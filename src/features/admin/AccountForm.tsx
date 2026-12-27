import { useId, type ReactNode } from 'react';
import { Button } from '../../components/Button';
import { ROLES, type Account, type AccountForm as Values, type Role } from '../../store/accounts';
import f from '../order/Checkout.module.css';
import d from '../order/ConfirmDialog.module.css';
import { useAction } from './Modal';

interface Props {
  account?: Account;
  /** Your own profile: the role is fixed, and a new address or password asks for the current password. */
  own?: boolean;
  onSave: (values: Values) => Promise<void>;
  children?: ReactNode;
}

export function AccountForm({ account, own, onSave, children }: Props) {
  const id = useId();
  const { busy, error, run } = useAction();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const text = (name: string) => String(data.get(name) ?? '');
        void run(async () => {
          await onSave({ name: text('name'), email: text('email'), role: (text('role') || account?.role) as Role, password: text('password'), current_password: text('current') });
          form.querySelectorAll<HTMLInputElement>('[name="password"], [name="current"]').forEach((field) => { field.value = ''; });
        });
      }}
    >
      <label className={f.label} htmlFor={`${id}-name`}>Naam</label>
      <input className={f.field} id={`${id}-name`} name="name" maxLength={80} autoComplete="off" defaultValue={account?.name} required />
      <label className={f.label} htmlFor={`${id}-email`}>E-mailadres, om aan te melden</label>
      <input className={f.field} id={`${id}-email`} name="email" type="email" autoComplete={own ? 'username' : 'off'} defaultValue={account?.email} required />
      {!own && (
        <>
          <label className={f.label} htmlFor={`${id}-role`}>Rol</label>
          <select className={f.field} id={`${id}-role`} name="role" defaultValue={account?.role ?? 'medewerker'} aria-describedby={`${id}-roles`}>
            {ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
          </select>
          <p className="small" id={`${id}-roles`}>Een medewerker kan bestellingen bekijken en aanpassen. Enkel een baas kan bestellingen verwijderen en profielen beheren.</p>
        </>
      )}
      <label className={f.label} htmlFor={`${id}-password`}>{account ? 'Nieuw wachtwoord' : 'Tijdelijk wachtwoord'}</label>
      <input className={f.field} id={`${id}-password`} name="password" type={own ? 'password' : 'text'} autoComplete="new-password" minLength={10} required={!account} aria-describedby={`${id}-hint`} />
      <p className="small" id={`${id}-hint`}>Minstens 10 tekens.{account ? ' Laat leeg om het wachtwoord te behouden.' : ' Geef dit door. De ander kan het daarna zelf wijzigen.'}</p>
      {own && (
        <>
          <label className={f.label} htmlFor={`${id}-current`}>Huidig wachtwoord</label>
          <input className={f.field} id={`${id}-current`} name="current" type="password" autoComplete="current-password" aria-describedby={`${id}-why`} />
          <p className="small" id={`${id}-why`}>Enkel nodig als u uw e-mailadres of wachtwoord wijzigt.</p>
        </>
      )}
      <p className={f.err} aria-live="polite">{error}</p>
      <div className={d.acts}>
        <Button type="submit" disabled={busy}>{busy ? 'Even geduld' : 'Bewaren'}</Button>
        {children}
      </div>
    </form>
  );
}
