import { BookOpen, CodeXml, Languages, Monitor, Palette, ShieldCheck, Sigma, SquareTerminal, type LucideIcon } from 'lucide-react';
import type { Course } from '../types';
import { cn } from '../utils/format';
import { hue } from './common';

/** Kurs nomiga qarab mos belgi (lucide ikonkasi) tanlanadi. */
const ICONS: Array<{ match: RegExp; icon: LucideIcon }> = [
  { match: /cyber|kiber|xavfsiz|security|кибер|безопас/i, icon: ShieldCheck },
  { match: /kompyuter|komputer|savodxon|computer|компьют|грамот/i, icon: Monitor },
  { match: /frontend|veb|web|react|java/i, icon: CodeXml },
  { match: /python|backend|dastur/i, icon: SquareTerminal },
  { match: /ingliz|rus|til|ielts|english/i, icon: Languages },
  { match: /matem|math|fizika/i, icon: Sigma },
  { match: /dizayn|design|grafik/i, icon: Palette },
];

export const courseIconOf = (title: string): LucideIcon => ICONS.find((i) => i.match.test(title.replace(/\u00AD/g, '')))?.icon ?? BookOpen;

/** Kurs belgisi: kurs rangidagi yumshoq fon ustida chiziqli ikonka. */
export function CourseIcon({ course, size = 'md' }: { course: Pick<Course, 'title' | 'color'>; size?: 'sm' | 'md' }) {
  const Icon = courseIconOf(course.title);
  return (
    <span
      aria-hidden
      className={cn('grid shrink-0 place-items-center rounded-lg ring-1 ring-inset', hue(course.color).tile, size === 'md' ? 'size-11' : 'size-9')}
    >
      <Icon className={size === 'md' ? 'size-5' : 'size-4'} strokeWidth={1.9} />
    </span>
  );
}
