import type { Course, Group } from '../../types';
import { daysLabel } from '../../utils/date';
import { money } from '../../utils/format';
import { CourseIcon } from '../CourseIcon';
import { Button, Modal } from '../ui';

interface Props {
  course: Course | null;
  groups: Group[];
  onClose: () => void;
  onEnroll: (courseId: string) => void;
}

/** Kurs haqida batafsil maʼlumot (modal oynada). */
export function CourseDetail({ course, groups, onClose, onEnroll }: Props) {
  return (
    <Modal open={!!course} title={course?.title ?? ''} onClose={onClose} wide>
      {course && (
        <div>
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-[12px] text-white" style={{ background: course.color }}>
              <CourseIcon course={course} className="size-6" />
            </span>
            <p className="max-w-[60ch] text-[16px] leading-relaxed">{course.description}</p>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-[12px] border border-line bg-line sm:grid-cols-4">
            {[
              ['Davomiyligi', `${course.durationMonths} oy`],
              ['Darslar', course.scheduleText],
              ['Ustoz', course.teacher],
              ['Oylik narx', money(course.monthlyPrice)],
            ].map(([k, v]) => (
              <div key={k} className="bg-card p-4">
                <dt className="text-[13px] text-muted">{k}</dt>
                <dd className="mt-1 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-7 font-display text-lg font-semibold">Oʻquv dasturi</h3>
          <ol className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {course.topics.map((t, i) => (
              <li key={t} className="flex gap-3 border-b border-line py-2.5 text-[15px]">
                <span className="w-5 shrink-0 text-right font-display font-semibold text-brand-700 num">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>

          <h3 className="mt-7 font-display text-lg font-semibold">Guruhlar</h3>
          {groups.length ? (
            <ul className="mt-3 divide-y divide-line rounded-[12px] border border-line">
              {groups.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-[15px]">
                  <span className="font-semibold num">{g.name}</span>
                  <span>{daysLabel(g.schedule.days)}, soat <b className="num">{g.schedule.time}</b></span>
                  <span className="text-sm text-muted">{g.studentIds.length} oʻquvchi</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-muted">Yangi guruh arizalar yigʻilgach ochiladi.</p>
          )}

          <div className="mt-7 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Yopish</Button>
            <Button variant="highlight" onClick={() => onEnroll(course.id)}>Shu kursga yozilish</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
