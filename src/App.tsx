import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AdminSidebar } from './components/admin/AdminSidebar';
import { AdminWelcome } from './components/admin/AdminWelcome';
import { AuthPage } from './components/auth/AuthPage';

import { Footer } from './components/layout/Footer';
import { SiteHeader } from './components/layout/Header';
import { LanguageSwitch } from './components/layout/LanguageSwitch';
import { ThemeToggle } from './components/layout/ThemeToggle';
import { UserPanel } from './components/user/UserPanel';
import { SITE } from './config/site';
import { useAuth } from './context/AuthContext';
import { isAdminRoute, ROUTE_TITLE, useHashRoute } from './hooks/useHashRoute';
import { AdminPanelSkeleton } from './components/skeletons';
import { t } from '@/i18n';

/** Admin paneli (diagrammalar, jadvallar, sana maydonlari) alohida faylga ajratiladi va faqat adminga yuklanadi. */
const AdminPanel = lazy(() => import('./components/admin/AdminPanel'));

/** Klaviatura foydalanuvchisi uchun menyudan oʻtib ketish havolasi (WCAG 2.4.1). */
const SkipLink = () => (
  <a
    href="#main"
    onClick={(e) => {
      e.preventDefault();
      document.getElementById('main')?.focus();
    }}
    className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
  >
    {t('Asosiy qismga oʻtish')}
  </a>
);

/**
 * Ilovaning ildiz komponenti.
 * • Sayt: yuqori menyu, asosiy qism, pastki qism.
 * • Admin: shadcn Sidebar (yon menyu) + yuqori panel. Admin sahifalariga faqat "admin" roli bilan kiriladi.
 */
export default function App() {
  const [route, navigate] = useHashRoute();
  const { session } = useAuth();
  const admin = isAdminRoute(route);
  const isAdmin = session?.user.role === 'admin';
  const firstRender = useRef(true);
  // Admin kirganda bir marta salom koʻrsatiladi; chiqib qayta kirsa — yana
  const [welcomedId, setWelcomedId] = useState<string | null>(null);
  const userId = session?.user.id ?? null;
  useEffect(() => {
    if (!userId) setWelcomedId(null);
  }, [userId]);
  const finishWelcome = useCallback(() => setWelcomedId(userId), [userId]);

  // Sahifa almashganda: yorliq sarlavhasi yangilanadi va fokus asosiy qismga oʻtadi
  // (ekran oʻquvchisi foydalanuvchisi yangi sahifaga oʻtganini biladi).
  useEffect(() => {
    document.title = `${t(ROUTE_TITLE[route])} — ${SITE.name}`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [route]);

  if (admin && isAdmin) {
    return (
      <SidebarProvider>
        {welcomedId !== userId && <AdminWelcome name={session?.user.fullName} onDone={finishWelcome} />}
        <SkipLink />
        <AdminSidebar route={route} navigate={navigate} />
        <SidebarInset id="main" tabIndex={-1} className="outline-none">
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
            <span className="truncate text-sm font-medium">{t(ROUTE_TITLE[route])}</span>
            <div className="ml-auto flex items-center gap-2">
              <LanguageSwitch />
              <ThemeToggle />
              <Button variant="outline" size="sm" asChild className="max-sm:hidden">
                <a href="#kurslar">{t('Saytga oʻtish')}</a>
              </Button>
            </div>
          </header>
          <div className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
            <Suspense fallback={<AdminPanelSkeleton />}>
              <AdminPanel route={route} navigate={navigate} />
            </Suspense>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  let content;
  if (route === 'kirish') content = <AuthPage navigate={navigate} />;
  else if (admin) content = <AuthPage navigate={navigate} redirectTo={route} forRole="admin" />;
  else content = <UserPanel route={route} navigate={navigate} />;

  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <SiteHeader route={route} navigate={navigate} />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {content}
      </main>
      {!admin && route !== 'kirish' && <Footer />}
    </div>
  );
}
