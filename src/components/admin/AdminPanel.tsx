import type { Route } from '../../hooks/useHashRoute';
import { cn } from '../../utils/format';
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

const NAV: Array<{ route: Route; label: string; icon: string }> = [
  { route: 'admin', label: 'Boshqaruv paneli', icon: 'M3 13h8V3H3zm0 8h8v-6H3zm10 0h8V11h-8zm0-18v6h8V3z' },
  { route: 'admin-guruhlar', label: 'Guruhlar', icon: 'M16 11a4 4 0 1 0-4-4 4 4 0 0 0 4 4m-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3m0 2c-2.7 0-8 1.3-8 4v3h8v-3c0-1.2.5-2.3 1.5-3.2A11 11 0 0 0 8 13m8 0c-2.7 0-8 1.3-8 4v3h16v-3c0-2.7-5.3-4-8-4' },
  { route: 'admin-oquvchilar', label: 'Oʻquvchilar', icon: 'M12 12a5 5 0 1 0-5-5 5 5 0 0 0 5 5m0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5' },
  { route: 'admin-davomat', label: 'Davomat', icon: 'M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2m0 16H5V9h14zm-8.5-2.5-3.5-3.5 1.4-1.4 2.1 2.1 4.6-4.6 1.4 1.4z' },
  { route: 'admin-tolovlar', label: 'Toʻlovlar', icon: 'M20 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2m0 14H4v-6h16zm0-10H4V6h16z' },
  { route: 'admin-arizalar', label: 'Arizalar', icon: 'M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2m-2 12H6v-2h12zm0-3H6V9h12zm0-3H6V6h12z' },
];

/**
 * ADMIN PANELI — boshqaruv markazi.
 * Chap tomonda boʻlimlar menyusi (mobilda gorizontal), oʻngda tanlangan boʻlim.
 */
export function AdminPanel({ route, navigate }: Props) {
  return (
    <div className="mx-auto grid max-w-[1400px] lg:grid-cols-[240px_minmax(0,1fr)]">
      <nav
        aria-label="Admin boʻlimlari"
        className="no-scrollbar flex gap-1 overflow-x-auto lg:sticky lg:z-30 border-b border-slate-200 bg-card px-3 py-2 lg:top-[61px] lg:h-[calc(100vh-61px)] lg:flex-col lg:border-r lg:border-b-0 lg:px-4 lg:py-6"
      >
        {NAV.map((n) => (
          <a
            key={n.route}
            href={`#${n.route}`}
            aria-current={route === n.route ? 'page' : undefined}
            className={cn(
              'flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-[15px] font-medium whitespace-nowrap',
              route === n.route ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-ink',
            )}
          >
            <svg viewBox="0 0 24 24" className="hidden size-5 fill-current lg:block" aria-hidden><path d={n.icon} /></svg>
            {n.label}
          </a>
        ))}
      </nav>

      <section className="min-w-0 px-4 py-8 md:px-8">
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
