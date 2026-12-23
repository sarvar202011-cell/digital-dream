import type { Course, Group } from '../../types';
import { daysLabel } from '../../utils/date';
import { money } from '../../utils/format';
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
          <p className="text-[16px] leading-relaxed text-slate-700">{course.description}</p>

          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-4">
            {[
              ['Davomiyligi', `${course.durationMonths} oy`],
              ['Dars jadvali', course.scheduleText],
              ['Oʻqituvchi', course.teacher],
              ['Oylik narxi', money(course.monthlyPrice)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[13px] text-slate-500">{k}</dt>
                <dd className="mt-0.5 font-semibold">{v}</dd>
              </div>
            ))}
          </dl>

          <h3 className="mt-6 font-semibold">Oʻrganiladigan mavzular</h3>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2">
            {course.topics.map((t, i) => (
              <li key={t} className="flex gap-3 rounded-xl border border-slate-200 px-3 py-2.5 text-[15px]">
                <span className="grid size-6 shrink-0 place-items-center rounded-full text-[13px] font-bold text-white" style={{ background: course.color }}>{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>

          <h3 className="mt-6 font-semibold">Guruhlar</h3>
          {groups.length ? (
            <ul className="mt-3 space-y-2">
              {groups.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-[15px]">
                  <span className="font-semibold">{g.name}</span>
                  <span className="text-slate-600">{daysLabel(g.schedule.days)} · {g.schedule.time}</span>
                  <span className="text-sm text-slate-500">{g.studentIds.length} oʻquvchi</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-slate-500">Yangi guruh ariza toʻplangach ochiladi.</p>
          )}

          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Yopish</Button>
            <Button onClick={() => onEnroll(course.id)}>Kursga yozilish</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
