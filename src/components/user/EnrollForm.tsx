import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../../context/AuthContext';
import type { Route } from '../../hooks/useHashRoute';
import { api } from '../../services/api';
import type { Course } from '../../types';
import { errorMessage, money, phoneKey } from '../../utils/format';
import { Button, Card, Field, inputCls } from '../ui';

interface Props {
  courses: Course[];
  initialCourseId: string;
  navigate: (r: Route) => void;
}

const EMPTY = { fullName: '', phone: '', courseId: '', comment: '' };

/** Kursga yozilish arizasi: ism-familiya, telefon, kurs, izoh. */
export function EnrollForm({ courses, initialCourseId, navigate }: Props) {
  const { session } = useAuth();
  const student = session?.user.role === 'student' ? session.user : null;
  const [form, setForm] = useState({
    ...EMPTY,
    fullName: student?.fullName ?? '',
    phone: student?.phone ?? '',
    courseId: initialCourseId,
  });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof EMPTY, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  // Katalogdan boshqa kurs tanlab kelinsa — formaga qoʻyamiz
  useEffect(() => {
    if (initialCourseId) setForm((f) => ({ ...f, courseId: initialCourseId }));
  }, [initialCourseId]);

  const set = (k: keyof typeof EMPTY, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (form.fullName.trim().length < 3) e.fullName = 'Ism-familiyani toʻliq yozing';
    if (phoneKey(form.phone).length !== 9) e.phone = 'Telefon raqami notoʻgʻri';
    if (!form.courseId) e.courseId = 'Kursni tanlang';
    setErrors(e);
    return Object.keys(e).length === 0;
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

  const selected = courses.find((c) => c.id === form.courseId);

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-emerald-100 text-3xl text-emerald-700">✓</div>
        <h1 className="mt-6 font-display text-4xl font-bold">Arizangiz qabul qilindi</h1>
        <p className="mt-3 text-lg text-slate-600">
          {selected?.title} kursi boʻyicha administrator {form.phone} raqamiga qoʻngʻiroq qiladi.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {student ? (
            <Button onClick={() => navigate('kabinet')}>Kabinetga oʻtish</Button>
          ) : (
            <Button onClick={() => navigate('kirish')}>Roʻyxatdan oʻtish</Button>
          )}
          <Button variant="secondary" onClick={() => { setDone(false); setForm({ ...EMPTY, fullName: student?.fullName ?? '', phone: student?.phone ?? '' }); }}>
            Yana ariza qoldirish
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-10 md:px-6 lg:grid-cols-[1fr_380px] lg:py-14">
      <div>
        <h1 className="font-display text-4xl leading-[1.05] font-bold md:text-5xl">Kursga yozilish</h1>
        <p className="mt-3 max-w-xl text-lg text-slate-600">Arizani toʻldiring — administrator siz bilan bogʻlanib, mos guruhni taklif qiladi.</p>

        <form noValidate onSubmit={submit} className="mt-8 max-w-xl space-y-5">
          <Field label="Ism-familiya">
            <input id="enroll-name" className={inputCls} value={form.fullName} onChange={(e) => set('fullName', e.target.value)} autoComplete="name" aria-invalid={!!errors.fullName} />
            {errors.fullName && <span className="mt-1 block text-sm text-red-700">{errors.fullName}</span>}
          </Field>
          <Field label="Telefon raqami">
            <input id="enroll-phone" type="tel" className={inputCls} value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="+998 90 123 45 67" autoComplete="tel" aria-invalid={!!errors.phone} />
            {errors.phone && <span className="mt-1 block text-sm text-red-700">{errors.phone}</span>}
          </Field>
          <Field label="Tanlangan kurs">
            <select id="enroll-course" className={inputCls} value={form.courseId} onChange={(e) => set('courseId', e.target.value)} aria-invalid={!!errors.courseId}>
              <option value="">Kursni tanlang…</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            {errors.courseId && <span className="mt-1 block text-sm text-red-700">{errors.courseId}</span>}
          </Field>
          <Field label="Izoh (ixtiyoriy)">
            <textarea id="enroll-comment" rows={3} className={`${inputCls} py-2`} value={form.comment} onChange={(e) => set('comment', e.target.value)} placeholder="Masalan: faqat kechki vaqt qulay" />
          </Field>
          {serverError && <p className="text-sm text-red-700">{serverError}</p>}
          <Button type="submit" loading={busy} className="w-full sm:w-auto">Ariza yuborish</Button>
        </form>
      </div>

      {/* Tanlangan kurs xulosasi */}
      <aside>
        <Card className="overflow-hidden lg:sticky lg:top-24">
          {selected ? (
            <>
              <div className="p-5 text-white" style={{ background: selected.color }}>
                <p className="text-sm opacity-80">Tanlangan kurs</p>
                <p className="mt-1 text-xl font-semibold">{selected.title}</p>
              </div>
              <dl className="space-y-3 p-5 text-[15px]">
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Oʻqituvchi</dt><dd className="text-right font-medium">{selected.teacher}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Davomiyligi</dt><dd className="font-medium">{selected.durationMonths} oy</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Jadval</dt><dd className="text-right font-medium">{selected.scheduleText}</dd></div>
                <div className="flex justify-between gap-3 border-t border-slate-100 pt-3"><dt className="text-slate-500">Oyiga</dt><dd className="text-lg font-bold">{money(selected.monthlyPrice)}</dd></div>
              </dl>
            </>
          ) : (
            <p className="p-5 text-slate-500">Kursni tanlang — bu yerda uning narxi va jadvali koʻrinadi.</p>
          )}
        </Card>
      </aside>
    </div>
  );
}
