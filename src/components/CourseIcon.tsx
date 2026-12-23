import type { Course } from '../types';

/** Kurs nomiga qarab mos belgi (ikonka) tanlanadi. */
const ICONS: Array<{ match: RegExp; path: string }> = [
  { match: /frontend|veb|web|react|java/i, path: 'm8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14' },
  { match: /python|backend|dastur/i, path: 'M4 5h16v14H4zM7.5 9.5 10 12l-2.5 2.5M12.5 15H16' },
  { match: /ingliz|rus|til|ielts|english/i, path: 'M4 5h10v7H8.5L5 15v-3H4zM14 9h6v7h-1v3l-3-3h-5v-1.5' },
  { match: /matem|math|fizika/i, path: 'M4 7h16M9 7v12M15 7v9a3 3 0 0 0 3 3' },
  { match: /dizayn|design|grafik/i, path: 'M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-1.9 0-1-.9-1.4-.9-2.4 0-.9.8-1.7 1.9-1.7h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11.5h.01M9.5 7.5h.01M14.5 7.5h.01' },
];
const BOOK = 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5zM5 19.5A1.5 1.5 0 0 0 6.5 21H19';

export function CourseIcon({ course, className = 'size-7' }: { course: Pick<Course, 'title'>; className?: string }) {
  const path = ICONS.find((i) => i.match.test(course.title))?.path ?? BOOK;
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={path} />
    </svg>
  );
}
