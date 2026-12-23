/* =====================================================================
   Domen turlari (TypeScript interfeyslari)
   Backend qaysi texnologiyada yozilishidan qatʼi nazar, REST API shu
   shakldagi JSON obyektlarni qaytarishi kerak.
   ===================================================================== */

/** "YYYY-MM-DD" koʻrinishidagi sana satri (masalan, "2026-12-23"). */
export type ISODate = string;

export type Role = 'admin' | 'student';

/** Hafta kuni: 0 = Yakshanba, 1 = Dushanba … 6 = Shanba (JS Date.getDay() bilan bir xil). */
export type WeekDay = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type AttendanceStatus = 'keldi' | 'kelmadi' | 'sababli';
export type PaymentStatus = 'tolangan' | 'kutilmoqda' | 'kechikkan';
export type ApplicationStatus = 'yangi' | 'qabul_qilindi' | 'rad_etildi';

/** Tizim foydalanuvchisi (parol hech qachon clientga qaytarilmaydi). */
export interface User {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  role: Role;
  createdAt: ISODate;
}

export interface Course {
  id: string;
  title: string;
  shortDescription: string;
  description: string;
  level: string;
  durationMonths: number;
  /** Dars kunlari va vaqti haqida umumiy matn, masalan "Haftasiga 3 marta, 2 soatdan". */
  scheduleText: string;
  teacher: string;
  /** Ustozning telefon raqami (masalan, "+998 94 245 72 62"). */
  teacherPhone?: string;
  /** Amaldagi oylik narx (chegirma boʻlsa — chegirmali narx). */
  monthlyPrice: number;
  /** Chegirmagacha boʻlgan narx; faqat chegirma boʻlsa beriladi va ustidan chizib koʻrsatiladi. */
  oldPrice?: number;
  topics: string[];
  /** Kartochkalar uchun kurs rangi (hex). */
  color: string;
}

export interface Schedule {
  days: WeekDay[];
  /** "HH:MM" */
  time: string;
}

export interface Group {
  id: string;
  name: string;
  courseId: string;
  teacher: string;
  schedule: Schedule;
  studentIds: string[];
  createdAt: ISODate;
}

export interface AttendanceRecord {
  id: string;
  groupId: string;
  studentId: string;
  date: ISODate;
  status: AttendanceStatus;
}

/**
 * Toʻlov yozuvi.
 * - Toʻlangan boʻlsa: paidDate — toʻlangan kun, nextPaymentDate — keyingi toʻlov kuni.
 * - Toʻlanmagan boʻlsa: paidDate = null, nextPaymentDate — toʻlov muddati.
 *   Muddat oʻtib ketsa, server holatni avtomatik "kechikkan" qilib qaytaradi.
 */
export interface Payment {
  id: string;
  studentId: string;
  groupId: string;
  amount: number;
  paidDate: ISODate | null;
  nextPaymentDate: ISODate;
  status: PaymentStatus;
  note?: string;
}

/** Kursga yozilish arizasi (saytdan qoldirilgan). */
export interface Application {
  id: string;
  fullName: string;
  phone: string;
  courseId: string;
  /** Ixtiyoriy: ariza qabul qilinsa va toʻlov muddati oʻtsa, shu manzilga xat yuboriladi. */
  email?: string;
  comment?: string;
  userId?: string;
  createdAt: ISODate;
  status: ApplicationStatus;
}

/* ---------- Soʻrov (payload) turlari ---------- */

export interface AuthSession {
  user: User;
  token: string;
}

export interface LoginPayload {
  /** Telefon raqami, email yoki "admin". */
  login: string;
  password: string;
}

/** Administrator oʻz kirish maʼlumotlarini oʻzgartiradi; joriy parol har doim soʻraladi. */
export interface AccountUpdatePayload {
  userId: string;
  fullName: string;
  email: string;
  /** Boʻsh boʻlsa, parol oʻzgarmaydi. */
  newPassword?: string;
  currentPassword: string;
}

export interface AccountUpdateResult {
  user: User;
  /** Yangi email tasdiqlash xatidagi havola bosilgach kuchga kiradi. */
  emailPending: boolean;
}

export interface NewStudentPayload {
  fullName: string;
  phone: string;
  email?: string;
  /** Kabinet paroli — administrator oʻzi beradi (login — telefon raqami). */
  password: string;
  groupId?: string;
}

export interface AcceptApplicationPayload {
  groupId: string;
  /** Bu raqam bilan kabinet boʻlmasa, yangi kabinet paroli (majburiy). */
  password?: string;
}

export interface AcceptApplicationResult {
  application: Application;
  student: User;
  /** true — shu qabulda yangi kabinet ochildi (login va parolni oʻquvchiga berish kerak). */
  created: boolean;
  /**
   * Oʻquvchiga "ariza qabul qilindi" xati: sent — yuborildi, no-email — email berilmagan,
   * failed — yuborib boʻlmadi. Pochta ulanmagan rejimda (mock) qaytmaydi.
   */
  emailNotice?: 'sent' | 'no-email' | 'failed';
}

/** Toʻlov eslatmalari natijasi (api/notify-overdue.ts). */
export interface OverdueNotice {
  /** Muddati oʻtgan va hali xat yuborilmagan toʻlovlar. */
  overdue: number;
  sent: number;
  /** Oʻquvchida email yoʻq — xat yuborilmadi. */
  noEmail: number;
  failed: number;
}

export type GroupPayload = Pick<Group, 'name' | 'courseId' | 'teacher' | 'schedule'>;

export type PaymentPayload = Omit<Payment, 'id'>;

export interface ApplicationPayload {
  fullName: string;
  phone: string;
  courseId: string;
  email?: string;
  comment?: string;
  userId?: string;
}

export interface AttendanceSavePayload {
  groupId: string;
  date: ISODate;
  records: Array<{ studentId: string; status: AttendanceStatus }>;
}

export interface AttendanceFilter {
  groupId?: string;
  studentId?: string;
  date?: ISODate;
}

export interface PaymentFilter {
  studentId?: string;
  groupId?: string;
}

/* ---------- Hisobot turlari ---------- */

export interface DashboardStats {
  totalStudents: number;
  activeGroups: number;
  monthRevenue: number;
  prevMonthRevenue: number;
  /** Oʻtgan oyning xuddi shu kunigacha boʻlgan tushumi (adolatli taqqoslash uchun). */
  prevMonthToDateRevenue: number;
  paidCount: number;
  pendingCount: number;
  pendingAmount: number;
  overdueCount: number;
  overdueAmount: number;
  newApplications: number;
}

export interface RevenuePoint {
  /** "YYYY-MM" */
  month: string;
  label: string;
  total: number;
  count: number;
}

export interface StudentCabinet {
  user: User;
  groups: Array<{ group: Group; course: Course | null }>;
  attendance: AttendanceRecord[];
  payments: Payment[];
  applications: Application[];
}
