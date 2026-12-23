import { CircleCheck } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useHashRoute';
import { api } from '../../services/api';
import type { Course } from '../../types';
import { errorMessage, phoneKey } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { fieldAria, FormError, FormField, PriceTag, SimpleSelect, TeacherContact } from '../common';
import { t, tn } from '@/i18n';

interface Props {
  courses: Course[];
  initialCourseId: string;
  navigate: (r: Route) => void;
}

type FormKey = 'fullName' | 'phone' | 'email' | 'courseId' | 'comment';
const EMPTY: Record<FormKey, string> = { fullName: '', phone: '', email: '', courseId: '', comment: '' };
const ORDER: FormKey[] = ['fullName', 'phone', 'email', 'courseId'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Maydon oʻramidagi birinchi boshqariladigan elementga fokus beradi. */
const focusField = (root: HTMLElement | null, key: string) =>
  root?.querySelector<HTMLElement>(`[data-field="${key}"] :is(input, textarea, button)`)?.focus();

/**
 * Kursga yozilish arizasi: ism-familiya, telefon, email (ixtiyoriy), kurs, izoh.
 * Kabinetni oʻquvchi oʻzi ochmaydi: administrator arizani qabul qilgach, login va parol beradi.
 */
export function EnrollForm({ courses, initialCourseId, navigate }: Props) {
  const { session } = useAuth();
  const student = session?.user.role === 'student' ? session.user : null;
  const [form, setForm] = useState({
    ...EMPTY, fullName: student?.fullName ?? '', phone: student?.phone ?? '', email: student?.email ?? '', courseId: initialCourseId,
  });
  const [errors, setErrors] = useState<Partial<Record<FormKey, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [focusKey, setFocusKey] = useState<{ key: FormKey } | null>(null);

  useEffect(() => {
    if (initialCourseId) setForm((f) => ({ ...f, courseId: initialCourseId }));
  }, [initialCourseId]);

  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  // Birinchi xatoli maydonga fokus (WCAG 3.3.1) — xatolar chizilgandan keyin
  useEffect(() => {
    if (focusKey) focusField(formRef.current, focusKey.key);
  }, [focusKey]);

  const set = (k: FormKey, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<FormKey, string>> = {};
    if (form.fullName.trim().length < 3) e.fullName = t('Ism va familiyani toʻliq yozing.');
    if (phoneKey(form.phone).length !== 9) e.phone = t('Raqamni +998 90 123 45 67 koʻrinishida yozing.');
    if (form.email.trim() && !EMAIL_RE.test(form.email.trim())) e.email = t('Emailni ism@gmail.com koʻrinishida yozing yoki boʻsh qoldiring.');
    if (!form.courseId) e.courseId = t('Roʻyxatdan kursni tanlang.');
    setErrors(e);
    const first = ORDER.find((k) => e[k]);
    if (first) setFocusKey({ key: first });
    return !first;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setServerError(null);
    try {
      await api.applications.create({ ...form, email: form.email.trim() || undefined, userId: student?.id });
      setDone(true);
    } catch (error) {
      setServerError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const selected = courses.find((c) => c.id === form.courseId);

  /* ---------- Yuborildi ---------- */
  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 md:py-24">
        <div ref={doneRef} tabIndex={-1} className="outline-none">
          <span className="grid size-12 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CircleCheck aria-hidden className="size-6" />
          </span>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight">{t('Ariza yuborildi')}</h1>
          <p className="mt-3 text-lg text-muted-foreground">
            {tn('{course} kursi boʻyicha administrator {phone} raqamiga qoʻngʻiroq qiladi.', {
              course: selected?.title,
              phone: <b className="font-medium text-foreground tabular-nums">{form.phone}</b>,
            })}
          </p>
        </div>

        {!student && (
          <p className="mt-6 max-w-prose text-muted-foreground">
            {t('Arizangiz qabul qilingach, administrator sizga shaxsiy kabinet ochadi va kirish uchun login va parol beradi.')}
          </p>
        )}
        {student && (
          <div className="mt-10 flex flex-wrap gap-3">
            <Button onClick={() => navigate('kabinet')}>{t('Kabinetga oʻtish')}</Button>
            <Button
              variant="outline"
              onClick={() => {
                setDone(false);
                setForm({ ...EMPTY, fullName: student.fullName, phone: student.phone, email: form.email });
              }}
            >
              {t('Yana bir kursga yozilish')}
            </Button>
          </div>
        )}
      </div>
    );
  }

  /* ---------- Forma ---------- */
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 lg:py-16">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t('Kursga yozilish')}</h1>
        <p className="mt-3 max-w-[36rem] text-lg text-muted-foreground">
          {t('Administrator qoʻngʻiroq qilib, guruh va birinchi dars kunini kelishib oladi.')}
        </p>

        <form ref={formRef} noValidate onSubmit={submit} className="mt-10 flex max-w-[36rem] flex-col gap-5">
          <div data-field="fullName">
            <FormField id="enroll-name" label={t('Ism va familiya')} required error={errors.fullName}>
              <Input
                className="h-10"
                autoComplete="name"
                required
                value={form.fullName}
                onChange={(e) => set('fullName', e.target.value)}
                {...fieldAria('enroll-name', errors.fullName)}
              />
            </FormField>
          </div>
          <div data-field="phone">
            <FormField id="enroll-phone" label={t('Telefon raqami')} required error={errors.phone}>
              <Input
                className="h-10"
                type="tel"
                autoComplete="tel"
                required
                placeholder="+998 90 123 45 67"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                {...fieldAria('enroll-phone', errors.phone)}
              />
            </FormField>
          </div>
          <div data-field="email">
            <FormField
              id="enroll-email"
              label={t('Email')}
              optional
              error={errors.email}
              description={t('Ariza qabul qilinganda va toʻlov muddati oʻtganda shu manzilga xat keladi.')}
            >
              <Input
                className="h-10"
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="ism@gmail.com"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                {...fieldAria('enroll-email', errors.email, true)}
              />
            </FormField>
          </div>
          <div data-field="courseId">
            <FormField id="enroll-course" label={t('Kurs')} required error={errors.courseId}>
              <SimpleSelect
                id="enroll-course"
                className="h-10!"
                placeholder={t('Kursni tanlang')}
                value={form.courseId}
                onChange={(v) => set('courseId', v)}
                invalid={!!errors.courseId}
                describedBy={errors.courseId ? 'enroll-course-error' : undefined}
                options={courses.map((c) => ({ value: c.id, label: c.title }))}
              />
            </FormField>
          </div>
          <div data-field="comment">
            <FormField id="enroll-comment" label={t('Izoh')} optional description={t('Masalan, qaysi vaqt sizga qulay.')}>
              <Textarea rows={3} value={form.comment} onChange={(e) => set('comment', e.target.value)} {...fieldAria('enroll-comment', null, true)} />
            </FormField>
          </div>
          {serverError && <FormError title={t('Ariza yuborilmadi')} description={serverError} />}
          <div>
            <Button type="submit" size="lg" className="px-5" disabled={busy}>
              {busy && <Spinner aria-hidden />}
              {t('Ariza yuborish')}
            </Button>
          </div>
        </form>
      </div>

      {/* Tanlangan kurs */}
      <aside aria-label={t('Tanlangan kurs')} className="lg:sticky lg:top-24 lg:self-start">
        <Card>
          {selected ? (
            <>
              <CardHeader className="border-b">
                <div className="flex items-center gap-3">
                  <CourseIcon course={selected} size="sm" />
                  <CardTitle className="text-base">{selected.title}</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{t('Ustoz')}</dt>
                    <dd className="text-right"><TeacherContact name={selected.teacher} phone={selected.teacherPhone} /></dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{t('Davomiyligi')}</dt>
                    <dd className="font-medium">{selected.durationMonths}{' '}{t('oy')}</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{t('Darslar')}</dt>
                    <dd className="text-right font-medium">{selected.scheduleText}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t pt-3">
                    <dt className="text-muted-foreground">{t('Oyiga')}</dt>
                    <dd className="text-right text-lg"><PriceTag course={selected} className="justify-end" /></dd>
                  </div>
                </dl>
              </CardContent>
            </>
          ) : (
            <CardContent>
              <p className="text-sm text-muted-foreground">{t('Kursni tanlang, shu yerda uning narxi va jadvali chiqadi.')}</p>
            </CardContent>
          )}
        </Card>
      </aside>
    </div>
  );
}
