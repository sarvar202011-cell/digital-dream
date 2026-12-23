import { TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Route } from '../../hooks/useHashRoute';
import type { AuthSession, Role } from '../../types';
import { errorMessage } from '../../utils/format';
import { fieldAria, FormError, FormField } from '../common';
import { AuthIllustration } from './AuthIllustration';
import { t } from '@/i18n';

interface Props {
  navigate: (r: Route) => void;
  /** Kirgandan keyin qaytiladigan sahifa. */
  redirectTo?: Route;
  /** Sahifa faqat shu rol uchun boʻlsa (masalan, admin). */
  forRole?: Role;
}

/**
 * Kirish (telefon yoki email + parol). Saytda roʻyxatdan oʻtish yoʻq: oʻquvchi ariza qoldiradi,
 * administrator arizani qabul qilib, kabinet ochadi va login-parolni beradi.
 */
export function AuthPage({ navigate, redirectTo, forRole }: Props) {
  const { session, login } = useAuth();
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const staff = forRole === 'admin';

  const [loginValue, setLoginValue] = useState('');
  const [password, setPassword] = useState('');

  const afterAuth = (s: AuthSession) => {
    notify(t('Xush kelibsiz, {name}', { name: s.user.fullName }));
    if (redirectTo && (!forRole || s.user.role === forRole)) navigate(redirectTo);
    else navigate(s.user.role === 'admin' ? 'admin' : 'kabinet');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!loginValue.trim() || !password) {
      setError(t('Login va parolni kiriting.'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      afterAuth(await login({ login: loginValue, password }));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const wrongRole = session && forRole && session.user.role !== forRole;

  return (
    <div className="min-h-[calc(100dvh-64px)] border-b bg-muted/30">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:px-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:items-start lg:gap-16 lg:py-20">
        <div className="lg:pt-4">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{staff ? t('Xodimlar uchun kirish') : t('Shaxsiy kabinet')}</h1>
          <p className="mt-4 max-w-[32rem] text-lg text-muted-foreground">
            {staff
              ? t('Guruhlar, davomat va toʻlovlarni boshqarish uchun administrator hisobi bilan kiring.')
              : t('Yozilgan kurslaringiz, davomatingiz va keyingi toʻlov sanasi shu yerda.')}
          </p>
          {/* Telefonda forma yuqorida qolishi uchun rasm faqat keng ekranda */}
          <AuthIllustration staff={staff} className="mt-10 hidden max-w-[30rem] lg:block" />
        </div>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl">{t('Hisobga kirish')}</CardTitle>
            <CardDescription>
              {staff ? t('Administrator login va paroli.') : t('Login — telefon raqamingiz. Parolni administrator beradi.')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            {wrongRole && (
              <Alert>
                <TriangleAlert />
                <AlertTitle>{t('Siz oʻquvchi hisobi bilan kirgansiz. Bu boʻlim faqat administrator uchun.')}</AlertTitle>
              </Alert>
            )}
            <form noValidate className="flex flex-col gap-5" onSubmit={submit}>
              <FormField id="login" label={staff ? t('Login') : t('Telefon raqami yoki email')} required>
                <Input
                  className="h-10"
                  autoComplete="username"
                  required
                  placeholder={staff ? 'admin' : '+998 90 123 45 67'}
                  value={loginValue}
                  onChange={(e) => setLoginValue(e.target.value)}
                  {...fieldAria('login')}
                />
              </FormField>
              <FormField id="password" label={t('Parol')} required>
                <Input
                  className="h-10"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  {...fieldAria('password')}
                />
              </FormField>
              {error && <FormError title={error} />}
              <Button type="submit" size="lg" className="w-full" disabled={busy}>
                {busy && <Spinner aria-hidden />}
                {t('Kirish')}
              </Button>
            </form>
            {!staff && (
              <p className="border-t pt-5 text-sm text-muted-foreground">
                {t('Kabinetingiz hali yoʻqmi? Kursga ariza qoldiring — administrator arizani qabul qilgach, kabinet ochib, login va parol beradi.')}{' '}
                <a href="#ariza" className="font-medium text-foreground underline underline-offset-4">{t('Ariza qoldirish')}</a>
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
