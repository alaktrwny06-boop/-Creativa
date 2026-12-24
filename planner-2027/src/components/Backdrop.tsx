/** Quiet background behind every screen: a soft brand-colour wash, no shapes. */
export function Backdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 print:hidden"
      style={{ background: 'linear-gradient(180deg, #F3EFFF 0%, #F8F7FB 40%, #FBF9F1 100%)' }}
    />
  );
}
