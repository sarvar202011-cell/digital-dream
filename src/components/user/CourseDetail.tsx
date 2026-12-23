import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import type { Course, Group } from '../../types';
import { daysLabel } from '../../utils/date';
import { CourseIcon } from '../CourseIcon';
import { FormDialog, PriceTag, TeacherContact } from '../common';
import { t } from '@/i18n';

interface Props {
  course: Course | null;
  groups: Group[];
  onClose: () => void;
  onEnroll: (courseId: string) => void;
}

/** Kurs haqida batafsil maʼlumot (shadcn Dialog). */
export function CourseDetail({ course, groups, onClose, onEnroll }: Props) {
  // Yopilish animatsiyasi paytida mazmun yoʻqolmasligi uchun oxirgi kurs saqlanadi
  const last = useRef<{ course: Course; groups: Group[] } | null>(null);
  if (course) last.current = { course, groups };
  const shown = last.current;

  return (
    <FormDialog
      open={!!course}
      title={shown?.course.title ?? ''}
      subtitle={shown ? t('{level}, {n} oy', { level: shown.course.level, n: shown.course.durationMonths }) : undefined}
      onClose={onClose}
      wide
      footer={
        <>
          <Button variant="outline" onClick={onClose}>{t('Yopish')}</Button>
          {shown && <Button onClick={() => onEnroll(shown.course.id)}>{t('Shu kursga yozilish')}</Button>}
        </>
      }
    >
      {shown && (
        <div>
          <div className="flex items-start gap-4">
            <CourseIcon course={shown.course} />
            <p className="max-w-[60ch] text-base leading-relaxed">{shown.course.description}</p>
          </div>

          <dl className="mt-6 grid gap-4 rounded-lg border p-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">{t('Davomiyligi')}</dt>
              <dd className="mt-0.5 font-medium">{shown.course.durationMonths}{' '}{t('oy')}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('Darslar')}</dt>
              <dd className="mt-0.5 font-medium">{shown.course.scheduleText}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('Ustoz')}</dt>
              <dd className="mt-0.5"><TeacherContact name={shown.course.teacher} phone={shown.course.teacherPhone} /></dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('Oylik narx')}</dt>
              <dd className="mt-0.5"><PriceTag course={shown.course} /></dd>
            </div>
          </dl>

          <h3 className="mt-7 font-semibold">{t('Oʻquv dasturi')}</h3>
          <ol className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {shown.course.topics.map((topic, i) => (
              <li key={topic} className="flex gap-3 border-b py-2.5 text-sm">
                <span className="w-5 shrink-0 text-right font-medium text-muted-foreground tabular-nums">{i + 1}</span>
                {topic}
              </li>
            ))}
          </ol>

          <h3 className="mt-7 font-semibold">{t('Guruhlar')}</h3>
          {shown.groups.length ? (
            <ul className="mt-3 divide-y rounded-lg border">
              {shown.groups.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
                  <span className="font-semibold tabular-nums">{g.name}</span>
                  <span>
                    {daysLabel(g.schedule.days)}, {t('soat')}{' '}<b className="tabular-nums">{g.schedule.time}</b>
                  </span>
                  <span className="text-muted-foreground">{t('{n} oʻquvchi', { n: g.studentIds.length })}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted-foreground">{t('Yangi guruh arizalar yigʻilgach ochiladi.')}</p>
          )}
        </div>
      )}
    </FormDialog>
  );
}
