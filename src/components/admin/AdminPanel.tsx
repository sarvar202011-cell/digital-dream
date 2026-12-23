import type { Route } from '../../hooks/useHashRoute';
import { cn } from '../../utils/format';
import { Icon } from '../ui';
import { ApplicationsTab } from './ApplicationsTab';
import { AttendanceTab } from './AttendanceTab';
import { DashboardTab } from './DashboardTab';
import { GroupsTab } from './GroupsTab';
import { PaymentsTab } from './PaymentsTab';
import { StudentsTab } from './StudentsTab';

interface Props {
  route: Route;
  navigate: (r: Route) => void;
}

/** Boʻlimlar va ularning chiziqli belgilari (sayt bilan bir uslubda). */
const NAV: Array<{ route: Route; label: string; icon: string }> = [
  { route: 'admin', label: 'Boshqaruv paneli', icon: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z' },
  { route: 'admin-guruhlar', label: 'Guruhlar', icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c2.1.7 3.5 2.6 3.5 5.2' },
  { route: 'admin-oquvchilar', label: 'Oʻquvchilar', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5' },
  { route: 'admin-davomat', label: 'Davomat', icon: 'M5 5h14v15H5zM5 9.5h14M9 3v4M15 3v4M9 14.5l2 2 4-4' },
  { route: 'admin-tolovlar', label: 'Toʻlovlar', icon: 'M3.5 6.5h17v11h-17zM3.5 10h17M7 14.5h4' },
  { route: 'admin-arizalar', label: 'Arizalar', icon: 'M5 4h14v12H9l-4 4zM8.5 8.5h7M8.5 12h4.5' },
];

/**
 * ADMIN PANELI — boshqaruv markazi.
 * Kompyuterda chap tomonda menyu; telefonda boʻlimlar 3 ustunli toʻr boʻlib koʻrinadi
 * (yashirin gorizontal aylantirish yoʻq — hamma boʻlim birdan koʻrinadi).
 */
export function AdminPanel({ route, navigate }: Props) {
  return (
    <div className="mx-auto grid max-w-[1440px] lg:grid-cols-[248px_minmax(0,1fr)]">
      <nav
        aria-label="Admin boʻlimlari"
        className="border-b border-line bg-paper px-3 py-3 lg:sticky lg:top-[65px] lg:h-[calc(100vh-65px)] lg:border-r lg:border-b-0 lg:px-4 lg:py-8"
      >
        <ul className="grid grid-cols-3 gap-1 sm:grid-cols-6 lg:grid-cols-1">
          {NAV.map((n) => {
            const on = route === n.route;
            return (
              <li key={n.route}>
                <a
                  href={`#${n.route}`}
                  aria-current={on ? 'page' : undefined}
                  className={cn(
                    'flex min-h-11 flex-col items-center justify-center gap-1 rounded-[10px] px-2 py-2 text-center text-[13px] font-medium',
                    'lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-left lg:text-[15px]',
                    on ? 'bg-card text-brand-700 shadow-[0_1px_2px_rgb(0_0_0/0.06)] ring-1 ring-line' : 'text-muted hover:bg-card hover:text-ink',
                  )}
                >
                  <Icon path={n.icon} className="size-5 shrink-0" />
                  <span className="leading-tight">{n.label}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <section className="min-w-0 px-4 py-8 md:px-10 md:py-10">
        {route === 'admin' && <DashboardTab navigate={navigate} />}
        {route === 'admin-guruhlar' && <GroupsTab />}
        {route === 'admin-oquvchilar' && <StudentsTab />}
        {route === 'admin-davomat' && <AttendanceTab />}
        {route === 'admin-tolovlar' && <PaymentsTab />}
        {route === 'admin-arizalar' && <ApplicationsTab />}
      </section>
    </div>
  );
}
