import { CalendarCheck, Globe, Inbox, LayoutDashboard, LogOut, UserCog, UserRound, UsersRound, Wallet, type LucideIcon } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { SITE } from '../../config/site';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useHashRoute';
import { t } from '@/i18n';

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
 * Admin yon menyusi (shadcn Sidebar).
 * Kompyuterda chapda turadi va belgilargacha yigʻiladi (Ctrl/⌘+B); telefonda chapdan chiqadigan panel.
 */
export function AdminSidebar({ route, navigate }: { route: Route; navigate: (r: Route) => void }) {
  const { setOpenMobile } = useSidebar();
  const { session, logout } = useAuth();
  const close = () => setOpenMobile(false);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip={SITE.name}>
              <a href="#admin" onClick={close}>
                <img src="/logo-96.png" alt="" width={32} height={32} className="size-8 shrink-0 rounded-md" />
                <span className="grid flex-1 text-left leading-tight">
                  <span className="truncate font-semibold">{SITE.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{t('Admin panel')}</span>
                </span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{t('Boshqaruv')}</SidebarGroupLabel>
          <SidebarGroupContent>
            <nav aria-label={t('Admin boʻlimlari')}>
              <SidebarMenu>
                {NAV.map((n) => (
                  <SidebarMenuItem key={n.route}>
                    <SidebarMenuButton asChild isActive={route === n.route} tooltip={t(n.label)}>
                      <a href={`#${n.route}`} aria-current={route === n.route ? 'page' : undefined} onClick={close}>
                        <n.icon />
                        <span>{t(n.label)}</span>
                      </a>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={route === 'admin-profil'} tooltip={t('Profil')}>
              <a href="#admin-profil" aria-current={route === 'admin-profil' ? 'page' : undefined} onClick={close}>
                <UserCog />
                <span>{t('Profil')}</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip={t('Saytga oʻtish')}>
              <a href="#kurslar" onClick={close}>
                <Globe />
                <span>{t('Saytga oʻtish')}</span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={t('Chiqish')}
              onClick={() => {
                close();
                logout();
                navigate('kurslar');
              }}
            >
              <LogOut />
              <span className="truncate">{t('Chiqish')}{session ? ` (${session.user.fullName})` : ''}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
