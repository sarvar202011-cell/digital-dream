import { useMemo, useState, type CSSProperties } from 'react';
import type { Route } from '../../hooks/useHashRoute';
import type { Course, Group } from '../../types';
import { daysLabel, todayDate, WEEKDAYS } from '../../utils/date';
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
/** "Frontend dasturlash" → "Frontend", "Ingliz tili (IELTS)" → "Ingliz tili" */
const shortTitle = (t: string) => t.replace(/\s*\(.*\)/, '').replace(' dasturlash', '');
/** Kurs rangidan och fon (tungi rejimda ham ishlaydi). */
const tint = (color: string, pct = 12): CSSProperties => ({
  background: `color-mix(in srgb, ${color} ${pct}%, var(--color-card))`,
  borderInlineStartColor: color,
});

const WEEK = WEEKDAYS.slice(0, 6); // Du–Sh

/* ---------- Haftalik jadval: qatorlar — vaqt, ustunlar — kunlar ---------- */
function Timetable({ courses, groups }: { courses: Course[]; groups: Group[] }) {
  const todayDow = todayDate().getDay();
  const times = [...new Set(groups.map((g) => g.schedule.time))].sort();
  const course = (id: string) => courses.find((c) => c.id === id);

  if (!groups.length) return <p className="p-6 text-muted">Jadval tez orada eʼlon qilinadi.</p>;

  return (
    <>
      {/* Planshet va kompyuter: toʻliq jadval */}
      <table className="hidden w-full table-fixed border-collapse text-left sm:table">
        <caption className="sr-only">Haftalik dars jadvali: qatorlarda vaqt, ustunlarda hafta kunlari</caption>
        <thead>
          <tr>
            <th scope="col" className="w-12 pb-2 text-[13px] font-medium text-muted">
              <span className="sr-only">Vaqt</span>
            </th>
            {WEEK.map((d) => (
              <th key={d.value} scope="col" className="pb-2 text-center text-[13px] font-semibold">
                <abbr title={d.long} className={cn('no-underline', d.value === todayDow ? 'rounded-full bg-brand-600 px-2 py-0.5 text-white' : 'text-muted')}>
                  {d.short}
                </abbr>
                {d.value === todayDow && <span className="sr-only"> (bugun)</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {times.map((time) => (
            <tr key={time} className="border-t border-line">
              <th scope="row" className="py-2 pr-2 align-top font-display text-[15px] font-semibold num">{time}</th>
              {WEEK.map((d) => {
                const here = groups.filter((g) => g.schedule.time === time && g.schedule.days.includes(d.value));
                return (
                  <td key={d.value} className={cn('p-0.5 align-top', d.value === todayDow && 'bg-brand-50/60')}>
                    {here.map((g) => {
                      const c = course(g.courseId);
                      return (
                        <div key={g.id} className="rounded-[8px] border-l-[3px] px-1.5 py-1.5" style={tint(c?.color ?? '#2335c8')}>
                          <p className="text-[12.5px] leading-tight font-semibold break-words">{shortTitle(c?.title ?? '')}</p>
                          <p className="text-[12.5px] leading-tight text-muted num">{g.name}</p>
                        </div>
                      );
                    })}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Telefon: kunlar roʻyxati */}
      <ul className="divide-y divide-line sm:hidden">
        {WEEK.map((d) => {
          const list = groups.filter((g) => g.schedule.days.includes(d.value)).sort((a, b) => a.schedule.time.localeCompare(b.schedule.time));
          return (
            <li key={d.value} className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 py-2.5">
              <span className={cn('pt-0.5 text-sm font-semibold', d.value === todayDow ? 'text-brand-700' : 'text-muted')}>
                {d.long}
                {d.value === todayDow && <span className="block text-[13px] font-medium">bugun</span>}
              </span>
              <div className="flex flex-col gap-1.5">
                {list.length ? (
                  list.map((g) => {
                    const c = course(g.courseId);
                    return (
                      <span key={g.id} className="flex items-baseline gap-2 rounded-[8px] border-l-[3px] px-2 py-1 text-[14px]" style={tint(c?.color ?? '#2335c8')}>
                        <b className="font-display num">{g.schedule.time}</b>
                        <span className="truncate">{shortTitle(c?.title ?? '')}</span>
                      </span>
                    );
                  })
                ) : (
                  <span className="text-sm text-muted">Dars yoʻq</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Bosh sahifa: daftar varagʻi (hero + jadval), kurslar roʻyxati, ustozlar, yozilish tartibi. */
export function CourseCatalog({ courses, groups, onOpen, onEnroll, navigate }: Props) {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');

  const levels = useMemo(() => [...new Set(courses.map((c) => c.level))], [courses]);
  const needle = q.trim().toLowerCase();
  const filtered = courses.filter(
    (c) => (!level || c.level === level) && (c.title + c.shortDescription + c.teacher).toLowerCase().includes(needle),
  );
  const groupsOf = (courseId: string) => groups.filter((g) => g.courseId === courseId);

  return (
    <>
      {/* ---------- HERO: daftar varagʻi ---------- */}
      <section className="paper-grid border-b border-line">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-4 pt-12 pb-14 md:px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:items-center lg:gap-10 lg:py-20">
          <div className="margin-rule pl-5 md:pl-8">
            <h1 className="font-display text-[clamp(2.4rem,5.2vw,3.75rem)] leading-[1.04] font-semibold tracking-[-0.02em]">
              Dasturlash, til va abituriyent kurslari
            </h1>
            <p className="mt-6 max-w-[34rem] text-lg text-muted">
              Kichik guruhlarda, haftalik aniq jadval bilan. Ariza qoldiring, administrator sizga mos guruh va vaqtni taklif qiladi.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button variant="highlight" size="lg" onClick={() => navigate('ariza')}>Kursga yozilish</Button>
              <Button variant="secondary" size="lg" onClick={() => document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' })}>
                Kurslarni koʻrish
              </Button>
            </div>
            <p className="mt-8 text-[15px] text-muted">
              {courses.length} ta yoʻnalish, {groups.length} ta guruh. Darslar dushanbadan shanbagacha.
            </p>
          </div>

          <div id="jadval" className="scroll-mt-24 rounded-[14px] border border-line bg-card p-4 shadow-[0_18px_48px_-24px_rgb(27_31_43/0.35)] sm:p-5">
            <h2 className="mb-3 font-display text-xl font-semibold">Haftalik dars jadvali</h2>
            <Timetable courses={courses} groups={groups} />
          </div>
        </div>
      </section>

      {/* ---------- KURSLAR (daftar chiziqlari) ---------- */}
      <section id="katalog" aria-labelledby="katalog-h" className="mx-auto max-w-[1240px] scroll-mt-24 px-4 pt-16 md:px-6 md:pt-24">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="katalog-h" className="font-display text-[32px] leading-tight font-semibold tracking-[-0.01em] md:text-[40px]">Kurslar</h2>
            <p className="mt-2 max-w-[40rem] text-muted">Davomiylik, jadval va oylik narxni solishtiring. Mavzular roʻyxati kurs sahifasida.</p>
          </div>
          <div className="grid w-full gap-2 sm:flex sm:w-auto">
            <label htmlFor="catalog-search" className="sr-only">Kurs yoki oʻqituvchini qidirish</label>
            <input id="catalog-search" type="search" className={cn(inputCls, 'sm:w-64')} placeholder="Kurs yoki oʻqituvchi" value={q} onChange={(e) => setQ(e.target.value)} />
            <label htmlFor="catalog-level" className="sr-only">Daraja</label>
            <select id="catalog-level" className={cn(inputCls, 'sm:w-52')} value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">Barcha darajalar</option>
              {levels.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty action={<Button variant="secondary" size="sm" onClick={() => { setQ(''); setLevel(''); }}>Filtrni tozalash</Button>}>
            Bu qidiruv boʻyicha kurs topilmadi.
          </Empty>
        ) : (
          <>
            {/* Ustun sarlavhalari (faqat keng ekranda, koʻrinish uchun) */}
            <div aria-hidden className="hidden grid-cols-[minmax(0,1fr)_110px_170px_160px_224px] gap-6 border-b border-line pb-2 text-[13px] font-medium text-muted lg:grid">
              <span>Kurs</span>
              <span>Davomiyligi</span>
              <span>Jadval</span>
              <span>Oylik narx</span>
              <span />
            </div>
            <ul className="divide-y divide-line border-b border-line">
              {filtered.map((c) => {
                const gs = groupsOf(c.id);
                return (
                  <li key={c.id} className="grid gap-4 py-6 lg:grid-cols-[minmax(0,1fr)_110px_170px_160px_224px] lg:items-center lg:gap-6">
                    <div className="flex gap-4">
                      <span className="grid size-12 shrink-0 place-items-center rounded-[12px] text-white" style={{ background: c.color }}>
                        <CourseIcon course={c} className="size-6" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-xl leading-snug font-semibold">
                          <button type="button" onClick={() => onOpen(c.id)} className="text-left hover:text-brand-700 hover:underline hover:underline-offset-4">
                            {c.title}
                          </button>
                        </h3>
                        <p className="mt-1 max-w-[46ch] text-[15px] text-muted">{c.shortDescription}</p>
                        <p className="mt-1.5 text-sm">
                          <span className="text-muted">Ustoz:</span> {c.teacher}
                          <span className="text-muted">, daraja:</span> {c.level.toLowerCase()}
                        </p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-3 gap-3 rounded-[12px] bg-paper p-3 text-sm lg:contents">
                      <div className="lg:block">
                        <dt className="text-[13px] text-muted lg:sr-only">Davomiyligi</dt>
                        <dd className="font-semibold lg:text-[15px]">{c.durationMonths} oy</dd>
                      </div>
                      <div className="lg:block">
                        <dt className="text-[13px] text-muted lg:sr-only">Jadval</dt>
                        <dd className="lg:text-[15px]">
                          {gs.length ? (
                            <>
                              <span className="font-semibold">{daysLabel(gs[0].schedule.days)}</span>
                              <span className="block text-muted num">
                                {gs.map((g) => g.schedule.time).join(', ')}
                              </span>
                            </>
                          ) : (
                            <span className="text-muted">Guruh yigʻilmoqda</span>
                          )}
                        </dd>
                      </div>
                      <div className="lg:block">
                        <dt className="text-[13px] text-muted lg:sr-only">Oylik narx</dt>
                        <dd className="font-display text-[17px] font-semibold num lg:text-xl">{money(c.monthlyPrice)}</dd>
                      </div>
                    </dl>

                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="secondary" onClick={() => onOpen(c.id)} aria-label={`${c.title} haqida batafsil`}>Batafsil</Button>
                      <Button onClick={() => onEnroll(c.id)} aria-label={`${c.title} kursiga yozilish`}>Yozilish</Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      {/* ---------- USTOZLAR ---------- */}
      <section id="ustozlar" aria-labelledby="ustozlar-h" className="mx-auto max-w-[1240px] scroll-mt-24 px-4 pt-16 md:px-6 md:pt-24">
        <h2 id="ustozlar-h" className="font-display text-[32px] leading-tight font-semibold tracking-[-0.01em] md:text-[40px]">Ustozlar</h2>
        <p className="mt-2 text-muted">Har bir kursni bitta ustoz olib boradi.</p>
        <ul className="mt-8 grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <li key={c.id} className="flex items-center gap-4 border-t border-line py-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-full font-display text-base font-semibold text-white" style={{ background: c.color }} aria-hidden>
                {initials(c.teacher)}
              </span>
              <div className="min-w-0">
                <p className="font-semibold">{c.teacher}</p>
                <p className="truncate text-sm text-muted">{c.title}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- YOZILISH TARTIBI (haqiqiy ketma-ketlik) ---------- */}
      <section aria-labelledby="tartib-h" className="mx-auto max-w-[1240px] px-4 pt-16 md:px-6 md:pt-24">
        <div className="rounded-[18px] border border-line bg-paper p-6 md:p-10">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-start">
            <div>
              <h2 id="tartib-h" className="font-display text-[28px] leading-tight font-semibold md:text-[34px]">Qanday yozilish mumkin</h2>
              <p className="mt-3 max-w-[30rem] text-muted">Ariza bepul. Administrator siz qoldirgan raqamga qoʻngʻiroq qiladi.</p>
              <Button variant="highlight" size="lg" className="mt-6" onClick={() => navigate('ariza')}>Kursga yozilish</Button>
            </div>
            <ol className="grid gap-6 sm:grid-cols-3">
              {[
                ['Kursni tanlang', 'Jadval va narxni yuqoridagi roʻyxatda solishtiring.'],
                ['Ariza qoldiring', 'Ism va telefon raqami kifoya, hisob ochish shart emas.'],
                ['Guruhga qoʻshiling', 'Mos guruh va birinchi dars sanasini kelishib olasiz.'],
              ].map(([t, d], i) => (
                <li key={t} className="relative">
                  <span className="grid size-10 place-items-center rounded-full border-2 border-brand-600 bg-card font-display text-lg font-semibold text-brand-700">
                    {i + 1}
                  </span>
                  <p className="mt-4 font-semibold">{t}</p>
                  <p className="mt-1 text-[15px] text-muted">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </>
  );
}
