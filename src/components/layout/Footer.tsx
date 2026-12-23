import { Separator } from '@/components/ui/separator';
import { SITE } from '../../config/site';
import { t } from '@/i18n';

const LINK = 'text-muted-foreground underline-offset-4 hover:text-foreground hover:underline';

/** Sayt pastki qismi: aloqa va sahifalar. */
export function Footer() {
  return (
    <footer className="mt-24 border-t bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 md:grid-cols-[1.6fr_1fr_1fr] md:px-6">
        <div>
          <div className="flex items-center gap-3">
            <img src="/logo-96.png" alt="" width={48} height={48} className="size-12 shrink-0 rounded-lg" />
            <h2 className="text-lg font-semibold">{SITE.name}</h2>
          </div>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">{t(SITE.tagline)}. {t(SITE.description)}</p>
        </div>
        <div>
          <h3 className="text-sm font-medium">{t('Aloqa')}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a className={`${LINK} tabular-nums`} href={`tel:${SITE.phone.replace(/[^\d+]/g, '')}`}>{SITE.phone}</a></li>
            <li className="text-muted-foreground">{t(SITE.address)}</li>
            <li className="text-muted-foreground">{t(SITE.hours)}</li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-medium">{t('Sahifalar')}</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a className={LINK} href="#ariza">{t('Kursga yozilish')}</a></li>
            <li><a className={LINK} href="#kabinet">{t('Shaxsiy kabinet')}</a></li>
            <li><a className={LINK} href="#admin">{t('Xodimlar uchun kirish')}</a></li>
          </ul>
        </div>
      </div>
      <Separator />
      <p className="px-4 py-5 text-center text-xs text-muted-foreground">{t('Saytdagi kurslar, ismlar va raqamlar namuna sifatida berilgan.')}</p>
    </footer>
  );
}
