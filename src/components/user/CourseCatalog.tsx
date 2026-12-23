import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Selector } from '@astryxdesign/core/Selector';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Route } from '../../hooks/useHashRoute';
import type { Course, Group } from '../../types';
import { daysLabel, todayDate, WEEKDAYS } from '../../utils/date';
import { cn } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { Empty, hueOf, hueStyle, PriceTag } from '../ui';

interface Props {
  courses: Course[];
  groups: Group[];
  onOpen: (courseId: string) => void;
  onEnroll: (courseId: string) => void;
  navigate: (r: Route) => void;
}

const initials = (name: string) => name.split(' ').map((p) => p[0]).slice(0, 2).join('');
/** Jadval katagi uchun qisqa nom: qavs ichidagi qism olib tashlanadi. */
const shortTitle = (t: string) => t.replace(/\s*\(.*\)/, '');

const WEEK = WEEKDAYS.slice(0, 6); // Du–Sh
const ALL = 'all';

/* ---------- Haftalik jadval: qatorlar — vaqt, ustunlar — kunlar ---------- */
function Timetable({ courses, groups }: { courses: Course[]; groups: Group[] }) {
  const todayDow = todayDate().getDay();
  const times = [...new Set(groups.map((g) => g.schedule.time))].sort();
  const course = (id: string) => courses.find((c) => c.id === id);

  if (!groups.length) return <Text color="secondary">Jadval tez orada eʼlon qilinadi.</Text>;

  return (
    <>
      {/* Planshet va kompyuter: toʻliq jadval */}
      <table className="hidden w-full table-fixed border-collapse text-left sm:table">
        <caption className="sr-only">Haftalik dars jadvali: qatorlarda vaqt, ustunlarda hafta kunlari</caption>
        <thead>
          <tr>
            <th scope="col" className="w-12 pb-2">
              <span className="sr-only">Vaqt</span>
            </th>
            {WEEK.map((d) => (
              <th key={d.value} scope="col" className="pb-2 text-center text-xs font-semibold">
                <abbr
                  title={d.long}
                  className={cn('no-underline', d.value === todayDow ? 'rounded-full bg-accent-bg px-2 py-0.5 text-on-accent' : 'text-secondary')}
                >
                  {d.short}
                </abbr>
                {d.value === todayDow && <span className="sr-only"> (bugun)</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {times.map((time) => (
            <tr key={time} className="border-t border-border">
              <th scope="row" className="py-2 pr-2 align-top text-sm font-semibold tabular-nums">{time}</th>
              {WEEK.map((d) => {
                const here = groups.filter((g) => g.schedule.time === time && g.schedule.days.includes(d.value));
                return (
                  <td key={d.value} className={cn('p-0.5 align-top', d.value === todayDow && 'bg-muted')}>
                    {here.map((g) => {
                      const c = course(g.courseId);
                      return (
                        <div key={g.id} className="slot rounded-sm px-1.5 py-1.5" style={hueStyle(hueOf(c?.color))}>
                          <p className="text-xs leading-tight font-semibold break-words text-primary">{shortTitle(c?.title ?? '')}</p>
                          <p className="text-xs leading-tight text-secondary tabular-nums">{g.name}</p>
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
      <ul className="divide-y divide-border sm:hidden">
        {WEEK.map((d) => {
          const list = groups
            .filter((g) => g.schedule.days.includes(d.value))
            .sort((a, b) => a.schedule.time.localeCompare(b.schedule.time));
          return (
            <li key={d.value} className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 py-2.5">
              <span className={cn('pt-0.5 text-sm font-semibold', d.value === todayDow ? 'text-primary' : 'text-secondary')}>
                {d.long}
                {d.value === todayDow && <span className="block text-xs font-medium text-accent">bugun</span>}
              </span>
              <div className="flex flex-col gap-1.5">
                {list.length ? (
                  list.map((g) => {
                    const c = course(g.courseId);
                    return (
                      <span key={g.id} className="slot flex items-baseline gap-2 rounded-sm px-2 py-1 text-sm" style={hueStyle(hueOf(c?.color))}>
                        <b className="tabular-nums">{g.schedule.time}</b>
                        <span className="truncate">{shortTitle(c?.title ?? '')}</span>
                      </span>
                    );
                  })
                ) : (
                  <span className="text-sm text-secondary">Dars yoʻq</span>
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
function SectionHead({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div>
      <Heading level={2} type="display-3" id={id}>{title}</Heading>
      {children && (
        <Text as="p" color="secondary" display="block">
          <span className="mt-2 block max-w-[40rem]">{children}</span>
        </Text>
      )}
    </div>
  );
}

/** Bosh sahifa: hero + haftalik jadval, kurslar roʻyxati, ustozlar, yozilish tartibi. */
export function CourseCatalog({ courses, groups, onOpen, onEnroll, navigate }: Props) {
  const [q, setQ] = useState('');
  const [level, setLevel] = useState(ALL);

  const levels = useMemo(() => [...new Set(courses.map((c) => c.level))], [courses]);
  const needle = q.trim().toLowerCase();
  const filtered = courses.filter(
    (c) => (level === ALL || c.level === level) && (c.title + c.shortDescription + c.teacher).toLowerCase().includes(needle),
  );
  const groupsOf = (courseId: string) => groups.filter((g) => g.courseId === courseId);
  const teachers = [...new Set(courses.map((c) => c.teacher))].map((name) => ({ name, courses: courses.filter((c) => c.teacher === name) }));

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="border-b border-border bg-body">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-4 pt-12 pb-14 md:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:py-20">
          <div>
            <Heading level={1} type="display-1">CyberSecurity va kompyuter savodxonligi kurslari</Heading>
            <Text as="p" type="large" color="secondary" display="block">
              <span className="mt-5 block max-w-[34rem]">
                Kichik guruhlarda, haftalik aniq jadval bilan. Ariza qoldiring, administrator sizga mos guruh va vaqtni taklif qiladi.
              </span>
            </Text>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button label="Kursga yozilish" variant="primary" size="lg" onClick={() => navigate('ariza')} />
              <Button
                label="Kurslarni koʻrish"
                variant="secondary"
                size="lg"
                onClick={() => document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' })}
              />
            </div>
            <Text as="p" color="secondary" display="block">
              <span className="mt-8 block">
                {courses.length} ta yoʻnalish, {groups.length} ta guruh. Darslar dushanbadan shanbagacha.
              </span>
            </Text>
          </div>

          <div id="jadval" className="scroll-mt-24">
            <Card padding={5} elevation="med">
              <div className="mb-3">
                <Heading level={2}>Haftalik dars jadvali</Heading>
              </div>
              <Timetable courses={courses} groups={groups} />
            </Card>
          </div>
        </div>
      </section>

      {/* ---------- KURSLAR ---------- */}
      <section id="katalog" aria-labelledby="katalog-h" className="mx-auto max-w-[1200px] scroll-mt-24 px-4 pt-16 md:px-6 md:pt-20">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <SectionHead id="katalog-h" title="Kurslar">
            Davomiylik, jadval va oylik narxni solishtiring. Mavzular roʻyxati kurs sahifasida.
          </SectionHead>
          <div className="grid w-full gap-2 sm:flex sm:w-auto sm:items-end">
            <div className="sm:w-64">
              <TextInput
                type="search"
                label="Kurs yoki oʻqituvchini qidirish"
                isLabelHidden
                placeholder="Kurs yoki oʻqituvchi"
                startIcon={Search}
                hasClear
                value={q}
                onChange={(v) => setQ(v)}
              />
            </div>
            <div className="sm:w-52">
              <Selector
                label="Daraja"
                isLabelHidden
                value={level}
                onChange={setLevel}
                options={[{ value: ALL, label: 'Barcha darajalar' }, ...levels.map((l) => ({ value: l, label: l }))]}
              />
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <Empty
            title="Kurs topilmadi"
            description="Qidiruv soʻzini oʻzgartiring yoki filtrni tozalang."
            action={<Button label="Filtrni tozalash" size="sm" onClick={() => { setQ(''); setLevel(ALL); }} />}
          />
        ) : (
          <Card padding={0}>
            {/* Ustun sarlavhalari (faqat keng ekranda, koʻrinish uchun) */}
            <div
              aria-hidden
              className="hidden grid-cols-[minmax(0,1fr)_110px_170px_190px_220px] gap-6 border-b border-border px-6 py-3 text-xs font-medium text-secondary lg:grid"
            >
              <span>Kurs</span>
              <span>Davomiyligi</span>
              <span>Jadval</span>
              <span>Oylik narx</span>
              <span />
            </div>
            <ul className="divide-y divide-border">
              {filtered.map((c) => {
                const gs = groupsOf(c.id);
                return (
                  <li key={c.id} className="grid gap-4 px-4 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_110px_170px_190px_220px] lg:items-center lg:gap-6">
                    <div className="flex gap-4">
                      <CourseIcon course={c} />
                      <div className="min-w-0">
                        <h3 className="font-heading text-lg leading-snug font-semibold">
                          <button
                            type="button"
                            onClick={() => onOpen(c.id)}
                            className="text-left text-primary hover:underline hover:underline-offset-4"
                          >
                            {c.title}
                          </button>
                        </h3>
                        <p className="mt-1 max-w-[46ch] text-sm text-secondary">{c.shortDescription}</p>
                        <p className="mt-1.5 text-sm text-primary">
                          <span className="text-secondary">Ustoz:</span> {c.teacher}
                          <span className="text-secondary">, daraja:</span> {c.level.toLowerCase()}
                        </p>
                      </div>
                    </div>

                    <dl className="grid grid-cols-3 gap-3 rounded-md bg-muted p-3 text-sm lg:contents">
                      <div>
                        <dt className="text-xs text-secondary lg:sr-only">Davomiyligi</dt>
                        <dd className="font-semibold">{c.durationMonths} oy</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-secondary lg:sr-only">Jadval</dt>
                        <dd>
                          {gs.length ? (
                            // Har bir guruh oʻz kunlari va vaqti bilan alohida qatorda
                            <ul className="space-y-0.5">
                              {gs.map((g) => (
                                <li key={g.id}>
                                  <span className="font-semibold">{daysLabel(g.schedule.days)}</span>{' '}
                                  <span className="text-secondary tabular-nums">{g.schedule.time}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-secondary">Guruh yigʻilmoqda</span>
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-secondary lg:sr-only">Oylik narx</dt>
                        <dd className="lg:text-base"><PriceTag course={c} /></dd>
                      </div>
                    </dl>

                    <div className="grid grid-cols-2 gap-2">
                      <Button label="Batafsil" aria-label={`${c.title} haqida batafsil`} onClick={() => onOpen(c.id)} />
                      <Button label="Yozilish" variant="primary" aria-label={`${c.title} kursiga yozilish`} onClick={() => onEnroll(c.id)} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>

      {/* ---------- USTOZ(LAR): har bir ustoz bir marta, olib boradigan kurslari bilan ---------- */}
      <section id="ustozlar" aria-labelledby="ustozlar-h" className="mx-auto max-w-[1200px] scroll-mt-24 px-4 pt-16 md:px-6 md:pt-20">
        <SectionHead id="ustozlar-h" title={teachers.length === 1 ? 'Ustoz' : 'Ustozlar'}>
          {teachers.length === 1 ? 'Barcha kurslarni bitta ustoz olib boradi.' : 'Har bir kursni bitta ustoz olib boradi.'}
        </SectionHead>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teachers.map((t) => (
            <li key={t.name}>
              <Card padding={4}>
                <div className="flex items-center gap-4">
                  <span
                    aria-hidden
                    className="hue-tile grid size-12 shrink-0 place-items-center rounded-full text-base font-semibold"
                    style={hueStyle(hueOf(t.courses[0]?.color))}
                  >
                    {initials(t.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold text-primary">{t.name}</p>
                    <p className="text-sm text-secondary">{t.courses.map((c) => c.title).join(', ')}</p>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- YOZILISH TARTIBI (haqiqiy ketma-ketlik) ---------- */}
      <section aria-labelledby="tartib-h" className="mx-auto max-w-[1200px] px-4 pt-16 md:px-6 md:pt-20">
        <Card variant="muted" padding={8}>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-start">
            <div>
              <SectionHead id="tartib-h" title="Qanday yozilish mumkin">
                Ariza bepul. Administrator siz qoldirgan raqamga qoʻngʻiroq qiladi.
              </SectionHead>
              <div className="mt-6">
                <Button label="Kursga yozilish" variant="primary" size="lg" onClick={() => navigate('ariza')} />
              </div>
            </div>
            <ol className="grid gap-6 sm:grid-cols-3">
              {[
                ['Kursni tanlang', 'Jadval va narxni yuqoridagi roʻyxatda solishtiring.'],
                ['Ariza qoldiring', 'Ism va telefon raqami kifoya, hisob ochish shart emas.'],
                ['Guruhga qoʻshiling', 'Mos guruh va birinchi dars sanasini kelishib olasiz.'],
              ].map(([t, d], i) => (
                <li key={t}>
                  <span className="grid size-10 place-items-center rounded-full border border-border-strong bg-card text-base font-semibold text-primary tabular-nums">
                    {i + 1}
                  </span>
                  <p className="mt-4 font-semibold text-primary">{t}</p>
                  <p className="mt-1 text-sm text-secondary">{d}</p>
                </li>
              ))}
            </ol>
          </div>
        </Card>
      </section>
    </>
  );
}
