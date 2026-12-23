import { useEffect, useState } from 'react';
import { longDate, todayDate } from '../../utils/date';
import { cn, toCyrillic } from '../../utils/format';
import { getLang, t } from '@/i18n';

/** Kamida shuncha koʻrinadi (salomni oʻqishga ulgurish uchun). */
const MIN_MS = 1400;
/** Maʼlumot sekin kelsa ham, shundan keyin yopiladi (yuklanish skeleti koʻrinadi). */
const MAX_MS = 5000;
const FADE_MS = 500;

/** "Assalomu alaykum, Asadbek Rakhimov!" / "Добрый день, Асадбек Рахимов!" — profildagi ism bilan. */
function greeting(fullName: string | undefined): string {
  const name = fullName?.trim();
  // Ism hali kiritilmagan boʻlsa (standart "Administrator"), ismsiz salomlashadi
  if (!name || name.toLowerCase() === 'administrator') return t('Assalomu alaykum!');
  return t('Assalomu alaykum, {name}!', { name: getLang() === 'ru' ? toCyrillic(name) : name });
}

/** Admin panel hali yuklanayaptimi: yuklanish skeletlari aria-busy="true" bilan belgilangan. */
const panelBusy = () => !!document.querySelector('#main [aria-busy="true"]');

/**
 * Admin kirganda ekran markazida salom: sekin paydo boʻladi, admin panel
 * (kod va birinchi maʼlumotlar) yuklanguncha turadi, keyin sekin yoʻqoladi.
 * Bosilsa darhol yopiladi.
 */
export function AdminWelcome({ name, onDone }: { name?: string; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let timer = 0;
    const check = () => {
      const elapsed = performance.now() - start;
      if (elapsed >= MAX_MS || (elapsed >= MIN_MS && !panelBusy())) {
        setLeaving(true);
        return;
      }
      timer = window.setTimeout(check, 150);
    };
    timer = window.setTimeout(check, 150);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!leaving) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(onDone, reduce ? 0 : FADE_MS);
    return () => window.clearTimeout(timer);
  }, [leaving, onDone]);

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={() => setLeaving(true)}
      className={cn(
        'fixed inset-0 z-[60] grid place-items-center bg-background px-6 motion-reduce:animate-none',
        // Fon darhol toʻliq: ostidagi panel koʻrinmaydi; sekin faqat salom chiqadi, ketishda esa hammasi
        leaving && 'animate-out fade-out fill-mode-forwards',
      )}
      style={{ animationDuration: `${FADE_MS}ms` }}
    >
      <div
        className="flex flex-col items-center text-center animate-in fade-in zoom-in-95 slide-in-from-bottom-3 fill-mode-both motion-reduce:animate-none"
        style={{ animationDuration: '900ms', animationDelay: '150ms', animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
      >
        <img src="/logo-180.png" alt="" width={64} height={64} className="size-16 rounded-xl" />
        <p className="mt-6 max-w-[22ch] text-3xl font-semibold tracking-tight text-balance sm:max-w-none sm:text-4xl">
          {greeting(name)}
        </p>
        <p className="mt-3 text-muted-foreground">{longDate(todayDate())}</p>
      </div>
    </div>
  );
}
