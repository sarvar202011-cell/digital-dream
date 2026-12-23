import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Link } from '@astryxdesign/core/Link';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useHashRoute';
import { api, ApiError } from '../../services/api';
import type { Course } from '../../types';
import { errorMessage, phoneKey } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { PriceTag, TeacherContact } from '../ui';

interface Props {
  courses: Course[];
  initialCourseId: string;
  navigate: (r: Route) => void;
}

type FormKey = 'fullName' | 'phone' | 'courseId' | 'comment';
const EMPTY: Record<FormKey, string> = { fullName: '', phone: '', courseId: '', comment: '' };
const ORDER: FormKey[] = ['fullName', 'phone', 'courseId'];

const err = (message?: string) => (message ? { type: 'error' as const, message } : undefined);

/** Maydon oʻramidagi birinchi boshqariladigan elementga fokus beradi. */
const focusField = (root: HTMLElement | null, key: string) =>
  root?.querySelector<HTMLElement>(`[data-field="${key}"] :is(input, textarea, button)`)?.focus();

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
  const doneRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [focusKey, setFocusKey] = useState<{ key: FormKey } | null>(null);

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
    if (form.fullName.trim().length < 3) e.fullName = 'Ism va familiyani toʻliq yozing.';
    if (phoneKey(form.phone).length !== 9) e.phone = 'Raqamni +998 90 123 45 67 koʻrinishida yozing.';
    if (!form.courseId) e.courseId = 'Roʻyxatdan kursni tanlang.';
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
      await api.applications.create({ ...form, userId: student?.id });
      setDone(true);
    } catch (error) {
      setServerError(errorMessage(error));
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
    } catch (error) {
      setAccountError(errorMessage(error));
      setAccountExists(error instanceof ApiError && error.status === 409);
    } finally {
      setAccountBusy(false);
    }
  };

  const selected = courses.find((c) => c.id === form.courseId);

  /* ---------- Yuborildi ---------- */
  if (done) {
    return (
      <div className="mx-auto max-w-[640px] px-4 py-16 md:py-24">
        <div ref={doneRef} tabIndex={-1} className="outline-none">
          <Heading level={1} type="display-2">Ariza yuborildi</Heading>
          <Text as="p" type="large" color="secondary" display="block">
            <span className="mt-4 block">
              {selected?.title} kursi boʻyicha administrator <b className="text-primary tabular-nums">{form.phone}</b> raqamiga qoʻngʻiroq qiladi.
            </span>
          </Text>
        </div>

        {student ? (
          <div className="mt-10 flex flex-wrap gap-3">
            <Button label="Kabinetga oʻtish" variant="primary" onClick={() => navigate('kabinet')} />
            <Button
              label="Yana bir kursga yozilish"
              onClick={() => {
                setDone(false);
                setForm({ ...EMPTY, fullName: student.fullName, phone: student.phone });
              }}
            />
          </div>
        ) : (
          <div className="mt-10">
            <Card padding={6}>
              <Heading level={2}>Kabinet ochasizmi?</Heading>
              <Text as="p" color="secondary" display="block">
                <span className="mt-2 block">
                  Kabinetda davomat va toʻlov sanalarini koʻrasiz. Ism va telefon allaqachon bor, faqat parol oʻylab toping.
                </span>
              </Text>
              <form onSubmit={openAccount} noValidate className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="flex-1">
                  <TextInput
                    type="password"
                    label="Parol"
                    description="Kamida 4 ta belgi"
                    value={password}
                    onChange={(v) => setPassword(v)}
                    autoComplete="new-password"
                    status={err(accountError ?? undefined)}
                  />
                </div>
                <div className="sm:mt-[26px]">
                  <Button type="submit" label="Kabinetni ochish" variant="primary" isLoading={accountBusy} />
                </div>
              </form>
              {accountExists && (
                <p className="mt-3 text-sm">
                  <Link href="#kirish">Kirish sahifasiga oʻtish</Link>
                </p>
              )}
            </Card>
          </div>
        )}
      </div>
    );
  }

  /* ---------- Forma ---------- */
  return (
    <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-12 md:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16 lg:py-16">
      <div>
        <Heading level={1} type="display-2">Kursga yozilish</Heading>
        <Text as="p" type="large" color="secondary" display="block">
          <span className="mt-3 block max-w-[36rem]">
            Toʻrtta maydon. Administrator qoʻngʻiroq qilib, guruh va birinchi dars kunini kelishib oladi.
          </span>
        </Text>

        <form ref={formRef} noValidate onSubmit={submit} className="mt-10 flex max-w-[36rem] flex-col gap-5">
          <div data-field="fullName">
            <TextInput
              label="Ism va familiya"
              isRequired
              size="lg"
              value={form.fullName}
              onChange={(v) => set('fullName', v)}
              autoComplete="name"
              status={err(errors.fullName)}
            />
          </div>
          <div data-field="phone">
            <TextInput
              type="tel"
              label="Telefon raqami"
              isRequired
              size="lg"
              value={form.phone}
              onChange={(v) => set('phone', v)}
              placeholder="+998 90 123 45 67"
              autoComplete="tel"
              status={err(errors.phone)}
            />
          </div>
          <div data-field="courseId">
            <Selector
              label="Kurs"
              isRequired
              size="lg"
              placeholder="Kursni tanlang"
              value={form.courseId || undefined}
              onChange={(v) => set('courseId', v)}
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
              status={err(errors.courseId)}
            />
          </div>
          <div data-field="comment">
            <TextArea
              label="Izoh"
              isOptional
              description="Masalan, qaysi vaqt sizga qulay."
              rows={3}
              value={form.comment}
              onChange={(v) => set('comment', v)}
            />
          </div>
          {serverError && (
            <div role="alert">
              <Banner status="error" title="Ariza yuborilmadi" description={serverError} />
            </div>
          )}
          <div>
            <Button type="submit" label="Ariza yuborish" variant="primary" size="lg" isLoading={busy} />
          </div>
        </form>
      </div>

      {/* Tanlangan kurs */}
      <aside aria-label="Tanlangan kurs" className="lg:sticky lg:top-24 lg:self-start">
        <Card padding={0}>
          {selected ? (
            <>
              <div className="flex items-center gap-3 border-b border-border p-5">
                <CourseIcon course={selected} size="sm" />
                <p className="font-heading text-lg leading-snug font-semibold text-primary">{selected.title}</p>
              </div>
              <dl className="space-y-3 p-5 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-secondary">Ustoz</dt>
                  <dd className="text-right"><TeacherContact name={selected.teacher} phone={selected.teacherPhone} /></dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-secondary">Davomiyligi</dt>
                  <dd className="font-medium text-primary">{selected.durationMonths} oy</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-secondary">Darslar</dt>
                  <dd className="text-right font-medium text-primary">{selected.scheduleText}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-t border-border pt-3">
                  <dt className="text-secondary">Oyiga</dt>
                  <dd className="text-right text-xl"><PriceTag course={selected} className="justify-end" /></dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="p-5 text-sm text-secondary">Kursni tanlang, shu yerda uning narxi va jadvali chiqadi.</p>
          )}
        </Card>
      </aside>
    </div>
  );
}
