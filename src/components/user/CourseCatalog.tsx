import { useMemo, useState } from 'react';
import type { Route } from '../../hooks/useHashRoute';
import type { Course, Group } from '../../types';
import { todayDate, WEEKDAYS } from '../../utils/date';
import { cn, money } from '../../utils/format';
import { Button, Empty, inputCls } from '../ui';

interface Props {
  courses: Course[];
  groups: Group[];
  onOpen: (courseId: string) => void;
  onEnroll: (courseId: string) => void;
  navigate: (r: Route) => void;
}

/** Bosh sahifa: hero + haftalik jadval + kurslar katalogi + yozilish bosqichlari. */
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

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="bg-brand-600 text-white">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 py-12 md:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:py-16">
          <div>
            <h1 className="font-display text-4xl leading-[1.05] font-bold md:text-[52px]">
              Kasb va til kurslari — kichik guruhlarda, jadval boʻyicha
            </h1>
            <p className="mt-5 max-w-xl text-lg text-brand-100">
              Kursni tanlang, ariza qoldiring va kabinetingizda davomat hamda toʻlov sanalarini kuzatib boring.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button variant="sun" onClick={() => document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' })}>
                Kurslarni koʻrish
              </Button>
              <Button variant="secondary" className="bg-transparent text-white ring-white/50 hover:bg-white/10" onClick={() => navigate('ariza')}>
                Ariza qoldirish
              </Button>
            </div>
            <dl className="mt-10 flex flex-wrap gap-x-10 gap-y-4">
              {[
                [courses.length, 'yoʻnalish'],
                [groups.length, 'faol guruh'],
                [groups.reduce((s, g) => s + g.studentIds.length, 0), 'oʻquvchi'],
              ].map(([n, l]) => (
                <div key={l}>
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-4xl font-bold">{n}</dd>
                  <dd className="text-sm text-brand-100">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Haftalik dars jadvali — sahifaning asosiy "rasmi" */}
          <div className="rounded-2xl bg-white p-5 text-ink shadow-2xl shadow-brand-900/30">
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-lg font-semibold">Haftalik dars jadvali</h2>
              <span className="text-sm text-slate-500">{groups.length} guruh</span>
            </div>
            <ul className="space-y-2">
              {WEEKDAYS.slice(0, 6).map((d) => {
                const list = groups
                  .filter((g) => g.schedule.days.includes(d.value))
                  .sort((a, b) => a.schedule.time.localeCompare(b.schedule.time));
                return (
                  <li
                    key={d.value}
                    className={cn('grid grid-cols-[44px_1fr] items-start gap-3 rounded-xl p-2', d.value === todayDow && 'bg-brand-50')}
                  >
                    <span className={cn('pt-1 text-sm font-bold', d.value === todayDow ? 'text-brand-700' : 'text-slate-500')}>{d.short}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {list.length ? (
                        list.map((g) => {
                          const c = courseById(g.courseId);
                          return (
                            <span
                              key={g.id}
                              className="rounded-lg px-2 py-1 text-[13px] font-medium"
                              style={{ background: `${c?.color ?? '#1d2bd8'}1a`, color: c?.color }}
                            >
                              {g.schedule.time} · {c?.title.split(' (')[0]}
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
      </section>

      {/* ---------- KATALOG ---------- */}
      <section id="katalog" className="mx-auto max-w-[1240px] scroll-mt-20 px-4 py-14 md:px-6">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold md:text-4xl">Kurslar</h2>
            <p className="mt-1 text-slate-600">Har bir kurs haqida batafsil maʼlumot uchun kartani oching.</p>
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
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
              <article key={c.id} className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:shadow-lg">
                <button type="button" onClick={() => onOpen(c.id)} className="block text-left" aria-label={`${c.title} — batafsil`}>
                  <div className="flex h-32 items-end justify-between p-5 text-white" style={{ background: c.color }}>
                    <span className="font-display text-5xl leading-none font-bold opacity-90">{c.title.charAt(0)}</span>
                    <span className="rounded-full bg-white/20 px-3 py-1 text-[13px] font-semibold">{c.level}</span>
                  </div>
                </button>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-xl font-semibold">{c.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">Oʻqituvchi: {c.teacher}</p>
                  <p className="mt-3 flex-1 text-[15px] text-slate-700">{c.shortDescription}</p>
                  <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
                    <div><dt className="text-slate-500">Davomiyligi</dt><dd className="font-semibold">{c.durationMonths} oy</dd></div>
                    <div><dt className="text-slate-500">Narxi (oyiga)</dt><dd className="font-semibold">{money(c.monthlyPrice)}</dd></div>
                  </dl>
                  <div className="mt-5 flex gap-2">
                    <Button variant="secondary" className="flex-1" onClick={() => onOpen(c.id)}>Batafsil</Button>
                    <Button className="flex-1" onClick={() => onEnroll(c.id)}>Yozilish</Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ---------- QANDAY YOZILISH ---------- */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-[1240px] px-4 py-14 md:px-6">
          <h2 className="font-display text-3xl font-bold">Qanday yozilish mumkin</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              ['Kursni tanlang', 'Katalogdan yoʻnalish, dars kunlari va narxni koʻrib chiqing.'],
              ['Ariza qoldiring', 'Ism va telefon raqamingizni yozing yoki roʻyxatdan oʻting.'],
              ['Guruhga qoʻshilasiz', 'Administrator siz bilan bogʻlanib, mos guruhga qoʻshadi.'],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-600 font-bold text-white">{i + 1}</span>
                <div>
                  <p className="font-semibold">{t}</p>
                  <p className="mt-1 text-[15px] text-slate-600">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
