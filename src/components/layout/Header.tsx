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

const USER_LINKS: Array<{ route: Route; label: string }> = [
  { route: 'kurslar', label: 'Kurslar' },
  { route: 'ariza', label: 'Ariza qoldirish' },
  { route: 'kabinet', label: 'Kabinet' },
];

/** Kunduzgi / tungi rejim tugmasi. */
function ThemeToggle() {
  const { resolved, setMode } = useTheme();
  const dark = resolved === 'dark';
  return (
    <button
      type="button"
      onClick={() => setMode(dark ? 'light' : 'dark')}
      aria-label={dark ? 'Kunduzgi rejimga oʻtish' : 'Tungi rejimga oʻtish'}
      title={dark ? 'Kunduzgi rejim' : 'Tungi rejim'}
      className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100 hover:text-ink"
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

/** Yuqori menyu: logotip, panel almashtirgich (User ⇄ Admin), sahifalar, mavzu va kirish/chiqish. */
export function Header({ route, navigate }: Props) {
  const { session, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const admin = isAdminRoute(route);

  const go = (r: Route) => {
    setOpen(false);
    navigate(r);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-card/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 md:px-6">
        <a href="#kurslar" className="mr-auto" aria-label="Bosh sahifa">
          <Logo />
        </a>

        {/* Foydalanuvchi menyusi (katta ekran) */}
        {!admin && (
          <nav aria-label="Asosiy menyu" className="hidden items-center gap-1 lg:flex">
            {USER_LINKS.map((l) => (
              <a
                key={l.route}
                href={`#${l.route}`}
                aria-current={route === l.route ? 'page' : undefined}
                className={cn(
                  'rounded-lg px-3 py-2 text-[15px] font-medium',
                  route === l.route ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:text-ink',
                )}
              >
                {l.label}
              </a>
            ))}
          </nav>
        )}

        {/* Panel almashtirgich — mobilda alohida qatorda, toʻliq kenglikda */}
        <div role="group" aria-label="Panelni tanlash" className="order-last flex w-full rounded-xl bg-slate-100 p-1 sm:order-none sm:w-auto">
          {[
            { label: 'Foydalanuvchi', r: 'kurslar' as Route, on: !admin },
            { label: 'Admin panel', r: 'admin' as Route, on: admin },
          ].map((t) => (
            <button
              key={t.label}
              type="button"
              aria-pressed={t.on}
              onClick={() => go(t.r)}
              className={cn(
                'min-h-9 flex-1 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition sm:flex-none',
                t.on ? 'bg-card text-ink shadow-sm' : 'text-slate-600 hover:text-ink',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {session ? (
            <>
              <span className="hidden max-w-[180px] truncate text-sm text-slate-600 xl:inline" title={session.user.fullName}>
                {session.user.fullName}
              </span>
              <Button
                variant="secondary"
                size="sm"
                className="min-h-10"
                onClick={() => {
                  logout();
                  go('kurslar');
                }}
              >
                Chiqish
              </Button>
            </>
          ) : (
            <Button size="sm" className="min-h-10" onClick={() => go('kirish')}>Kirish</Button>
          )}
          {!admin && (
            <button
              type="button"
              className="grid size-10 place-items-center rounded-xl ring-1 ring-inset ring-slate-200 hover:bg-slate-100 lg:hidden"
              aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d={open ? 'M6 6l12 12M18 6 6 18' : 'M4 7h16M4 12h16M4 17h16'} />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Mobil menyu */}
      {open && !admin && (
        <nav aria-label="Mobil menyu" className="border-t border-slate-200 px-4 py-2 lg:hidden">
          {USER_LINKS.map((l) => (
            <button
              key={l.route}
              type="button"
              onClick={() => go(l.route)}
              className={cn(
                'block min-h-12 w-full rounded-lg px-3 text-left font-medium hover:bg-slate-50',
                route === l.route && 'text-brand-700',
              )}
            >
              {l.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
