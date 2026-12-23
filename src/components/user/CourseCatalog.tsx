import { CalendarDays, Clock, Search, UserRound } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SITE } from '../../config/site';
import type { Route } from '../../hooks/useHashRoute';
import type { Course, Group } from '../../types';
import { daysLabel, todayDate, weekdayName, weekdays } from '../../utils/date';
import { cn } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { Empty, hue, PriceTag, SimpleSelect } from '../common';
import { TimetableSkeleton } from '../skeletons';
import { t } from '@/i18n';

interface Props {
  courses: Course[];
  groups: Group[];
  /** Guruhlar hali yuklanmoqda — jadval oʻrnida skelet. */
  groupsLoading?: boolean;
  onOpen: (courseId: string) => void;
  onEnroll: (courseId: string) => void;
  navigate: (r: Route) => void;
}

/** Jadval katagi uchun qisqa nom: qavs ichidagi qism olib tashlanadi. */
const shortTitle = (title: string) => title.replace(/\s*\(.*\)/, '');

/** Tor katak uchun: uzun soʻzlarga yumshoq tire (U+00AD) qoʻyiladi — "Cyber-Security", "savodxon-ligi". */
const cellTitle = (title: string) =>
  shortTitle(title)
    .replace(/([a-z])([A-Z])/g, '$1\u00AD$2')
    .split(' ')
    .map((w) => (w.length > 10 && !w.includes('\u00AD') ? `${w.slice(0, -4)}\u00AD${w.slice(-4)}` : w))
    .join(' ');

const ALL = 'all';

/* ---------- Haftalik jadval: qatorlar — vaqt, ustunlar — kunlar ---------- */
function Timetable({ courses, groups, loading }: { courses: Course[]; groups: Group[]; loading?: boolean }) {
  const todayDow = todayDate().getDay();
  const WEEK = weekdays().slice(0, 6); // Du–Sh
  const times = [...new Set(groups.map((g) => g.schedule.time))].sort();
  const course = (id: string) => courses.find((c) => c.id === id);

  if (loading) return <TimetableSkeleton />;
  if (!groups.length) return <p className="text-muted-foreground">{t('Jadval tez orada eʼlon qilinadi.')}</p>;

  return (
    <>
      {/* Planshet va kompyuter: toʻliq jadval */}
      <table className="hidden w-full table-fixed border-collapse text-left sm:table">
        <caption className="sr-only">{t('Haftalik dars jadvali: qatorlarda vaqt, ustunlarda hafta kunlari')}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-12 pb-2">
              <span className="sr-only">{t('Vaqt')}</span>
            </th>
            {WEEK.map((d) => (
              <th key={d.value} scope="col" className="pb-2 text-center text-xs font-medium">
                <abbr
                  title={d.long}
                  className={cn(
                    'no-underline',
                    d.value === todayDow ? 'rounded-full bg-primary px-2 py-0.5 text-primary-foreground' : 'text-muted-foreground',
                  )}
                >
                  {d.short}
                </abbr>
                {d.value === todayDow && <span className="sr-only">{' '}{t('(bugun)')}</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {times.map((time) => (
            <tr key={time} className="border-t">
              <th scope="row" className="py-2 pr-2 align-top text-sm font-medium tabular-nums">{time}</th>
              {WEEK.map((d) => {
                const here = groups.filter((g) => g.schedule.time === time && g.schedule.days.includes(d.value));
                return (
                  <td key={d.value} className={cn('p-0.5 align-top', d.value === todayDow && 'bg-muted/60')}>
                    {here.map((g) => {
                      const c = course(g.courseId);
                      return (
                        <div key={g.id} className={cn('rounded-sm border-l-[3px] px-1.5 py-1.5', hue(c?.color).slot)} title={c?.title}>
                          <p className="text-[11px] leading-tight font-semibold hyphens-manual">{cellTitle(c?.title ?? '')}</p>
                          <p className="text-[11px] leading-tight tabular-nums opacity-75">{g.name}</p>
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
      <ul className="divide-y sm:hidden">
        {WEEK.map((d) => {
          const list = groups
            .filter((g) => g.schedule.days.includes(d.value))
            .sort((a, b) => a.schedule.time.localeCompare(b.schedule.time));
          return (
            <li key={d.value} className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 py-2.5">
              <span className={cn('pt-0.5 text-sm font-medium', d.value !== todayDow && 'text-muted-foreground')}>
                {d.long}
                {d.value === todayDow && <span className="block text-xs font-normal text-muted-foreground">{t('bugun')}</span>}
              </span>
              <div className="flex flex-col gap-1.5">
                {list.length ? (
                  list.map((g) => {
                    const c = course(g.courseId);
                    return (
                      <span key={g.id} className={cn('flex items-baseline gap-2 rounded-sm border-l-[3px] px-2 py-1 text-sm', hue(c?.color).slot)}>
                        <b className="tabular-nums">{g.schedule.time}</b>
                        <span className="truncate">{shortTitle(c?.title ?? '')}</span>
                      </span>
                    );
                  })
                ) : (
                  <span className="text-sm text-muted-foreground">{t('Dars yoʻq')}</span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Boʻlim sarlavhasi: H2 + qisqa izoh. */
function SectionHead({ id, title, children }: { id: string; title: string; children?: ReactNode }) {
  return (
    <div>
      <h2 id={id} className="text-3xl font-semibold tracking-tight">{title}</h2>
      {children && <p className="mt-2 max-w-[40rem] text-muted-foreground">{children}</p>}
    </div>
  );
}

/** Kurs kartasidagi bitta maʼlumot qatori: belgi, yorliq, qiymat. */
function Fact({ icon: Icon, label, children }: { icon: typeof Clock; label: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 font-medium">{children}</dd>
      </div>
    </div>
  );
}

/** Bosh sahifa: hero + haftalik jadval, kurslar, yozilish tartibi. */
export function CourseCatalog({ courses, groups, groupsLoading, onOpen, onEnroll, navigate }: Props) {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState(ALL);

  const levels = useMemo(() => [...new Set(courses.map((c) => c.level))], [courses]);
  const needle = q.trim().toLowerCase();
  const filtered = courses.filter(
    (c) => (level === ALL || c.level === level) && (c.title + c.shortDescription + c.teacher).replace(/\u00AD/g, '').toLowerCase().includes(needle),
  );
  const groupsOf = (courseId: string) => groups.filter((g) => g.courseId === courseId);
  const todayLong = weekdayName(todayDate().getDay());

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="border-b bg-muted/30">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-12 pb-14 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:py-20">
          <div>
            <Badge variant="outline" className="mb-5 h-6 px-2.5 text-muted-foreground">{t(SITE.address)}</Badge>
            <h1 className="text-4xl leading-[1.1] font-semibold tracking-tight sm:text-5xl">
              {t('CyberSecurity va kompyuter savodxonligi kurslari')}
            </h1>
            <p className="mt-5 max-w-[34rem] text-lg text-muted-foreground">
              {t('Kichik guruhlarda, haftalik aniq jadval bilan. Ariza qoldiring, administrator sizga mos guruh va vaqtni taklif qiladi.')}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" className="px-5" onClick={() => navigate('ariza')}>{t('Kursga yozilish')}</Button>
              <Button
                size="lg"
                variant="outline"
                className="px-5"
                onClick={() => document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' })}
              >
                {t('Kurslarni koʻrish')}
              </Button>
            </div>
            <p className="mt-8 text-sm text-muted-foreground">
              {groups.length
                ? t('{courses} ta yoʻnalish, {groups} ta guruh. Darslar dushanbadan shanbagacha.', { courses: courses.length, groups: groups.length })
                : t('{courses} ta yoʻnalish. Darslar dushanbadan shanbagacha.', { courses: courses.length })}
            </p>
          </div>

          <div id="jadval" className="scroll-mt-24">
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="text-lg">
                  <h2>{t('Haftalik dars jadvali')}</h2>
                </CardTitle>
                <CardDescription>{t('Bugun {day}', { day: todayLong.toLowerCase() })}</CardDescription>
              </CardHeader>
              <CardContent>
                <Timetable courses={courses} groups={groups} loading={groupsLoading} />
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* ---------- KURSLAR ---------- */}
      <section id="katalog" aria-labelledby="katalog-h" className="mx-auto max-w-6xl scroll-mt-24 px-4 pt-16 md:px-6 md:pt-20">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <SectionHead id="katalog-h" title={t('Kurslar')}>
            {t('Davomiylik, jadval va oylik narxni solishtiring. Mavzular roʻyxati kurs sahifasida.')}
          </SectionHead>
          <div className="grid w-full gap-2 sm:flex sm:w-auto">
            <div className="relative sm:w-64">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label={t('Kurs yoki oʻqituvchini qidirish')}
                placeholder={t('Kurs yoki oʻqituvchi')}
                className="pl-8"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <SimpleSelect
              ariaLabel={t('Daraja')}
              className="sm:w-48"
              value={level}
              onChange={setLevel}
              options={[{ value: ALL, label: t('Barcha darajalar') }, ...levels.map((l) => ({ value: l, label: l }))]}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty
            title={t('Kurs topilmadi')}
            description={t('Qidiruv soʻzini oʻzgartiring yoki filtrni tozalang.')}
            action={
              <Button variant="outline" size="sm" onClick={() => { setQ(''); setLevel(ALL); }}>
                {t('Filtrni tozalash')}
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-6 md:grid-cols-2">
            {filtered.map((c) => {
              const gs = groupsOf(c.id);
              return (
                <li key={c.id} className="flex">
                  <Card className="w-full">
                    <CardHeader>
                      <div className="flex gap-4">
                        <CourseIcon course={c} />
                        <div className="min-w-0">
                          <CardTitle className="text-lg">
                            <h3>
                              <button
                                type="button"
                                onClick={() => onOpen(c.id)}
                                className="rounded-sm text-left underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                              >
                                {c.title}
                              </button>
                            </h3>
                          </CardTitle>
                          <CardDescription className="mt-1">{c.shortDescription}</CardDescription>
                        </div>
                      </div>
                      <CardAction>
                        <Badge variant="secondary">{c.level}</Badge>
                      </CardAction>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <dl className="grid gap-4 sm:grid-cols-2">
                        <Fact icon={Clock} label={t('Davomiyligi')}>{c.durationMonths}{' '}{t('oy')}</Fact>
                        <Fact icon={UserRound} label={t('Ustoz')}>{c.teacher}</Fact>
                        <div className="sm:col-span-2">
                          <Fact icon={CalendarDays} label={t('Jadval')}>
                            {gs.length ? (
                              // Har bir guruh oʻz kunlari va vaqti bilan alohida qatorda
                              <ul className="space-y-0.5">
                                {gs.map((g) => (
                                  <li key={g.id}>
                                    {daysLabel(g.schedule.days)}{' '}
                                    <span className="font-normal text-muted-foreground tabular-nums">{t('soat')}{' '}{g.schedule.time}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="font-normal text-muted-foreground">{t('Guruh yigʻilmoqda')}</span>
                            )}
                          </Fact>
                        </div>
                      </dl>
                    </CardContent>
                    <CardFooter className="flex-wrap items-end justify-between gap-4 border-t lg:flex-nowrap">
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">{t('Oylik narx')}</p>
                        <PriceTag course={c} className="mt-0.5 text-lg" />
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Button variant="outline" aria-label={t('{title} haqida batafsil', { title: c.title })} onClick={() => onOpen(c.id)}>
                          {t('Batafsil')}
                        </Button>
                        <Button aria-label={t('{title} kursiga yozilish', { title: c.title })} onClick={() => onEnroll(c.id)}>
                          {t('Yozilish')}
                        </Button>
                      </div>
                    </CardFooter>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* ---------- YOZILISH TARTIBI (haqiqiy ketma-ketlik) ---------- */}
      <section aria-labelledby="tartib-h" className="mx-auto max-w-6xl px-4 pt-16 md:px-6 md:pt-20">
        <Card className="bg-muted/40 shadow-none">
          <CardContent className="grid gap-10 py-4 md:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-start">
            <div>
              <SectionHead id="tartib-h" title={t('Qanday yozilish mumkin')}>
                {t('Ariza bepul. Administrator siz qoldirgan raqamga qoʻngʻiroq qiladi.')}
              </SectionHead>
              <Button size="lg" className="mt-6 px-5" onClick={() => navigate('ariza')}>{t('Kursga yozilish')}</Button>
            </div>
            <ol className="grid gap-6 sm:grid-cols-3">
              {[
                [t('Kursni tanlang'), t('Jadval va narxni yuqoridagi roʻyxatda solishtiring.')],
                [t('Ariza qoldiring'), t('Ism va telefon raqami kifoya, hisob ochish shart emas.')],
                [t('Guruhga qoʻshiling'), t('Mos guruh va birinchi dars sanasini kelishib olasiz.')],
              ].map(([title, d], i) => (
                <li key={i}>
                  <span className="grid size-9 place-items-center rounded-full border bg-background text-sm font-semibold tabular-nums">
                    {i + 1}
                  </span>
                  <p className="mt-4 font-medium">{title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </section>
    </>
  );
}
