import type { Application, AttendanceRecord, Course, Group, Payment, User, WeekDay } from '../types';
import { addDays, addMonths, parseISO, toISO, todayDate } from '../utils/date';

/* =====================================================================
   Namuna (mock) maʼlumotlar.
   Sanalar bugungi kunga nisbatan hisoblanadi — statistika va diagramma
   har doim "jonli" koʻrinadi. Ismlar va raqamlar toʻqima.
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
export const SEED_VERSION = 2;

/** Namuna kirish maʼlumotlari (login sahifasida koʻrsatiladi). */
export const DEMO_ACCOUNTS = {
  admin: { login: 'admin', password: 'admin123' },
  student: { login: '+998 90 123 45 67', password: '1234' },
};

const COURSES: Course[] = [
  {
    id: 'c1',
    title: 'Frontend dasturlash',
    shortDescription: 'HTML, CSS, JavaScript va React bilan zamonaviy veb-saytlar.',
    description:
      'Noldan boshlab interaktiv veb-ilovalar yaratishni oʻrganasiz. Har modul oxirida haqiqiy loyiha qilinadi, kurs yakunida esa portfolio uchun toʻliq sayt tayyor boʻladi.',
    level: 'Boshlangʻich',
    durationMonths: 6,
    scheduleText: 'Haftasiga 3 marta, 2 soatdan',
    teacher: 'Jasur Karimov',
    monthlyPrice: 600_000,
    topics: ['HTML5 va semantik belgilash', 'CSS, Flexbox va Grid', 'JavaScript asoslari', 'DOM va hodisalar', 'React va komponentlar', 'Git va loyihani joylashtirish'],
    color: '#2f49d1',
  },
  {
    id: 'c2',
    title: 'Python dasturlash',
    shortDescription: 'Python tili, maʼlumotlar bilan ishlash va avtomatlashtirish.',
    description:
      'Python sintaksisidan boshlab fayllar, maʼlumotlar bazasi va API bilan ishlashgacha. Telegram-bot va kichik veb-servis yozib, oʻrganganlarni amalda qoʻllaysiz.',
    level: 'Boshlangʻich',
    durationMonths: 5,
    scheduleText: 'Haftasiga 3 marta, 2 soatdan',
    teacher: 'Dilnoza Rahimova',
    monthlyPrice: 550_000,
    topics: ['Oʻzgaruvchilar va maʼlumot turlari', 'Funksiyalar va modullar', 'OOP asoslari', 'Fayllar va SQLite', 'Telegram-bot yaratish', 'Django bilan tanishuv'],
    color: '#0b7a5c',
  },
  {
    id: 'c3',
    title: 'Ingliz tili (IELTS)',
    shortDescription: 'IELTS imtihoniga 4 koʻnikma boʻyicha tizimli tayyorgarlik.',
    description:
      'Listening, Reading, Writing va Speaking boʻyicha strategiyalar. Har oy sinov imtihoni oʻtkaziladi va natija boʻyicha individual tavsiyalar beriladi.',
    level: 'Oʻrta (B1+)',
    durationMonths: 4,
    scheduleText: 'Haftasiga 3 marta, 1,5 soatdan',
    teacher: 'Malika Yusupova',
    monthlyPrice: 450_000,
    topics: ['Listening strategiyalari', 'Reading: skimming va scanning', 'Writing Task 1 va 2', 'Speaking Part 1–3', 'Akademik soʻz boyligi', 'Sinov imtihonlari'],
    color: '#c2255c',
  },
  {
    id: 'c4',
    title: 'Matematika (abituriyentlar uchun)',
    shortDescription: 'Kirish imtihonlariga test va masalalar orqali tayyorlov.',
    description:
      'Algebra va geometriyaning imtihonda uchraydigan barcha mavzulari. Har darsda test yechish texnikasi va vaqtni toʻgʻri taqsimlash mashq qilinadi.',
    level: 'Barcha darajalar',
    durationMonths: 8,
    scheduleText: 'Haftasiga 3 marta, 2 soatdan',
    teacher: 'Bekzod Tursunov',
    monthlyPrice: 400_000,
    topics: ['Algebraik ifodalar', 'Tenglama va tengsizliklar', 'Funksiyalar va grafiklar', 'Planimetriya', 'Stereometriya', 'Test yechish texnikasi'],
    color: '#b4470b',
  },
  {
    id: 'c5',
    title: 'Grafik dizayn',
    shortDescription: 'Figma, Photoshop va Illustrator bilan brend va reklama dizayni.',
    description:
      'Kompozitsiya, rang va tipografiya qoidalaridan boshlab logotip, ijtimoiy tarmoq postlari va UI maketlar yaratishgacha. Kurs oxirida shaxsiy portfolio tayyorlanadi.',
    level: 'Boshlangʻich',
    durationMonths: 4,
    scheduleText: 'Haftasiga 3 marta, 2 soatdan',
    teacher: 'Sardor Aliyev',
    monthlyPrice: 500_000,
    topics: ['Kompozitsiya va rang', 'Tipografiya', 'Adobe Photoshop', 'Adobe Illustrator', 'Figma va UI asoslari', 'Portfolio tayyorlash'],
    color: '#6741d9',
  },
  {
    id: 'c6',
    title: 'Rus tili',
    shortDescription: 'Soʻzlashuv va grammatika: kundalik muloqotdan ish yozishmasigacha.',
    description:
      'Grammatikani amaliy mashqlar orqali oʻrganasiz va har darsda suhbat qilasiz. Kichik guruhlarda har bir oʻquvchiga gapirish uchun yetarli vaqt ajratiladi.',
    level: 'Boshlangʻich',
    durationMonths: 6,
    scheduleText: 'Haftasiga 2 marta, 1,5 soatdan',
    teacher: 'Nodira Ismoilova',
    monthlyPrice: 350_000,
    topics: ['Alifbo va talaffuz', 'Kelishiklar', 'Fe’l zamonlari', 'Kundalik muloqot', 'Ish yozishmalari', 'Matn bilan ishlash'],
    color: '#0b7285',
  },
];

const STUDENT_NAMES = [
  'Azizbek Qodirov', 'Madina Ergasheva', 'Javohir Toshmatov', 'Sevara Nazarova', 'Shoxrux Abdullayev',
  'Gulnoza Saidova', 'Otabek Mirzayev', 'Nilufar Xolmatova', 'Doniyor Rustamov', 'Kamola Yoqubova',
  'Sherzod Hamidov', 'Dilfuza Karimova', 'Bobur Usmonov', 'Zarina Ahmedova', 'Islom Normatov',
  'Mohira Sobirova', 'Ulugʻbek Qosimov', 'Shahzoda Rahmonova', 'Akmal Fayzullayev', 'Feruza Jo‘rayeva',
  'Temur Ismoilov', 'Laylo Murodova', 'Asadbek Valiyev', 'Robiya Tojiboyeva',
];

/** Har doim bir xil "tasodifiy" sonlar beruvchi generator (mulberry32). */
function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSeed(): MockDB {
  const rnd = seededRandom(2026);
  const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1));
  const now = todayDate();
  const iso = toISO;

  // --- Foydalanuvchilar ---
  const operators = ['90', '91', '93', '94', '97', '99', '88', '33'];
  const users: UserRecord[] = [
    {
      id: 'u_admin',
      fullName: 'Administrator',
      phone: '+998 71 200 00 00',
      email: 'admin@digitaldream.uz',
      role: 'admin',
      createdAt: iso(addMonths(now, -12)),
      password: DEMO_ACCOUNTS.admin.password,
    },
  ];
  STUDENT_NAMES.forEach((fullName, i) => {
    const phone =
      i === 0
        ? DEMO_ACCOUNTS.student.login
        : `+998 ${operators[int(0, operators.length - 1)]} ${int(100, 999)} ${int(10, 99)} ${int(10, 99)}`;
    users.push({
      id: `s${i + 1}`,
      fullName,
      phone,
      role: 'student',
      // Oxirgi ikki oʻquvchi yaqinda roʻyxatdan oʻtgan (guruhsiz)
      createdAt: iso(addDays(now, i >= 22 ? -int(1, 4) : i === 0 ? -150 : -int(35, 340))),
      password: '1234',
    });
  });

  // --- Guruhlar ---
  const mk = (id: string, name: string, courseId: string, days: WeekDay[], time: string): Group => ({
    id,
    name,
    courseId,
    teacher: COURSES.find((c) => c.id === courseId)?.teacher ?? '',
    schedule: { days, time },
    studentIds: [],
    createdAt: iso(addMonths(now, -7)),
  });
  const groups: Group[] = [
    mk('g1', 'FE-101', 'c1', [1, 3, 5], '14:00'),
    mk('g2', 'PY-201', 'c2', [2, 4, 6], '16:00'),
    mk('g3', 'IELTS-7', 'c3', [1, 3, 5], '09:00'),
    mk('g4', 'MAT-12', 'c4', [2, 4, 6], '10:00'),
    mk('g5', 'DIZ-03', 'c5', [1, 3, 5], '18:00'),
  ];
  // Birinchi 22 oʻquvchini guruhlarga taqsimlaymiz, s1 qoʻshimcha IELTS guruhida ham
  for (let i = 0; i < 22; i++) groups[i % groups.length].studentIds.push(`s${i + 1}`);
  groups[2].studentIds.push('s1');

  // --- Davomat: oxirgi 4 hafta, dars kunlari boʻyicha (bugun hali belgilanmagan) ---
  const attendance: AttendanceRecord[] = [];
  for (const g of groups) {
    for (let back = 28; back >= 1; back--) {
      const day = addDays(now, -back);
      if (!g.schedule.days.includes(day.getDay() as WeekDay)) continue;
      for (const sid of g.studentIds) {
        const r = rnd();
        attendance.push({
          id: `a_${g.id}_${sid}_${iso(day)}`,
          groupId: g.id,
          studentId: sid,
          date: iso(day),
          status: r < 0.82 ? 'keldi' : r < 0.93 ? 'kelmadi' : 'sababli',
        });
      }
    }
  }

  // --- Toʻlovlar: har oy, oʻquvchi qoʻshilgan kundan boshlab ---
  const payments: Payment[] = [];
  let pid = 1;
  for (const g of groups) {
    const price = COURSES.find((c) => c.id === g.courseId)?.monthlyPrice ?? 0;
    for (const sid of g.studentIds) {
      const joinedDate = parseISO(users.find((u) => u.id === sid)!.createdAt);
      // Toʻlov sanalari: qoʻshilgan kun, +1 oy, +2 oy … bugungacha
      const cycles: Date[] = [];
      for (let k = 0; addMonths(joinedDate, k) <= now; k++) cycles.push(addMonths(joinedDate, k));
      cycles.forEach((due, idx) => {
        const isLast = idx === cycles.length - 1;
        const next = addMonths(due, 1);
        if (!isLast || rnd() < 0.82) {
          const paid = addDays(due, int(0, 3));
          payments.push({
            id: `p${pid++}`, studentId: sid, groupId: g.id, amount: price,
            paidDate: iso(paid > now ? now : paid), nextPaymentDate: iso(next), status: 'tolangan',
          });
          // Keyingi toʻlov 7 kun ichida boʻlsa — "kutilmoqda" yozuvi
          if (isLast && next <= addDays(now, 7)) {
            payments.push({
              id: `p${pid++}`, studentId: sid, groupId: g.id, amount: price,
              paidDate: null, nextPaymentDate: iso(next), status: 'kutilmoqda',
            });
          }
        } else {
          // Toʻlanmagan: muddati oʻtgan boʻlsa server "kechikkan" deb qaytaradi
          payments.push({
            id: `p${pid++}`, studentId: sid, groupId: g.id, amount: price,
            paidDate: null, nextPaymentDate: iso(due), status: 'kutilmoqda',
          });
        }
      });
    }
  }

  // --- Arizalar ---
  const applications: Application[] = [
    { id: 'ap1', fullName: 'Asadbek Valiyev', phone: users.find((u) => u.id === 's23')!.phone, courseId: 'c1', comment: 'Kechki guruh boʻlsa yaxshi', userId: 's23', createdAt: iso(addDays(now, -2)), status: 'yangi' },
    { id: 'ap2', fullName: 'Robiya Tojiboyeva', phone: users.find((u) => u.id === 's24')!.phone, courseId: 'c3', userId: 's24', createdAt: iso(addDays(now, -1)), status: 'yangi' },
    { id: 'ap3', fullName: 'Husan Ortiqov', phone: '+998 97 455 21 08', courseId: 'c2', comment: 'Dam olish kunlari qatnay olaman', createdAt: iso(addDays(now, -3)), status: 'yangi' },
    { id: 'ap4', fullName: 'Muslima Karimova', phone: '+998 93 610 77 42', courseId: 'c6', createdAt: iso(addDays(now, -9)), status: 'rad_etildi' },
  ];

  return { version: SEED_VERSION, users, courses: COURSES, groups, attendance, payments, applications };
}
