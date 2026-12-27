import * as Dialog from '@radix-ui/react-dialog';
import { useState, type ReactNode } from 'react';
import { Button } from '../../components/Button';
import f from '../order/Checkout.module.css';
import d from '../order/ConfirmDialog.module.css';
import s from './Admin.module.css';

interface Props { trigger: ReactNode; title: string; description?: string; wide?: boolean; children: (close: () => void) => ReactNode }

/** Escape first closes an open list in the form, and only then the dialog. */
const keepWhileChoosing = (e: Event) => {
  if (document.activeElement?.matches('[role=combobox][aria-expanded=true]')) e.preventDefault();
};

/** A dialog with its own open state. The contents start fresh each time it opens. */
export function Modal({ trigger, title, description, wide, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className={d.overlay} />
        {/* A click beside the form must not throw away what was typed. */}
        <Dialog.Content className={`${d.content} ${wide ? s.wide : ''}`} onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={keepWhileChoosing} {...(!description && { 'aria-describedby': undefined })}>
          <Dialog.Title>{title}</Dialog.Title>
          {description && <Dialog.Description className={s.about}>{description}</Dialog.Description>}
          {children(() => setOpen(false))}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Asks for a confirmation before something is removed for good. */
export function Confirm({ trigger, title, description, action, onConfirm }: Omit<Props, 'children' | 'wide'> & { action: string; onConfirm: () => Promise<void> }) {
  const { busy, error, run } = useAction();
  return (
    <Modal trigger={trigger} title={title} description={description}>
      {(close) => (
        <>
          <p className={f.err} aria-live="polite">{error}</p>
          <div className={d.acts}>
            <Button className={s.danger} disabled={busy} onClick={() => void run(async () => { await onConfirm(); close(); })}>{action}</Button>
            <Button variant="line" onClick={close}>Annuleren</Button>
          </div>
        </>
      )}
    </Modal>
  );
}

/** Runs one request at a time and keeps its error message for the form. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await work();
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Dat is niet gelukt. Probeer het opnieuw.');
    }
    setBusy(false);
  };
  return { busy, error, run };
}
