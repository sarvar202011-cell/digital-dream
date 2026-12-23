import { useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { DEMO_ACCOUNTS } from '../../data/mockData';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api, USE_MOCK } from '../../services/api';
import type { AuthSession, Role } from '../../types';
import { errorMessage } from '../../utils/format';
import { Button, Card, Field, inputCls, Segmented } from '../ui';

interface Props {
  navigate: (r: Route) => void;
  /** Kirgandan keyin qaytiladigan sahifa. */
  redirectTo?: Route;
  /** Sahifa faqat shu rol uchun boʻlsa (masalan, admin). */
  forRole?: Role;
}

type Tab = 'login' | 'register';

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
  const [reg, setReg] = useState({ fullName: '', phone: '', email: '', password: '', courseId: '', comment: '' });
  const setR = (k: keyof typeof reg, v: string) => setReg((r) => ({ ...r, [k]: v }));

  const afterAuth = (s: AuthSession) => {
    notify(`Xush kelibsiz, ${s.user.fullName}`);
    if (redirectTo && (!forRole || s.user.role === forRole)) navigate(redirectTo);
    else navigate(s.user.role === 'admin' ? 'admin' : 'kabinet');
  };

  const submit = async (e: FormEvent, action: () => Promise<AuthSession>) => {
    e.preventDefault();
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

  return (
    <div className="paper-grid min-h-[calc(100vh-65px)] border-b border-line">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-12 md:px-6 lg:grid-cols-[minmax(0,1fr)_460px] lg:items-start lg:gap-16 lg:py-20">
        <div className="margin-rule pl-6 lg:pt-4">
          <h1 className="font-display text-[36px] leading-[1.06] font-semibold tracking-[-0.01em] md:text-[52px]">
            {staff ? 'Xodimlar uchun kirish' : 'Shaxsiy kabinet'}
          </h1>
          <p className="mt-5 max-w-[32rem] text-lg text-muted">
            {staff
              ? 'Guruhlar, davomat va toʻlovlarni boshqarish uchun administrator hisobi bilan kiring.'
              : 'Yozilgan kurslaringiz, davomatingiz va keyingi toʻlov sanasi shu yerda.'}
          </p>

          {USE_MOCK && (
            <div className="mt-10 max-w-md rounded-[14px] border border-line bg-card p-5">
              <h2 className="font-semibold">Sinab koʻrish uchun hisoblar</h2>
              <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[15px]">
                <dt className="text-muted">Admin</dt>
                <dd className="num">{DEMO_ACCOUNTS.admin.login} / {DEMO_ACCOUNTS.admin.password}</dd>
                <dt className="text-muted">Oʻquvchi</dt>
                <dd className="num">{DEMO_ACCOUNTS.student.login} / {DEMO_ACCOUNTS.student.password}</dd>
              </dl>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => fillDemo('admin')}>Admin bilan toʻldirish</Button>
                {!staff && <Button size="sm" variant="secondary" onClick={() => fillDemo('student')}>Oʻquvchi bilan toʻldirish</Button>}
              </div>
            </div>
          )}
        </div>

        <Card className="p-6 shadow-[0_18px_48px_-24px_rgb(27_31_43/0.35)] sm:p-8">
          {wrongRole && (
            <p role="alert" className="mb-5 rounded-[10px] bg-amber-50 p-3 text-sm text-amber-900">
              Siz oʻquvchi hisobi bilan kirgansiz. Bu boʻlim faqat administrator uchun.
            </p>
          )}
          {!staff && (
            <Segmented<Tab>
              label="Kirish yoki roʻyxatdan oʻtish"
              value={tab}
              onChange={(t) => { setTab(t); setError(null); }}
              options={[{ value: 'login', label: 'Kirish' }, { value: 'register', label: 'Roʻyxatdan oʻtish' }]}
            />
          )}

          {tab === 'login' || staff ? (
            <form className="mt-6 space-y-5" onSubmit={(e) => submit(e, () => login({ login: loginValue, password }))}>
              <Field label={staff ? 'Login' : 'Telefon raqami yoki email'}>
                <input id="login-user" className={inputCls} value={loginValue} onChange={(e) => setLoginValue(e.target.value)} placeholder={staff ? 'admin' : '+998 90 123 45 67'} autoComplete="username" required />
              </Field>
              <Field label="Parol">
                <input id="login-pass" type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              </Field>
              {error && <p role="alert" className="text-sm font-medium text-margin">{error}</p>}
              <Button type="submit" size="lg" className="w-full" loading={busy}>Kirish</Button>
            </form>
          ) : (
            <form
              className="mt-6 space-y-5"
              onSubmit={(e) =>
                submit(e, () =>
                  register({
                    fullName: reg.fullName, phone: reg.phone, email: reg.email || undefined, password: reg.password,
                    courseId: reg.courseId || undefined, comment: reg.comment || undefined,
                  }),
                )
              }
            >
              <Field label="Ism va familiya">
                <input id="reg-name" className={inputCls} value={reg.fullName} onChange={(e) => setR('fullName', e.target.value)} autoComplete="name" required />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Telefon raqami">
                  <input id="reg-phone" type="tel" inputMode="tel" className={inputCls} value={reg.phone} onChange={(e) => setR('phone', e.target.value)} placeholder="+998 90 123 45 67" autoComplete="tel" required />
                </Field>
                <Field label="Email" hint="Ixtiyoriy">
                  <input id="reg-email" type="email" className={inputCls} value={reg.email} onChange={(e) => setR('email', e.target.value)} autoComplete="email" />
                </Field>
              </div>
              <Field label="Parol" hint="Kamida 4 ta belgi">
                <input id="reg-pass" type="password" className={inputCls} value={reg.password} onChange={(e) => setR('password', e.target.value)} autoComplete="new-password" minLength={4} required />
              </Field>
              <Field label="Kurs" hint="Ixtiyoriy. Tanlasangiz, ariza ham yuboriladi.">
                <select id="reg-course" className={inputCls} value={reg.courseId} onChange={(e) => setR('courseId', e.target.value)}>
                  <option value="">Hozircha tanlamayman</option>
                  {courses.data?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </Field>
              {error && <p role="alert" className="text-sm font-medium text-margin">{error}</p>}
              <Button type="submit" size="lg" className="w-full" loading={busy}>Roʻyxatdan oʻtish</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
