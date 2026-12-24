/** Quiet decorative layer behind every screen: soft brand-colour fields, a dot grid and a few scattered shapes. */
export function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden">
      <div className="absolute -left-40 -top-48 h-[560px] w-[560px] rounded-full bg-brand-soft/45 blur-3xl" />
      <div className="absolute -right-56 top-[38%] h-[460px] w-[460px] rounded-full bg-sun-soft/55 blur-3xl" />
      <div className="absolute -bottom-56 left-[30%] h-[420px] w-[420px] rounded-full bg-brand-tint blur-3xl" />
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage: 'radial-gradient(#D4CDFF 1.2px, transparent 1.2px)',
          backgroundSize: '26px 26px',
          maskImage: 'radial-gradient(ellipse 70% 60% at 50% 0%, #000 10%, transparent 75%)',
          WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 0%, #000 10%, transparent 75%)',
        }}
      />
      <svg className="absolute left-[4%] top-[24%] h-7 w-7 opacity-60" viewBox="0 0 24 24">
        <path d="M12 3v18M3 12h18" stroke="#A57CFF" strokeWidth="3" strokeLinecap="round" />
      </svg>
      <svg className="absolute right-[5%] top-[52%] h-10 w-10 opacity-50" viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="14" fill="none" stroke="#FED728" strokeWidth="5" />
      </svg>
      <svg className="absolute bottom-[14%] left-[6%] hidden h-8 w-20 opacity-50 md:block" viewBox="0 0 80 30">
        <path d="M4 18C14 4 22 4 30 15S46 26 54 14S70 4 76 12" fill="none" stroke="#D4CDFF" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <svg className="absolute bottom-[22%] right-[7%] hidden h-9 w-9 opacity-60 md:block" viewBox="0 0 36 36">
        <path d="M8 18l7 7l13-14" fill="none" stroke="#A57CFF" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
