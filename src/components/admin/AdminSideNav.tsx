import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav';
import { CalendarCheck, Inbox, LayoutDashboard, UserRound, UsersRound, Wallet, type LucideIcon } from 'lucide-react';
import type { Route } from '../../hooks/useHashRoute';

/** Admin boʻlimlari va ularning belgilari. */
const NAV: Array<{ route: Route; label: string; icon: LucideIcon }> = [
  { route: 'admin', label: 'Boshqaruv paneli', icon: LayoutDashboard },
  { route: 'admin-guruhlar', label: 'Guruhlar', icon: UsersRound },
  { route: 'admin-oquvchilar', label: 'Oʻquvchilar', icon: UserRound },
  { route: 'admin-davomat', label: 'Davomat', icon: CalendarCheck },
  { route: 'admin-tolovlar', label: 'Toʻlovlar', icon: Wallet },
  { route: 'admin-arizalar', label: 'Arizalar', icon: Inbox },
];

/**
 * Admin yon menyusi (Astryx SideNav).
 * Kompyuterda chap tomonda turadi; telefonda AppShell uni yigʻma menyuga (☰) joylaydi.
 * Alohida faylda: admin paneli kodi (diagrammalar, jadvallar) faqat kerak boʻlganda yuklanadi.
 */
export function AdminSideNav({ route }: { route: Route }) {
  return (
    <SideNav>
      <SideNavSection title="Admin boʻlimlari" isHeaderHidden>
        {NAV.map((n) => (
          <SideNavItem key={n.route} label={n.label} icon={n.icon} href={`#${n.route}`} isSelected={route === n.route} />
        ))}
      </SideNavSection>
    </SideNav>
  );
}
