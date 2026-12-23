import { AuthPage } from './components/auth/AuthPage';
import { AdminPanel } from './components/admin/AdminPanel';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { UserPanel } from './components/user/UserPanel';
import { useAuth } from './context/AuthContext';
import { isAdminRoute, useHashRoute } from './hooks/useHashRoute';

/**
 * Ilovaning ildiz komponenti: yuqori menyu + tanlangan panel.
 * Admin sahifalariga faqat "admin" roli bilan kirish mumkin, aks holda login sahifasi chiqadi.
 */
export default function App() {
  const [route, navigate] = useHashRoute();
  const { session } = useAuth();
  const admin = isAdminRoute(route);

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
      <Header route={route} navigate={navigate} />
      <main className="flex-1">{content}</main>
      {!admin && <Footer />}
    </div>
  );
}
