import { SITE } from '../config/site';

/**
 * Logotip: siyoh rangidagi bitiruv qalpoqchasi + markaz nomi.
 * Oʻz logotipingiz boʻlsa, <svg> oʻrniga <img src="/logo.svg" alt="" /> qoʻying (faylni public/ papkaga).
 */
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid size-10 shrink-0 place-items-center rounded-[10px] bg-brand-600 text-white">
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M2 9.5 12 5l10 4.5-10 4.5z" />
          <path d="M6 11.3v4.2c0 1.4 2.7 2.8 6 2.8s6-1.4 6-2.8v-4.2" />
          <path d="M22 9.5v5" />
        </svg>
      </span>
      <span className="leading-tight whitespace-nowrap">
        <b className={`block font-display text-[17px] font-semibold tracking-[-0.01em] ${light ? 'text-white' : 'text-ink'}`}>{SITE.name}</b>
        <span className={`text-[13px] ${light ? 'text-[#a4abc4]' : 'text-muted'}`}>{SITE.tagline}</span>
      </span>
    </span>
  );
}
