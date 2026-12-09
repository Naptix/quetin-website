import clsx from 'clsx';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import s from './Button.module.css';

type Variant = 'solid' | 'line' | 'light';
interface Common { variant?: Variant; wide?: boolean }

const cls = ({ variant = 'solid', wide }: Common, extra?: string) => clsx(s.btn, variant === 'line' && s.line, variant === 'light' && s.light, wide && s.wide, extra);

export function Button({ variant, wide, className, type = 'button', ...rest }: Common & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={cls({ variant, wide }, className)} {...rest} />;
}

export function ButtonLink({ variant, wide, className, ...rest }: Common & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={cls({ variant, wide }, className)} {...rest} />;
}
