import type { SupabaseClient } from '@supabase/supabase-js';
import type { Account } from '../../store/accounts';
import f from '../order/Checkout.module.css';
import { Avatar } from './Avatar';
import { useAction } from './Modal';
import s from './Admin.module.css';

const SIZE = 176;

/** Cuts the middle square out of a photo and makes it small enough to keep with the profile. */
async function toThumbnail(file: File): Promise<string> {
  const image = await createImageBitmap(file).catch(() => { throw new Error('Deze foto kan niet geopend worden. Kies een jpg of png.'); });
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export function PhotoField({ db, account, onSaved }: { db: SupabaseClient; account: Account; onSaved: () => void }) {
  const { busy, error, run } = useAction();
  const save = async (photo: string) => {
    const { data, error: failed } = await db.from('staff').update({ photo }).eq('user_id', account.id).select('user_id');
    if (failed || !data.length) throw new Error('De foto is niet bewaard. Probeer het opnieuw.');
    onSaved();
  };
  return (
    <div>
      <div className={s.photo}>
        <Avatar large name={account.name || account.email} photo={account.photo} />
        <label className={s.pick}>
          {account.photo ? 'Andere foto kiezen' : 'Foto kiezen'}
          <input
            type="file" accept="image/*" className="vh" disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void run(async () => save(await toThumbnail(file)));
            }}
          />
        </label>
        {account.photo && <button type="button" className={s.linkBtn} disabled={busy} onClick={() => void run(() => save(''))}>Foto verwijderen</button>}
      </div>
      <p className={f.err} aria-live="polite">{error}</p>
    </div>
  );
}
