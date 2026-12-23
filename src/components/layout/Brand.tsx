import { SITE } from '../../config/site';
import { cn } from '../../utils/format';
import { t } from '@/i18n';

/** Logotip va markaz nomi. Logotip: public/logo-96.png (matn yonida turgani uchun alt boʻsh). */
export function Brand({ href = '#kurslar', className }: { href?: string; className?: string }) {
  return (
    <a href={href} className={cn('flex min-w-0 items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50', className)}>
      <img src="/logo-96.png" alt="" width={36} height={36} className="size-9 shrink-0 rounded-md" />
      <span className="grid min-w-0 leading-tight">
        <span className="truncate font-semibold">{SITE.name}</span>
        <span className="truncate text-xs text-muted-foreground">{t(SITE.tagline)}</span>
      </span>
    </a>
  );
}
