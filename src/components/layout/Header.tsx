import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { isAdminRoute, type Route } from '../../hooks/useHashRoute';
import { cn } from '../../utils/format';
import { Logo } from '../Logo';
import { Button } from '../ui';

interface Props {
  route: Route;
  navigate: (r: Route) => void;
}

/** Bosh sahifadagi boʻlimlar (sahifa ichida aylantiriladi). */
const SECTIONS: Array<{ id: string; label: string }> = [
  { id: 'katalog', label: 'Kurslar' },
  { id: 'jadval', label: 'Dars jadvali' },
  { id: 'ustozlar', label: 'Ustozlar' },
];

function ThemeToggle() {
  const { resolved, setMode } = useTheme();
  const dark = resolved === 'dark';
  return (
    <button
      type="button"
      onClick={() => setMode(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Kunduzgi rejimga oʻtish' : 'Tungi rejimga oʻtish'}
      title={dark ? 'Kunduzgi rejim' : 'Tungi rejim'}
      className="grid size-11 shrink-0 place-items-center rounded-[10px] text-muted hover:bg-paper hover:text-ink"
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  );
}

/**
 * Yuqori menyu.
 * • Tashrif buyuruvchi: boʻlimlar, "Kursga yozilish", kirish.
 * • Oʻquvchi: + "Kabinet".
 * • Administrator: "Sayt / Admin panel" almashtirgichi (boshqalarga koʻrinmaydi).
 */
export function Header({ route, navigate }: Props) {
  const { session, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const admin = isAdminRoute(route);
  const isAdmin = session?.user.role === 'admin';
  const isStudent = session?.user.role === 'student';

  const go = (r: Route) => {
    setOpen(false);
    navigate(r);
  };

  const goSection = (id: string) => {
    setOpen(false);
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (route !== 'kurslar') {
      navigate('kurslar');
      window.setTimeout(scroll, 80);
    } else scroll();
  };

  const linkCls = 'rounded-[10px] px-3 py-2.5 text-[15px] font-medium text-muted hover:bg-paper hover:text-ink';

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1240px] items-center gap-2 px-4 py-2.5 md:px-6">
        <a href="#kurslar" className="mr-auto rounded-[10px]" aria-label="Digital Dream — bosh sahifa">
          <Logo />
        </a>

        {/* Administrator uchun: sayt ⇄ admin panel */}
        {isAdmin && (
          <nav aria-label="Panelni tanlash" className="hidden rounded-[12px] border border-line bg-paper p-1 sm:flex">
            {[
              { label: 'Sayt', r: 'kurslar' as Route, on: !admin },
              { label: 'Admin panel', r: 'admin' as Route, on: admin },
            ].map((t) => (
              <a
                key={t.label}
                href={`#${t.r}`}
                aria-current={t.on ? 'page' : undefined}
                className={cn(
                  'grid min-h-9 place-items-center rounded-[9px] px-3 text-sm font-semibold',
                  t.on ? 'bg-card text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08)] ring-1 ring-line' : 'text-muted hover:text-ink',
                )}
              >
                {t.label}
              </a>
            ))}
          </nav>
        )}

        {/* Sayt menyusi (katta ekran) */}
        {!admin && (
          <nav aria-label="Asosiy menyu" className="hidden items-center lg:flex">
            {SECTIONS.map((s) => (
              <button key={s.id} type="button" className={linkCls} onClick={() => goSection(s.id)}>
                {s.label}
              </button>
            ))}
            {isStudent && (
              <a href="#kabinet" aria-current={route === 'kabinet' ? 'page' : undefined} className={cn(linkCls, route === 'kabinet' && 'text-brand-700')}>
                Kabinet
              </a>
            )}
          </nav>
        )}

        <div className="flex items-center gap-1.5">
          {/* Telefonda bu tugma mobil menyuda turadi (Button ichidagi inline-flex sababli `hidden` oʻrab beriladi) */}
          {!admin && (
            <span className="ml-1 hidden sm:block">
              <Button variant="highlight" size="sm" className="min-h-11" onClick={() => go('ariza')}>
                Kursga yozilish
              </Button>
            </span>
          )}
          <ThemeToggle />
          {session ? (
            <Button
              variant="secondary"
              size="sm"
              className="min-h-11"
              onClick={() => {
                logout();
                go('kurslar');
              }}
            >
              Chiqish
            </Button>
          ) : (
            <Button variant="secondary" size="sm" className="min-h-11" onClick={() => go('kirish')}>
              Kirish
            </Button>
          )}
          {!admin && (
            <button
              type="button"
              className="grid size-11 place-items-center rounded-[10px] text-ink hover:bg-paper lg:hidden"
              aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
              aria-expanded={open}
              aria-controls="mobil-menyu"
              onClick={() => setOpen((o) => !o)}
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
                <path d={open ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Mobil menyu */}
      {open && !admin && (
        <nav id="mobil-menyu" aria-label="Mobil menyu" className="border-t border-line bg-page px-4 pt-2 pb-4 lg:hidden">
          {SECTIONS.map((s) => (
            <button key={s.id} type="button" onClick={() => goSection(s.id)} className="block min-h-12 w-full rounded-[10px] px-3 text-left font-medium hover:bg-paper">
              {s.label}
            </button>
          ))}
          {isStudent && (
            <button type="button" onClick={() => go('kabinet')} className="block min-h-12 w-full rounded-[10px] px-3 text-left font-medium hover:bg-paper">
              Kabinet
            </button>
          )}
          {isAdmin && (
            <button type="button" onClick={() => go('admin')} className="block min-h-12 w-full rounded-[10px] px-3 text-left font-medium hover:bg-paper">
              Admin panel
            </button>
          )}
          <Button variant="highlight" className="mt-2 w-full" onClick={() => go('ariza')}>Kursga yozilish</Button>
        </nav>
      )}

      {/* Admin sahifalarida mobil uchun: saytga qaytish */}
      {admin && isAdmin && (
        <div className="border-t border-line px-4 py-2 sm:hidden">
          <a href="#kurslar" className="text-sm font-medium text-brand-700">Saytga qaytish</a>
        </div>
      )}
    </header>
  );
}
