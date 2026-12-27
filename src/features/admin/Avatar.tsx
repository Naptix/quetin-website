import s from './Avatar.module.css';

/** The round picture of a profile, or its initials while there is none. */
export function Avatar({ name, photo, large }: { name: string; photo?: string; large?: boolean }) {
  const words = name.split(/[\s@.]+/).filter(Boolean);
  const initials = [words[0], words.length > 1 ? words[words.length - 1] : ''].map((w) => w?.charAt(0) ?? '').join('').toUpperCase();
  return (
    <span className={`${s.avatar} ${large ? s.large : ''}`} aria-hidden="true">
      {photo ? <img src={photo} alt="" /> : initials}
    </span>
  );
}
