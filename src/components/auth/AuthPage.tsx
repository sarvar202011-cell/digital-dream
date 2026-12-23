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

/** Kirish va roʻyxatdan oʻtish sahifasi (telefon/email + parol). */
export function AuthPage({ navigate, redirectTo, forRole }: Props) {
  const { session, login, register } = useAuth();
  const notify = useToast();
  const [tab, setTab] = useState<Tab>('login');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const courses = useApi(() => api.courses.list());

  // Kirish formasi
  const [loginValue, setLoginValue] = useState('');
  const [password, setPassword] = useState('');

  // Roʻyxatdan oʻtish formasi
  const [reg, setReg] = useState({ fullName: '', phone: '', email: '', password: '', courseId: '', comment: '' });
  const setR = (k: keyof typeof reg, v: string) => setReg((r) => ({ ...r, [k]: v }));

  const afterAuth = (s: AuthSession) => {
    notify(`Xush kelibsiz, ${s.user.fullName}!`);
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

  const wrongRole = session && forRole && session.user.role !== forRole;

  return (
    <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-10 md:px-6 lg:grid-cols-[1fr_440px] lg:items-start lg:py-16">
      <div className="lg:pt-6">
        <h1 className="font-display text-4xl leading-[1.05] font-bold md:text-5xl">
          {forRole === 'admin' ? 'Admin panelga kirish' : 'Shaxsiy kabinet'}
        </h1>
        <p className="mt-4 max-w-xl text-lg text-slate-600">
          {forRole === 'admin'
            ? 'Guruhlar, davomat va toʻlovlarni boshqarish uchun administrator hisobi bilan kiring.'
            : 'Kabinetda yozilgan kurslaringiz, davomatingiz va keyingi toʻlov sanasini koʻrasiz.'}
        </p>
        {USE_MOCK && (
          <div className="mt-8 max-w-md rounded-2xl bg-brand-50 p-5 text-[15px]">
            <p className="font-semibold text-brand-800">Sinab koʻrish uchun hisoblar</p>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-slate-700">
              <dt className="text-slate-500">Admin</dt>
              <dd><code>{DEMO_ACCOUNTS.admin.login}</code> / <code>{DEMO_ACCOUNTS.admin.password}</code></dd>
              <dt className="text-slate-500">Oʻquvchi</dt>
              <dd><code>{DEMO_ACCOUNTS.student.login}</code> / <code>{DEMO_ACCOUNTS.student.password}</code></dd>
            </dl>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={() => { setTab('login'); setLoginValue(DEMO_ACCOUNTS.admin.login); setPassword(DEMO_ACCOUNTS.admin.password); }}>
                Admin maʼlumotlarini qoʻyish
              </Button>
              {forRole !== 'admin' && (
                <Button size="sm" variant="secondary" onClick={() => { setTab('login'); setLoginValue(DEMO_ACCOUNTS.student.login); setPassword(DEMO_ACCOUNTS.student.password); }}>
                  Oʻquvchi maʼlumotlarini qoʻyish
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      <Card className="p-6 shadow-sm">
        {wrongRole && (
          <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            Siz oʻquvchi sifatida kirgansiz. Bu boʻlim faqat administrator uchun.
          </p>
        )}
        {forRole !== 'admin' && (
          <Segmented<Tab>
            label="Kirish turi"
            value={tab}
            onChange={(t) => { setTab(t); setError(null); }}
            options={[{ value: 'login', label: 'Kirish' }, { value: 'register', label: 'Roʻyxatdan oʻtish' }]}
          />
        )}

        {tab === 'login' || forRole === 'admin' ? (
          <form className="mt-5 space-y-4" onSubmit={(e) => submit(e, () => login({ login: loginValue, password }))}>
            <Field label="Telefon raqami yoki email" hint={forRole === 'admin' ? 'Admin uchun: admin' : undefined}>
              <input id="login-user" className={inputCls} value={loginValue} onChange={(e) => setLoginValue(e.target.value)} placeholder="+998 90 123 45 67" autoComplete="username" required />
            </Field>
            <Field label="Parol">
              <input id="login-pass" type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
            </Field>
            {error && <p className="text-sm text-red-700">{error}</p>}
            <Button type="submit" className="w-full" loading={busy}>Kirish</Button>
          </form>
        ) : (
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) =>
              submit(e, () =>
                register({
                  fullName: reg.fullName, phone: reg.phone, email: reg.email || undefined, password: reg.password,
                  courseId: reg.courseId || undefined, comment: reg.comment || undefined,
                }),
              )
            }
          >
            <Field label="Ism-familiya">
              <input id="reg-name" className={inputCls} value={reg.fullName} onChange={(e) => setR('fullName', e.target.value)} autoComplete="name" required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Telefon raqami">
                <input id="reg-phone" type="tel" className={inputCls} value={reg.phone} onChange={(e) => setR('phone', e.target.value)} placeholder="+998 90 123 45 67" autoComplete="tel" required />
              </Field>
              <Field label="Email (ixtiyoriy)">
                <input id="reg-email" type="email" className={inputCls} value={reg.email} onChange={(e) => setR('email', e.target.value)} autoComplete="email" />
              </Field>
            </div>
            <Field label="Parol" hint="Kamida 4 ta belgi">
              <input id="reg-pass" type="password" className={inputCls} value={reg.password} onChange={(e) => setR('password', e.target.value)} autoComplete="new-password" minLength={4} required />
            </Field>
            <Field label="Qaysi kursga yozilmoqchisiz?">
              <select id="reg-course" className={inputCls} value={reg.courseId} onChange={(e) => setR('courseId', e.target.value)}>
                <option value="">Hozircha tanlamayman</option>
                {courses.data?.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
              </select>
            </Field>
            {reg.courseId && (
              <Field label="Izoh (ixtiyoriy)">
                <textarea id="reg-comment" rows={2} className={`${inputCls} py-2`} value={reg.comment} onChange={(e) => setR('comment', e.target.value)} placeholder="Masalan: kechki guruh qulay" />
              </Field>
            )}
            {error && <p className="text-sm text-red-700">{error}</p>}
            <Button type="submit" className="w-full" loading={busy}>Roʻyxatdan oʻtish</Button>
          </form>
        )}
      </Card>
    </div>
  );
}
