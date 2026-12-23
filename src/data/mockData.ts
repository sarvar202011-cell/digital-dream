import type { Application, AttendanceRecord, Course, Group, Payment, User } from '../types';
import { toISO, todayDate } from '../utils/date';

/* =====================================================================
   Boshlangʻich maʼlumotlar (mock server uchun): kurslar va administrator.
   Namuna oʻquvchilar, guruhlar, toʻlovlar va arizalar olib tashlangan —
   admin panel boʻsh holatdan boshlanadi.
   ===================================================================== */

/** Faqat mock serverda saqlanadigan foydalanuvchi (parol bilan). */
export interface UserRecord extends User {
  password: string;
}

export interface MockDB {
  version: number;
  users: UserRecord[];
  courses: Course[];
  groups: Group[];
  attendance: AttendanceRecord[];
  payments: Payment[];
  applications: Application[];
}

/** Maʼlumot tuzilmasi oʻzgarsa, raqamni oshiring — eski localStorage qayta yaratiladi. */
export const SEED_VERSION = 5;

/** Administrator kirish maʼlumotlari (login: admin). */
export const ADMIN_ACCOUNT = { login: 'admin', password: 'admin123' };

/** Markazdagi yagona ustoz — barcha kurslarni u olib boradi. */
const TEACHER = 'Asadbek Rakhimov';
const TEACHER_PHONE = '+998 94 245 72 62';

export const COURSES: Course[] = [
  {
    id: 'c1',
    title: 'CyberSecurity',
    shortDescription: 'Tarmoq xavfsizligi, zaifliklarni topish va axborotni himoya qilish.',
    description:
      'Kompyuter tarmoqlari qanday ishlashidan boshlab hujum turlari, zaifliklarni aniqlash va tizimlarni himoyalashgacha. Har mavzu laboratoriya mashgʻuloti bilan mustahkamlanadi, kurs oxirida amaliy loyiha topshiriladi.',
    level: 'Boshlangʻich',
    durationMonths: 6,
    scheduleText: 'Haftasiga 3 marta, 2 soatdan',
    teacher: TEACHER,
    teacherPhone: TEACHER_PHONE,
    monthlyPrice: 500_000,
    oldPrice: 700_000,
    topics: [
      'Kompyuter tarmoqlari asoslari',
      'Linux va buyruqlar qatori',
      'Hujum turlari va ijtimoiy muhandislik',
      'Veb-ilovalar zaifliklari (OWASP Top 10)',
      'Kriptografiya asoslari',
      'Himoya vositalari va amaliy loyiha',
    ],
    color: '#2f49d1',
  },
  {
    id: 'c2',
    title: 'Kompyuter savodxonligi',
    shortDescription: 'Windows, Word, Excel, internet va xavfsiz ishlash — noldan.',
    description:
      'Kompyuter bilan ishlashni noldan oʻrganasiz: fayl va papkalar, matn va jadvallar, taqdimotlar, internet va elektron pochta. Darslar amaliy, har bir oʻquvchi oʻz kompyuterida ishlaydi.',
    level: 'Noldan',
    durationMonths: 3,
    scheduleText: 'Haftasiga 3 marta, 1,5 soatdan',
    teacher: TEACHER,
    teacherPhone: TEACHER_PHONE,
    monthlyPrice: 300_000,
    topics: [
      'Kompyuter tuzilishi va Windows',
      'Fayllar va papkalar bilan ishlash',
      'Microsoft Word',
      'Microsoft Excel',
      'PowerPoint taqdimotlari',
      'Internet, elektron pochta va xavfsizlik',
    ],
    color: '#0b7a5c',
  },
];

/** Boshlangʻich baza: faqat kurslar va administrator. Oʻquvchi, guruh, toʻlov va arizalar ish jarayonida qoʻshiladi. */
export function createSeed(): MockDB {
  const users: UserRecord[] = [
    {
      id: 'u_admin',
      fullName: 'Administrator',
      phone: TEACHER_PHONE,
      email: 'admin@digitaldream.uz',
      role: 'admin',
      createdAt: toISO(todayDate()),
      password: ADMIN_ACCOUNT.password,
    },
  ];
  return { version: SEED_VERSION, users, courses: COURSES, groups: [], attendance: [], payments: [], applications: [] };
}
