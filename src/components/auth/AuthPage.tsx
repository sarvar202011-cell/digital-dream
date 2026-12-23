import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEMO_ACCOUNTS } from '../../data/mockData';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api, USE_MOCK } from '../../services/api';
import type { AuthSession, Role } from '../../types';
import { errorMessage } from '../../utils/format';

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
    notify(`Xush kelibsiz, ${s.user.fullName}`);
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

  const fillDemo = (who: 'admin' | 'student') => {
    setTab('login');
    setError(null);
    setLoginValue(DEMO_ACCOUNTS[who].login);
    setPassword(DEMO_ACCOUNTS[who].password);
  };

  const wrongRole = session && forRole && session.user.role !== forRole;
  const errorBanner = error && (
    <div role="alert">
      <Banner status="error" title={error} />
    </div>
  );

  return (
    <div className="min-h-[calc(100dvh-64px)] border-b border-border bg-body">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 md:px-6 lg:grid-cols-[minmax(0,1fr)_460px] lg:items-start lg:gap-16 lg:py-20">
        <div className="lg:pt-4">
          <Heading level={1} type="display-2">{staff ? 'Xodimlar uchun kirish' : 'Shaxsiy kabinet'}</Heading>
          <Text as="p" type="large" color="secondary" display="block">
            <span className="mt-5 block max-w-[32rem]">
              {staff
                ? 'Guruhlar, davomat va toʻlovlarni boshqarish uchun administrator hisobi bilan kiring.'
                : 'Yozilgan kurslaringiz, davomatingiz va keyingi toʻlov sanasi shu yerda.'}
            </span>
          </Text>

          {USE_MOCK && (
            <div className="mt-10 max-w-md">
              <Card padding={5} variant="muted">
                <Heading level={2}>Sinab koʻrish uchun hisoblar</Heading>
                <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm text-primary">
                  <dt className="text-secondary">Admin</dt>
                  <dd className="tabular-nums">{DEMO_ACCOUNTS.admin.login} / {DEMO_ACCOUNTS.admin.password}</dd>
                  <dt className="text-secondary">Oʻquvchi</dt>
                  <dd className="tabular-nums">{DEMO_ACCOUNTS.student.login} / {DEMO_ACCOUNTS.student.password}</dd>
                </dl>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" label="Admin bilan toʻldirish" onClick={() => fillDemo('admin')} />
                  {!staff && <Button size="sm" label="Oʻquvchi bilan toʻldirish" onClick={() => fillDemo('student')} />}
                </div>
              </Card>
            </div>
          )}
        </div>

        <Card padding={8} elevation="med">
          {wrongRole && (
            <div className="mb-5">
              <Banner status="warning" title="Siz oʻquvchi hisobi bilan kirgansiz. Bu boʻlim faqat administrator uchun." />
            </div>
          )}
          {!staff && (
            <SegmentedControl
              label="Kirish yoki roʻyxatdan oʻtish"
              layout="fill"
              value={tab}
              onChange={(t) => {
                setTab(t as Tab);
                setError(null);
              }}
            >
              <SegmentedControlItem value="login" label="Kirish" />
              <SegmentedControlItem value="register" label="Roʻyxatdan oʻtish" />
            </SegmentedControl>
          )}

          {tab === 'login' || staff ? (
            <form
              noValidate
              className="mt-6 flex flex-col gap-5"
              onSubmit={(e) =>
                submit(
                  e,
                  () => (!loginValue.trim() || !password ? 'Login va parolni kiriting.' : null),
                  () => login({ login: loginValue, password }),
                )
              }
            >
              <TextInput
                label={staff ? 'Login' : 'Telefon raqami yoki email'}
                isRequired
                size="lg"
                value={loginValue}
                onChange={(v) => setLoginValue(v)}
                placeholder={staff ? 'admin' : '+998 90 123 45 67'}
                autoComplete="username"
              />
              <TextInput
                type="password"
                label="Parol"
                isRequired
                size="lg"
                value={password}
                onChange={(v) => setPassword(v)}
                autoComplete="current-password"
              />
              {errorBanner}
              <Button type="submit" label="Kirish" variant="primary" size="lg" isLoading={busy} />
            </form>
          ) : (
            <form
              noValidate
              className="mt-6 flex flex-col gap-5"
              onSubmit={(e) =>
                submit(
                  e,
                  () => {
                    if (reg.fullName.trim().length < 3) return 'Ism va familiyani toʻliq yozing.';
                    if (!reg.phone.trim()) return 'Telefon raqamini kiriting.';
                    if (reg.password.length < 4) return 'Parol kamida 4 ta belgidan iborat boʻlsin.';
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
              <TextInput label="Ism va familiya" isRequired value={reg.fullName} onChange={(v) => setR('fullName', v)} autoComplete="name" />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextInput
                  type="tel"
                  label="Telefon raqami"
                  isRequired
                  value={reg.phone}
                  onChange={(v) => setR('phone', v)}
                  placeholder="+998 90 123 45 67"
                  autoComplete="tel"
                />
                <TextInput type="email" label="Email" isOptional value={reg.email} onChange={(v) => setR('email', v)} autoComplete="email" />
              </div>
              <TextInput
                type="password"
                label="Parol"
                isRequired
                description="Kamida 4 ta belgi"
                value={reg.password}
                onChange={(v) => setR('password', v)}
                autoComplete="new-password"
              />
              <Selector
                label="Kurs"
                isOptional
                description="Tanlasangiz, ariza ham yuboriladi."
                value={reg.courseId}
                onChange={(v) => setR('courseId', v)}
                options={[
                  { value: NO_COURSE, label: 'Hozircha tanlamayman' },
                  ...(courses.data ?? []).map((c) => ({ value: c.id, label: c.title })),
                ]}
              />
              {errorBanner}
              <Button type="submit" label="Roʻyxatdan oʻtish" variant="primary" size="lg" isLoading={busy} />
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
