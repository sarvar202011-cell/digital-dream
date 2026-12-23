import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useApi } from '../../hooks/useApi';
import type { Route } from '../../hooks/useHashRoute';
import { api } from '../../services/api';
import { AuthPage } from '../auth/AuthPage';
import { ErrorBox } from '../common';
import { Cabinet } from './Cabinet';
import { CourseCatalog } from './CourseCatalog';
import { CourseDetail } from './CourseDetail';
import { EnrollForm } from './EnrollForm';
import { CatalogSkeleton, EnrollSkeleton } from '../skeletons';

interface Props {
  route: Route;
  navigate: (r: Route) => void;
}

/**
 * USER PANELI — oʻquvchilar va tashrif buyuruvchilar uchun:
 *  • #kurslar — kurslar katalogi va batafsil maʼlumot
 *  • #ariza   — kursga yozilish arizasi
 *  • #kabinet — shaxsiy kabinet (kirgandan keyin)
 */
export function UserPanel({ route, navigate }: Props) {
  const { session } = useAuth();
  const courses = useApi(() => api.courses.list());
  const groups = useApi(() => api.groups.list());
  const [detailId, setDetailId] = useState<string | null>(null);
  const [enrollCourseId, setEnrollCourseId] = useState('');

  const enroll = (courseId: string) => {
    setDetailId(null);
    setEnrollCourseId(courseId);
    navigate('ariza');
  };

  if (route === 'kabinet') {
    if (session?.user.role !== 'student') return <AuthPage navigate={navigate} redirectTo="kabinet" forRole="student" />;
    return <Cabinet studentId={session.user.id} navigate={navigate} />;
  }

  if (courses.error) return <div className="mx-auto max-w-6xl p-6"><ErrorBox message={courses.error} onRetry={courses.reload} /></div>;
  if (!courses.data) return route === 'ariza' ? <EnrollSkeleton /> : <CatalogSkeleton />;

  const detail = courses.data.find((c) => c.id === detailId) ?? null;

  return (
    <>
      {route === 'ariza' ? (
        <EnrollForm courses={courses.data} initialCourseId={enrollCourseId} navigate={navigate} />
      ) : (
        <CourseCatalog
          courses={courses.data}
          groups={groups.data ?? []}
          groupsLoading={groups.loading && !groups.data}
          onOpen={setDetailId}
          onEnroll={enroll}
          navigate={navigate}
        />
      )}
      <CourseDetail
        course={detail}
        groups={(groups.data ?? []).filter((g) => g.courseId === detailId)}
        onClose={() => setDetailId(null)}
        onEnroll={enroll}
      />
    </>
  );
}
