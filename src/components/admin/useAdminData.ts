import { useMemo } from 'react';
import { useApi } from '../../hooks/useApi';
import { api } from '../../services/api';
import type { Course, Group, User } from '../../types';
import { t } from '@/i18n';

export interface AdminData {
  students: User[];
  groups: Group[];
  courses: Course[];
}

/** Admin boʻlimlarida koʻp ishlatiladigan maʼlumotlar: oʻquvchilar, guruhlar, kurslar. */
export function useAdminData() {
  const res = useApi<AdminData>(async () => {
    const [students, groups, courses] = await Promise.all([api.students.list(), api.groups.list(), api.courses.list()]);
    return { students, groups, courses };
  });

  // Tez qidirish uchun lugʻatlar
  const lookup = useMemo(() => {
    const d = res.data;
    const student = new Map(d?.students.map((s) => [s.id, s]));
    const group = new Map(d?.groups.map((g) => [g.id, g]));
    const course = new Map(d?.courses.map((c) => [c.id, c]));
    return {
      studentName: (id: string) => student.get(id)?.fullName ?? t('Oʻchirilgan oʻquvchi'),
      groupName: (id: string) => group.get(id)?.name ?? '—',
      course: (id: string) => course.get(id),
      groupsOf: (studentId: string) => d?.groups.filter((g) => g.studentIds.includes(studentId)) ?? [],
    };
  }, [res.data]);

  return { ...res, lookup };
}
