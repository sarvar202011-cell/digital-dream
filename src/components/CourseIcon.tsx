import { BookOpen, CodeXml, Languages, Monitor, Palette, ShieldCheck, Sigma, SquareTerminal, type LucideIcon } from 'lucide-react';
import type { Course } from '../types';
import { cn } from '../utils/format';
import { hueOf, hueStyle } from './ui';

/** Kurs nomiga qarab mos belgi (lucide ikonkasi) tanlanadi. */
const ICONS: Array<{ match: RegExp; icon: LucideIcon }> = [
  { match: /cyber|kiber|xavfsiz|security/i, icon: ShieldCheck },
  { match: /kompyuter|komputer|savodxon|computer/i, icon: Monitor },
  { match: /frontend|veb|web|react|java/i, icon: CodeXml },
  { match: /python|backend|dastur/i, icon: SquareTerminal },
  { match: /ingliz|rus|til|ielts|english/i, icon: Languages },
  { match: /matem|math|fizika/i, icon: Sigma },
  { match: /dizayn|design|grafik/i, icon: Palette },
];

export const courseIconOf = (title: string): LucideIcon => ICONS.find((i) => i.match.test(title))?.icon ?? BookOpen;

/** Kurs belgisi: Astryx tusidagi yumshoq fon ustida chiziqli ikonka (kunduzgi va tungi rejimda mos). */
export function CourseIcon({ course, size = 'md' }: { course: Pick<Course, 'title' | 'color'>; size?: 'sm' | 'md' }) {
  const Icon = courseIconOf(course.title);
  return (
    <span
      aria-hidden
      className={cn('hue-tile grid shrink-0 place-items-center rounded-md', size === 'md' ? 'size-12' : 'size-10')}
      style={hueStyle(hueOf(course.color))}
    >
      <Icon className={size === 'md' ? 'size-6' : 'size-5'} strokeWidth={1.8} />
    </span>
  );
}
