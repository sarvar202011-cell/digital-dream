import { useMemo, useState } from 'react';
import type { Route } from '../../hooks/useHashRoute';
import type { Course, Group } from '../../types';
import { todayDate, WEEKDAYS } from '../../utils/date';
import { cn, money } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { Button, Empty, inputCls } from '../ui';

interface Props {
  courses: Course[];
  groups: Group[];
  onOpen: (courseId: string) => void;
  onEnroll: (courseId: string) => void;
  navigate: (r: Route) => void;
}

const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('');

/** Bosh sahifa: hero + haftalik jadval, kurslar katalogi, ustozlar, yozilish bosqichlari. */
export function CourseCatalog({ courses, groups, onOpen, onEnroll, navigate }: Props) {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');

  const levels = useMemo(() => [...new Set(courses.map((c) => c.level))], [courses]);
  const filtered = courses.filter(
    (c) =>
      (!level || c.level === level) &&
      (c.title + c.shortDescription + c.teacher).toLowerCase().includes(q.trim().toLowerCase()),
  );
  const courseById = (id: string) => courses.find((c) => c.id === id);
  const todayDow = todayDate().getDay();
  const studentsTotal = groups.reduce((s, g) => s + g.studentIds.length, 0);

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="bg-notebook relative overflow-hidden bg-hero text-white">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 pt-10 pb-14 md:px-6 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm font-medium text-brand-100">
              <span className="size-2 rounded-full bg-sun" aria-hidden />
              Yangi guruhlarga qabul ochiq
            </p>
            <h1 className="mt-5 font-display text-[34px] leading-[1.08] font-extrabold tracking-tight sm:text-5xl lg:text-[52px]">
              Bilim — <span className="relative whitespace-nowrap">
                kelajak
                <svg viewBox="0 0 200 12" className="absolute -bottom-2 left-0 h-3 w-full text-sun" preserveAspectRatio="none" aria-hidden>
                  <path d="M2 9c40-6 120-8 196-3" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
                </svg>
              </span>{' '}
              poydevori
            </h1>
            <p className="mt-6 max-w-xl text-lg text-brand-100">
              Dasturlash, xorijiy til va abituriyent kurslari kichik guruhlarda. Kursni tanlang, ariza qoldiring — davomat
              va toʻlovlaringizni kabinetda kuzatib boring.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button variant="sun" className="min-h-12 px-6" onClick={() => document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' })}>
                Kurslarni koʻrish
              </Button>
              <Button variant="secondary" className="min-h-12 bg-transparent px-6 text-white ring-white/40 hover:bg-white/10" onClick={() => navigate('ariza')}>
                Ariza qoldirish
              </Button>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4">
              {[
                [courses.length, 'yoʻnalish'],
                [groups.length, 'faol guruh'],
                [studentsTotal, 'oʻquvchi'],
              ].map(([n, l]) => (
                <div key={l} className="border-l-2 border-white/25 pl-3">
                  <dd className="font-display text-3xl font-extrabold sm:text-4xl">{n}</dd>
                  <dt className="text-sm text-brand-100">{l}</dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Haftalik dars jadvali — sahifaning asosiy "rasmi" (daftar varagʻi koʻrinishida) */}
          <div className="relative">
            <div className="absolute -top-4 -right-3 hidden h-24 w-24 rotate-12 rounded-2xl bg-sun/90 sm:block" aria-hidden />
            <div className="relative rounded-2xl bg-card p-4 text-ink shadow-2xl shadow-black/30 sm:p-5">
              <div className="mb-3 flex items-baseline justify-between gap-2 border-b border-slate-200 pb-3">
                <h2 className="font-display text-lg font-bold">Haftalik dars jadvali</h2>
                <span className="text-sm text-slate-500">{groups.length} guruh</span>
              </div>
              <ul className="space-y-1">
                {WEEKDAYS.slice(0, 6).map((d) => {
                  const list = groups
                    .filter((g) => g.schedule.days.includes(d.value))
                    .sort((a, b) => a.schedule.time.localeCompare(b.schedule.time));
                  const isToday = d.value === todayDow;
                  return (
                    <li key={d.value} className={cn('grid grid-cols-[48px_minmax(0,1fr)] items-start gap-2 rounded-xl p-2', isToday && 'bg-brand-50')}>
                      <span className={cn('pt-1 text-sm font-bold', isToday ? 'text-brand-700' : 'text-slate-500')}>
                        {d.short}
                        {isToday && <span className="block text-[11px] font-semibold">bugun</span>}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {list.length ? (
                          list.map((g) => {
                            const c = courseById(g.courseId);
                            return (
                              <span key={g.id} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2 py-1 text-[13px] font-medium">
                                <span className="size-2 shrink-0 rounded-full" style={{ background: c?.color }} aria-hidden />
                                <span className="tabular-nums">{g.schedule.time}</span>
                                <span className="text-slate-600">{c?.title.split(' (')[0]}</span>
                              </span>
                            );
                          })
                        ) : (
                          <span className="py-1 text-[13px] text-slate-400">Dars yoʻq</span>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- KATALOG ---------- */}
      <section id="katalog" className="mx-auto max-w-[1240px] scroll-mt-24 px-4 py-14 md:px-6 md:py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">Kurslarimiz</h2>
            <p className="mt-2 text-slate-600">Kartani bosing — davomiylik, jadval, narx va mavzular koʻrinadi.</p>
          </div>
          <div className="grid w-full gap-2 sm:flex sm:w-auto">
            <input
              id="catalog-search"
              type="search"
              className={cn(inputCls, 'sm:w-64')}
              placeholder="Kurs yoki oʻqituvchi…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Kurslarni qidirish"
            />
            <select id="catalog-level" className={cn(inputCls, 'sm:w-48')} value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Daraja">
              <option value="">Barcha darajalar</option>
              {levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty>Hech narsa topilmadi. Qidiruv soʻzini oʻzgartirib koʻring.</Empty>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c) => (
              <article
                key={c.id}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-card p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-900/5"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-14 place-items-center rounded-2xl text-white" style={{ background: c.color }}>
                    <CourseIcon course={c} />
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-[13px] font-semibold text-slate-700">{c.level}</span>
                </div>
                <h3 className="mt-5 font-display text-xl font-bold">
                  <button type="button" onClick={() => onOpen(c.id)} className="text-left hover:text-brand-700">
                    {c.title}
                  </button>
                </h3>
                <p className="mt-1 text-sm text-slate-500">{c.teacher}</p>
                <p className="mt-3 flex-1 text-[15px] leading-relaxed text-slate-700">{c.shortDescription}</p>
                <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                  <div><dt className="text-slate-500">Davomiyligi</dt><dd className="font-semibold">{c.durationMonths} oy</dd></div>
                  <div><dt className="text-slate-500">Oyiga</dt><dd className="font-semibold">{money(c.monthlyPrice)}</dd></div>
                </dl>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <Button variant="secondary" onClick={() => onOpen(c.id)}>Batafsil</Button>
                  <Button onClick={() => onEnroll(c.id)}>Yozilish</Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ---------- USTOZLAR ---------- */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-[1240px] px-4 py-14 md:px-6 md:py-20">
          <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">Ustozlarimiz</h2>
          <p className="mt-2 text-slate-600">Har bir kursni alohida ustoz olib boradi.</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => (
              <li key={c.id} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-card p-4">
                <span
                  className="grid size-14 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold text-white"
                  style={{ background: c.color }}
                  aria-hidden
                >
                  {initials(c.teacher)}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{c.teacher}</p>
                  <p className="truncate text-sm text-slate-500">{c.title}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- QANDAY YOZILISH ---------- */}
      <section className="mx-auto max-w-[1240px] px-4 py-14 md:px-6 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">Qanday yozilish mumkin</h2>
            <p className="mt-3 text-slate-600">Uch qadam — va siz guruhdasiz.</p>
            <Button className="mt-6 min-h-12 px-6" onClick={() => navigate('ariza')}>Ariza qoldirish</Button>
          </div>
          <ol className="grid gap-4 sm:grid-cols-3">
            {[
              ['Kursni tanlang', 'Yoʻnalish, dars kunlari va narxni koʻrib chiqing.'],
              ['Ariza qoldiring', 'Ism va telefon raqamingizni yozing yoki roʻyxatdan oʻting.'],
              ['Guruhga qoʻshiling', 'Administrator bogʻlanib, mos guruhni taklif qiladi.'],
            ].map(([t, d], i) => (
              <li key={t} className="rounded-2xl border border-slate-200 bg-card p-5">
                <span className="grid size-10 place-items-center rounded-full bg-sun font-display font-extrabold text-night">{i + 1}</span>
                <p className="mt-4 font-semibold">{t}</p>
                <p className="mt-1 text-[15px] text-slate-600">{d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
