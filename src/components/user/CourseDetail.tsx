import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import type { Course, Group } from '../../types';
import { daysLabel } from '../../utils/date';
import { CourseIcon } from '../CourseIcon';
import { FormDialog, PriceTag, TeacherContact } from '../common';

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
      subtitle={shown ? `${shown.course.level}, ${shown.course.durationMonths} oy` : undefined}
      onClose={onClose}
      wide
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Yopish</Button>
          {shown && <Button onClick={() => onEnroll(shown.course.id)}>Shu kursga yozilish</Button>}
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
              <dt className="text-xs text-muted-foreground">Davomiyligi</dt>
              <dd className="mt-0.5 font-medium">{shown.course.durationMonths} oy</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Darslar</dt>
              <dd className="mt-0.5 font-medium">{shown.course.scheduleText}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Ustoz</dt>
              <dd className="mt-0.5"><TeacherContact name={shown.course.teacher} phone={shown.course.teacherPhone} /></dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Oylik narx</dt>
              <dd className="mt-0.5"><PriceTag course={shown.course} /></dd>
            </div>
          </dl>

          <h3 className="mt-7 font-semibold">Oʻquv dasturi</h3>
          <ol className="mt-2 grid gap-x-8 sm:grid-cols-2">
            {shown.course.topics.map((t, i) => (
              <li key={t} className="flex gap-3 border-b py-2.5 text-sm">
                <span className="w-5 shrink-0 text-right font-medium text-muted-foreground tabular-nums">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>

          <h3 className="mt-7 font-semibold">Guruhlar</h3>
          {shown.groups.length ? (
            <ul className="mt-3 divide-y rounded-lg border">
              {shown.groups.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
                  <span className="font-semibold tabular-nums">{g.name}</span>
                  <span>
                    {daysLabel(g.schedule.days)}, soat <b className="tabular-nums">{g.schedule.time}</b>
                  </span>
                  <span className="text-muted-foreground">{g.studentIds.length} oʻquvchi</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted-foreground">Yangi guruh arizalar yigʻilgach ochiladi.</p>
          )}
        </div>
      )}
    </FormDialog>
  );
}
