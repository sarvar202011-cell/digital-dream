import { AppShell } from '@astryxdesign/core/AppShell';
import { lazy, Suspense, useEffect, useRef } from 'react';
import { AuthPage } from './components/auth/AuthPage';
import { AdminSideNav } from './components/admin/AdminSideNav';
import { SiteTopNav } from './components/layout/Header';
import { Loading } from './components/ui';
import { Footer } from './components/layout/Footer';
import { UserPanel } from './components/user/UserPanel';
import { SITE } from './config/site';
import { useAuth } from './context/AuthContext';
import { isAdminRoute, ROUTE_TITLE, useHashRoute } from './hooks/useHashRoute';

/** Admin paneli (diagrammalar, jadvallar, sana maydonlari) alohida faylga ajratiladi va faqat adminga yuklanadi. */
const AdminPanel = lazy(() => import('./components/admin/AdminPanel'));

/**
 * Ilovaning ildiz komponenti: Astryx AppShell (yuqori menyu, admin uchun yon menyu, asosiy qism).
 * AppShell "Asosiy qismga oʻtish" havolasini va role="main" hududini oʻzi beradi.
 * Admin sahifalariga faqat "admin" roli bilan kirish mumkin, aks holda login sahifasi chiqadi.
 */
export default function App() {
  const [route, navigate] = useHashRoute();
  const { session } = useAuth();
  const admin = isAdminRoute(route);
  const isAdmin = session?.user.role === 'admin';
  const firstRender = useRef(true);

  // Sahifa almashganda: yorliq sarlavhasi yangilanadi va fokus asosiy qismga oʻtadi
  // (ekran oʻquvchisi foydalanuvchisi yangi sahifaga oʻtganini biladi).
  useEffect(() => {
    document.title = `${ROUTE_TITLE[route]} — ${SITE.name}`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const main = document.querySelector<HTMLElement>('[role="main"]');
    if (main) {
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      main.focus({ preventScroll: true });
    }
  }, [route]);

  let content;
  if (route === 'kirish') {
    content = <AuthPage navigate={navigate} />;
  } else if (admin) {
    content = isAdmin ? (
      <Suspense fallback={<Loading text="Admin paneli yuklanmoqda…" />}>
        <AdminPanel route={route} navigate={navigate} />
      </Suspense>
    ) : (
      <AuthPage navigate={navigate} redirectTo={route} forRole="admin" />
    );
  } else {
    content = <UserPanel route={route} navigate={navigate} />;
  }

  return (
    <AppShell
      height="auto"
      variant={admin && isAdmin ? 'wash' : 'surface'}
      contentPadding={0}
      topNav={<SiteTopNav route={route} navigate={navigate} />}
      sideNav={admin && isAdmin ? <AdminSideNav route={route} /> : undefined}
    >
      <div className="flex min-h-[calc(100dvh-64px)] flex-col">
        <div className="flex-1">{content}</div>
        {!admin && <Footer />}
      </div>
    </AppShell>
  );
}
