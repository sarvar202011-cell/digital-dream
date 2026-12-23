import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useHashRoute';
import { api, ApiError } from '../../services/api';
import type { Course } from '../../types';
import { errorMessage, money, phoneKey } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { Button, Card, Field, inputCls } from '../ui';

interface Props {
  courses: Course[];
  initialCourseId: string;
  navigate: (r: Route) => void;
}

type FormKey = 'fullName' | 'phone' | 'courseId' | 'comment';
const EMPTY: Record<FormKey, string> = { fullName: '', phone: '', courseId: '', comment: '' };
const ORDER: FormKey[] = ['fullName', 'phone', 'courseId'];
const FIELD_ID: Record<FormKey, string> = { fullName: 'enroll-name', phone: 'enroll-phone', courseId: 'enroll-course', comment: 'enroll-comment' };

/**
 * Kursga yozilish arizasi: ism-familiya, telefon, kurs, izoh.
 * Yuborilgach, xohlasa shu maʼlumotlar bilan kabinet ochiladi (faqat parol soʻraladi).
 */
export function EnrollForm({ courses, initialCourseId, navigate }: Props) {
  const { session, register } = useAuth();
  const student = session?.user.role === 'student' ? session.user : null;
  const [form, setForm] = useState({ ...EMPTY, fullName: student?.fullName ?? '', phone: student?.phone ?? '', courseId: initialCourseId });
  const [errors, setErrors] = useState<Partial<Record<FormKey, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const doneRef = useRef<HTMLHeadingElement>(null);

  // Kabinet ochish (yuborilgandan keyin)
  const [password, setPassword] = useState('');
  const [accountError, setAccountError] = useState<string | null>(null);
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountExists, setAccountExists] = useState(false);

  useEffect(() => {
    if (initialCourseId) setForm((f) => ({ ...f, courseId: initialCourseId }));
  }, [initialCourseId]);

  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  const set = (k: FormKey, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<FormKey, string>> = {};
    if (form.fullName.trim().length < 3) e.fullName = 'Ism va familiyani toʻliq yozing.';
    if (phoneKey(form.phone).length !== 9) e.phone = 'Raqamni +998 90 123 45 67 koʻrinishida yozing.';
    if (!form.courseId) e.courseId = 'Roʻyxatdan kursni tanlang.';
    setErrors(e);
    // Birinchi xatoli maydonga fokus (WCAG 3.3.1)
    const first = ORDER.find((k) => e[k]);
    if (first) document.getElementById(FIELD_ID[first])?.focus();
    return !first;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setServerError(null);
    try {
      await api.applications.create({ ...form, userId: student?.id });
      setDone(true);
    } catch (err) {
      setServerError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const openAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 4) {
      setAccountError('Parol kamida 4 ta belgidan iborat boʻlsin.');
      return;
    }
    setAccountBusy(true);
    setAccountError(null);
    try {
      await register({ fullName: form.fullName, phone: form.phone, password });
      navigate('kabinet');
    } catch (err) {
      setAccountError(errorMessage(err));
      setAccountExists(err instanceof ApiError && err.status === 409);
    } finally {
      setAccountBusy(false);
    }
  };

  const selected = courses.find((c) => c.id === form.courseId);

  /* ---------- Yuborildi ---------- */
  if (done) {
    return (
      <div className="mx-auto max-w-[640px] px-4 py-16 md:py-24">
        <div className="margin-rule pl-6">
          <h1 ref={doneRef} tabIndex={-1} className="font-display text-[36px] leading-tight font-semibold md:text-[44px]">Ariza yuborildi</h1>
          <p className="mt-4 text-lg text-muted">
            {selected?.title} kursi boʻyicha administrator <b className="text-ink num">{form.phone}</b> raqamiga qoʻngʻiroq qiladi.
          </p>
        </div>

        {student ? (
          <div className="mt-10 flex flex-wrap gap-3">
            <Button onClick={() => navigate('kabinet')}>Kabinetga oʻtish</Button>
            <Button variant="secondary" onClick={() => { setDone(false); setForm({ ...EMPTY, fullName: student.fullName, phone: student.phone }); }}>
              Yana bir kursga yozilish
            </Button>
          </div>
        ) : (
          <Card className="mt-10 p-6">
            <h2 className="font-display text-xl font-semibold">Kabinet ochasizmi?</h2>
            <p className="mt-2 text-[15px] text-muted">
              Kabinetda davomat va toʻlov sanalarini koʻrasiz. Ism va telefon allaqachon bor, faqat parol oʻylab toping.
            </p>
            <form onSubmit={openAccount} noValidate className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start">
              <Field label="Parol" hint="Kamida 4 ta belgi" error={accountError} className="flex-1">
                <input id="enroll-password" type="password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </Field>
              <Button type="submit" loading={accountBusy} className="sm:mt-[30px]">Kabinetni ochish</Button>
            </form>
            {accountExists && (
              <p className="mt-3 text-[15px]">
                <a href="#kirish" className="font-semibold text-brand-700 underline underline-offset-4">Kirish sahifasiga oʻtish</a>
              </p>
            )}
          </Card>
        )}
      </div>
    );
  }

  /* ---------- Forma ---------- */
  return (
    <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-12 md:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 lg:py-16">
      <div>
        <h1 className="font-display text-[36px] leading-[1.08] font-semibold tracking-[-0.01em] md:text-[48px]">Kursga yozilish</h1>
        <p className="mt-3 max-w-[36rem] text-lg text-muted">Toʻrtta maydon. Administrator qoʻngʻiroq qilib, guruh va birinchi dars kunini kelishib oladi.</p>

        <form noValidate onSubmit={submit} className="mt-10 max-w-[36rem] space-y-5">
          <Field label="Ism va familiya" error={errors.fullName}>
            <input id={FIELD_ID.fullName} className={inputCls} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} autoComplete="name" />
          </Field>
          <Field label="Telefon raqami" error={errors.phone}>
            <input id={FIELD_ID.phone} type="tel" inputMode="tel" className={inputCls} value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+998 90 123 45 67" autoComplete="tel" />
          </Field>
          <Field label="Kurs" error={errors.courseId}>
            <select id={FIELD_ID.courseId} className={inputCls} value={form.courseId} onChange={(e) => set('courseId', e.target.value)}>
              <option value="">Kursni tanlang</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </Field>
          <Field label="Izoh" hint="Ixtiyoriy. Masalan, qaysi vaqt sizga qulay.">
            <textarea id={FIELD_ID.comment} rows={3} className={`${inputCls} py-2.5`} value={form.comment} onChange={(e) => set('comment', e.target.value)} />
          </Field>
          {serverError && <p role="alert" className="text-sm font-medium text-margin">{serverError}</p>}
          <Button type="submit" variant="highlight" size="lg" loading={busy} className="w-full sm:w-auto">Ariza yuborish</Button>
        </form>
      </div>

      {/* Tanlangan kurs */}
      <aside aria-label="Tanlangan kurs">
        <Card className="lg:sticky lg:top-24">
          {selected ? (
            <>
              <div className="flex items-center gap-3 border-b border-line p-5">
                <span className="grid size-11 shrink-0 place-items-center rounded-[10px] text-white" style={{ background: selected.color }}>
                  <CourseIcon course={selected} className="size-6" />
                </span>
                <p className="font-display text-lg leading-snug font-semibold">{selected.title}</p>
              </div>
              <dl className="space-y-3 p-5 text-[15px]">
                <div className="flex justify-between gap-4"><dt className="text-muted">Ustoz</dt><dd className="text-right font-medium">{selected.teacher}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted">Davomiyligi</dt><dd className="font-medium">{selected.durationMonths} oy</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-muted">Darslar</dt><dd className="text-right font-medium">{selected.scheduleText}</dd></div>
                <div className="flex items-baseline justify-between gap-4 border-t border-line pt-3">
                  <dt className="text-muted">Oyiga</dt>
                  <dd className="font-display text-xl font-semibold num">{money(selected.monthlyPrice)}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="p-5 text-[15px] text-muted">Kursni tanlang, shu yerda uning narxi va jadvali chiqadi.</p>
          )}
        </Card>
      </aside>
    </div>
  );
}
