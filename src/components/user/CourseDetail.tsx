import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { HStack } from '@astryxdesign/core/HStack';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Text } from '@astryxdesign/core/Text';
import { useRef } from 'react';
import type { Course, Group } from '../../types';
import { daysLabel } from '../../utils/date';
import { CourseIcon } from '../CourseIcon';
import { FormDialog, PriceTag, TeacherContact } from '../ui';

interface Props {
  course: Course | null;
  groups: Group[];
  onClose: () => void;
  onEnroll: (courseId: string) => void;
}

/** Kurs haqida batafsil maʼlumot (Astryx Dialog). */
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
      width={720}
      footer={
        <HStack gap={2} hAlign="end">
          <Button label="Yopish" onClick={onClose} />
          {shown && <Button label="Shu kursga yozilish" variant="primary" onClick={() => onEnroll(shown.course.id)} />}
        </HStack>
      }
    >
      {shown && (
        <div>
          <div className="flex items-start gap-4">
            <CourseIcon course={shown.course} />
            <p className="max-w-[60ch] text-base leading-relaxed text-primary">{shown.course.description}</p>
          </div>

          <div className="mt-6 rounded-lg border border-border p-4">
            <MetadataList columns="multi">
              <MetadataListItem label="Davomiyligi">{shown.course.durationMonths} oy</MetadataListItem>
              <MetadataListItem label="Darslar">{shown.course.scheduleText}</MetadataListItem>
              <MetadataListItem label="Ustoz">
                <TeacherContact name={shown.course.teacher} phone={shown.course.teacherPhone} />
              </MetadataListItem>
              <MetadataListItem label="Oylik narx">
                <PriceTag course={shown.course} />
              </MetadataListItem>
            </MetadataList>
          </div>

          <div className="mt-7">
            <Heading level={3}>Oʻquv dasturi</Heading>
          </div>
          <ol className="mt-3 grid gap-x-8 sm:grid-cols-2">
            {shown.course.topics.map((t, i) => (
              <li key={t} className="flex gap-3 border-b border-border py-2.5 text-sm text-primary">
                <span className="w-5 shrink-0 text-right font-semibold text-secondary tabular-nums">{i + 1}</span>
                {t}
              </li>
            ))}
          </ol>

          <div className="mt-7">
            <Heading level={3}>Guruhlar</Heading>
          </div>
          {shown.groups.length ? (
            <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
              {shown.groups.map((g) => (
                <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm text-primary">
                  <span className="font-semibold tabular-nums">{g.name}</span>
                  <span>
                    {daysLabel(g.schedule.days)}, soat <b className="tabular-nums">{g.schedule.time}</b>
                  </span>
                  <span className="text-secondary">{g.studentIds.length} oʻquvchi</span>
                </li>
              ))}
            </ul>
          ) : (
            <Text as="p" color="secondary" display="block">
              <span className="mt-2 block">Yangi guruh arizalar yigʻilgach ochiladi.</span>
            </Text>
          )}
        </div>
      )}
    </FormDialog>
  );
}
