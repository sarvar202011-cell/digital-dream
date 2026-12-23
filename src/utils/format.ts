import type { ApplicationStatus, AttendanceStatus, PaymentStatus } from '../types';

/** 1250000 → "1 250 000 soʻm" */
export const money = (n: number): string => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} soʻm`;

/** 1250000 → "1,3 mln" (diagramma oʻqi uchun) */
export function compactMoney(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',').replace(',0', '')} mln`;
  if (n >= 1000) return `${Math.round(n / 1000)} ming`;
  return String(n);
}

/** Faqat raqamlarni qoldiradi. */
export const digits = (s: string): string => s.replace(/\D/g, '');

/** Telefonlarni solishtirish uchun oxirgi 9 raqam (+998 boʻlsa ham, boʻlmasa ham). */
export const phoneKey = (s: string): string => digits(s).slice(-9);

/** "901234567" yoki "+998901234567" → "+998 90 123 45 67" */
export function formatPhone(s: string): string {
  const d = phoneKey(s);
  if (d.length !== 9) return s.trim();
  return `+998 ${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 7)} ${d.slice(7)}`;
}

export const uid = (prefix: string): string =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Tailwind klasslarini shart bilan birlashtirish. */
export const cn = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ');

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  tolangan: 'Toʻlangan',
  kutilmoqda: 'Kutilmoqda',
  kechikkan: 'Kechikkan',
};

export const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = {
  keldi: 'Keldi',
  kelmadi: 'Kelmadi',
  sababli: 'Sababli',
};

export const APPLICATION_LABEL: Record<ApplicationStatus, string> = {
  yangi: 'Yangi',
  qabul_qilindi: 'Qabul qilindi',
  rad_etildi: 'Rad etildi',
};

export function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return 'Nomaʼlum xatolik yuz berdi';
}
