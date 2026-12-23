import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { isAdminRoute, type Route } from '../../hooks/useHashRoute';
import { cn } from '../../utils/format';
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

/** Yuqori menyu: logotip, panel almashtirgich (User ⇄ Admin), sahifalar va kirish/chiqish. */
export function Header({ route, navigate }: Props) {
  const { session, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const admin = isAdminRoute(route);

  const go = (r: Route) => {
    setOpen(false);
    navigate(r);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center gap-3 px-4 py-3 md:px-6">
        <a href="#kurslar" className="mr-auto flex items-center gap-2.5" aria-label="Bosh sahifa">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-600 font-display text-lg font-bold text-white">DD</span>
          <span className="leading-tight">
            <b className="block text-[15px]">Digital Dream</b>
            <span className="text-[13px] text-slate-500">oʻquv markazi</span>
          </span>
        </a>

        {/* Panel almashtirgich */}
        <div role="group" aria-label="Panelni tanlash" className="order-3 flex w-full rounded-xl bg-slate-100 p-1 sm:order-none sm:w-auto">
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
                'min-h-9 flex-1 rounded-lg px-3 text-sm font-semibold transition sm:flex-none',
                t.on ? 'bg-white text-ink shadow-sm' : 'text-slate-600 hover:text-ink',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Foydalanuvchi menyusi (katta ekran) */}
        {!admin && (
          <nav aria-label="Asosiy menyu" className="hidden items-center gap-1 lg:flex">
            {USER_LINKS.map((l) => (
              <a
                key={l.route}
                href={`#${l.route}`}
                className={cn(
                  'rounded-lg px-3 py-2 text-[15px] font-medium',
                  route === l.route ? 'text-brand-700' : 'text-slate-600 hover:text-ink',
                )}
              >
                {l.label}
              </a>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          {session ? (
            <>
              <span className="hidden text-sm text-slate-600 md:inline">
                {session.user.fullName}
                <span className="ml-1 text-slate-400">({session.user.role === 'admin' ? 'admin' : 'oʻquvchi'})</span>
              </span>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  logout();
                  go('kurslar');
                }}
              >
                Chiqish
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => go('kirish')}>Kirish</Button>
          )}
          {!admin && (
            <button
              type="button"
              className="grid size-10 place-items-center rounded-lg text-xl hover:bg-slate-100 lg:hidden"
              aria-label="Menyuni ochish"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
            >
              ☰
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
              className="block min-h-11 w-full rounded-lg px-3 text-left font-medium hover:bg-slate-50"
            >
              {l.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
