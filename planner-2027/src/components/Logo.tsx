import logoUrl from '../assets/logo.png';
import markUrl from '../assets/mark.png';
import { cx } from '../lib/utils';

/** BAD' | بدء wordmark. `invert` renders it white for dark/brand backgrounds. */
export function Logo({ className, invert }: { className?: string; invert?: boolean }) {
  return (
    <img
      src={logoUrl}
      alt="بدء"
      width={1569}
      height={369}
      draggable={false}
      className={cx('h-auto select-none', invert && 'brightness-0 invert', className)}
    />
  );
}

export function LogoMark({ className }: { className?: string }) {
  return <img src={markUrl} alt="" aria-hidden width={256} height={256} draggable={false} className={cx('select-none', className)} />;
}
