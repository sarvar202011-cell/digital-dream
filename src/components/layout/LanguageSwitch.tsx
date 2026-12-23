import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { t, useLang, type Lang } from '@/i18n';
import { cn } from '@/lib/utils';

/** Til almashtirgich: UZ / RU. */
export function LanguageSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      spacing={0}
      value={lang}
      onValueChange={(v) => v && setLang(v as Lang)}
      aria-label={t('Sayt tili')}
      className={cn('shrink-0', className)}
    >
      <ToggleGroupItem value="uz" lang="uz" aria-label="Oʻzbekcha" className="px-2.5 text-xs font-medium">
        UZ
      </ToggleGroupItem>
      <ToggleGroupItem value="ru" lang="ru" aria-label="Русский" className="px-2.5 text-xs font-medium">
        RU
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
