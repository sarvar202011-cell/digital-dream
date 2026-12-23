import { useEffect, useRef } from 'react';
import { AuthPage } from './components/auth/AuthPage';
import { AdminPanel } from './components/admin/AdminPanel';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { UserPanel } from './components/user/UserPanel';
import { SITE } from './config/site';
import { useAuth } from './context/AuthContext';
import { isAdminRoute, ROUTE_TITLE, useHashRoute } from './hooks/useHashRoute';

/**
 * Ilovaning ildiz komponenti: yuqori menyu + tanlangan panel.
 * Admin sahifalariga faqat "admin" roli bilan kirish mumkin, aks holda login sahifasi chiqadi.
 */
export default function App() {
  const [route, navigate] = useHashRoute();
  const { session } = useAuth();
  const admin = isAdminRoute(route);
  const mainRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  // Sahifa almashganda: yorliq sarlavhasi yangilanadi va fokus asosiy qismga oʻtadi
  // (ekran oʻquvchisi foydalanuvchisi yangi sahifaga oʻtganini biladi).
  useEffect(() => {
    document.title = `${ROUTE_TITLE[route]} — ${SITE.name}`;
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [route]);

  let content;
  if (route === 'kirish') {
    content = <AuthPage navigate={navigate} />;
  } else if (admin) {
    content =
      session?.user.role === 'admin' ? (
        <AdminPanel route={route} navigate={navigate} />
      ) : (
        <AuthPage navigate={navigate} redirectTo={route} forRole="admin" />
      );
  } else {
    content = <UserPanel route={route} navigate={navigate} />;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#asosiy" className="skip-link" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>
        Asosiy qismga oʻtish
      </a>
      <Header route={route} navigate={navigate} />
      <main id="asosiy" ref={mainRef} tabIndex={-1} aria-label={ROUTE_TITLE[route]} className="flex-1">
        {content}
      </main>
      {!admin && <Footer />}
    </div>
  );
}
