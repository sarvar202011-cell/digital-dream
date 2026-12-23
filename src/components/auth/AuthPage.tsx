import { TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api } from '../../services/api';
import { MIN_PASSWORD } from '../../services/logic';
import type { AuthSession, Role } from '../../types';
import { errorMessage } from '../../utils/format';
import { fieldAria, FormError, FormField, SimpleSelect } from '../common';
import { AuthIllustration } from './AuthIllustration';
import { t } from '@/i18n';

interface Props {
  navigate: (r: Route) => void;
  /** Kirgandan keyin qaytiladigan sahifa. */
  redirectTo?: Route;
  /** Sahifa faqat shu rol uchun boʻlsa (masalan, admin). */
  forRole?: Role;
}

type Tab = 'login' | 'register';
const NO_COURSE = 'none';

/** Kirish va roʻyxatdan oʻtish (telefon yoki email + parol). */
export function AuthPage({ navigate, redirectTo, forRole }: Props) {
  const { session, login, register } = useAuth();
  const notify = useToast();
  const [tab, setTab] = useState<Tab>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const courses = useApi(() => api.courses.list());
  const staff = forRole === 'admin';

  const [loginValue, setLoginValue] = useState('');
  const [password, setPassword] = useState('');
  const [reg, setReg] = useState({ fullName: '', phone: '', email: '', password: '', courseId: NO_COURSE });
  const setR = (k: keyof typeof reg, v: string) => setReg((r) => ({ ...r, [k]: v }));

  const afterAuth = (s: AuthSession) => {
    notify(t('Xush kelibsiz, {name}', { name: s.user.fullName }));
    if (redirectTo && (!forRole || s.user.role === forRole)) navigate(redirectTo);
    else navigate(s.user.role === 'admin' ? 'admin' : 'kabinet');
  };

  const submit = async (e: FormEvent, check: () => string | null, action: () => Promise<AuthSession>) => {
    e.preventDefault();
    const problem = check();
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      afterAuth(await action());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const wrongRole = session && forRole && session.user.role !== forRole;
  const submitButton = (label: string) => (
    <Button type="submit" size="lg" className="w-full" disabled={busy}>
      {busy && <Spinner aria-hidden />}
      {label}
    </Button>
  );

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
            <CardTitle className="text-xl">{staff || tab === 'login' ? t('Hisobga kirish') : t('Yangi hisob')}</CardTitle>
            <CardDescription>
              {staff ? t('Administrator login va paroli.') : tab === 'login' ? t('Telefon raqami yoki email va parol.') : t('Bir daqiqa: ism, telefon va parol.')}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            {wrongRole && (
              <Alert>
                <TriangleAlert />
                <AlertTitle>{t('Siz oʻquvchi hisobi bilan kirgansiz. Bu boʻlim faqat administrator uchun.')}</AlertTitle>
              </Alert>
            )}
            {!staff && (
              <Tabs
                value={tab}
                onValueChange={(v) => {
                  setTab(v as Tab);
                  setError(null);
                }}
              >
                <TabsList className="w-full" aria-label={t('Kirish yoki roʻyxatdan oʻtish')}>
                  <TabsTrigger value="login">{t('Kirish')}</TabsTrigger>
                  <TabsTrigger value="register">{t('Roʻyxatdan oʻtish')}</TabsTrigger>
                </TabsList>
              </Tabs>
            )}

            {tab === 'login' || staff ? (
              <form
                noValidate
                className="flex flex-col gap-5"
                onSubmit={(e) =>
                  submit(
                    e,
                    () => (!loginValue.trim() || !password ? t('Login va parolni kiriting.') : null),
                    () => login({ login: loginValue, password }),
                  )
                }
              >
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
                {submitButton(t('Kirish'))}
              </form>
            ) : (
              <form
                noValidate
                className="flex flex-col gap-5"
                onSubmit={(e) =>
                  submit(
                    e,
                    () => {
                      if (reg.fullName.trim().length < 3) return t('Ism va familiyani toʻliq yozing.');
                      if (!reg.phone.trim()) return t('Telefon raqamini kiriting.');
                      if (reg.password.length < MIN_PASSWORD) return t('Parol kamida 6 ta belgidan iborat boʻlsin.');
                      return null;
                    },
                    () =>
                      register({
                        fullName: reg.fullName,
                        phone: reg.phone,
                        email: reg.email || undefined,
                        password: reg.password,
                        courseId: reg.courseId === NO_COURSE ? undefined : reg.courseId,
                      }),
                  )
                }
              >
                <FormField id="reg-name" label={t('Ism va familiya')} required>
                  <Input autoComplete="name" required value={reg.fullName} onChange={(e) => setR('fullName', e.target.value)} {...fieldAria('reg-name')} />
                </FormField>
                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField id="reg-phone" label={t('Telefon raqami')} required>
                    <Input
                      type="tel"
                      autoComplete="tel"
                      required
                      placeholder="+998 90 123 45 67"
                      value={reg.phone}
                      onChange={(e) => setR('phone', e.target.value)}
                      {...fieldAria('reg-phone')}
                    />
                  </FormField>
                  <FormField id="reg-email" label={t('Email')} optional>
                    <Input type="email" autoComplete="email" value={reg.email} onChange={(e) => setR('email', e.target.value)} {...fieldAria('reg-email')} />
                  </FormField>
                </div>
                <FormField id="reg-password" label={t('Parol')} required description={t('Kamida 6 ta belgi')}>
                  <Input
                    type="password"
                    autoComplete="new-password"
                    required
                    value={reg.password}
                    onChange={(e) => setR('password', e.target.value)}
                    {...fieldAria('reg-password', null, true)}
                  />
                </FormField>
                <FormField id="reg-course" label={t('Kurs')} optional description={t('Tanlasangiz, ariza ham yuboriladi.')}>
                  <SimpleSelect
                    id="reg-course"
                    describedBy="reg-course-desc"
                    value={reg.courseId}
                    onChange={(v) => setR('courseId', v)}
                    options={[
                      { value: NO_COURSE, label: t('Hozircha tanlamayman') },
                      ...(courses.data ?? []).map((c) => ({ value: c.id, label: c.title })),
                    ]}
                  />
                </FormField>
                {error && <FormError title={error} />}
                {submitButton(t('Roʻyxatdan oʻtish'))}
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
