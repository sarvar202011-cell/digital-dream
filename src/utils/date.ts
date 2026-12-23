import type { ISODate, WeekDay } from '../types';

/* Sana bilan ishlash. Hammasi mahalliy vaqtda — toISOString() UTC boʻlgani uchun ishlatilmaydi. */

const pad = (n: number) => String(n).padStart(2, '0');

export const toISO = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function parseISO(s: ISODate): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function todayDate(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export const today = (): ISODate => toISO(todayDate());

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

/** Oy qoʻshish; 31-yanvar + 1 oy = 28/29-fevral (oy oxiridan oshib ketmaydi). */
export function addMonths(d: Date, n: number): Date {
  const x = new Date(d);
  const day = x.getDate();
  x.setDate(1);
  x.setMonth(x.getMonth() + n);
  const last = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate();
  x.setDate(Math.min(day, last));
  return x;
}

export const addMonthsISO = (s: ISODate, n: number): ISODate => toISO(addMonths(parseISO(s), n));

/** "2026-12-23" → "23.12.2026" */
export const formatDate = (s: ISODate | null | undefined): string => (s ? s.split('-').reverse().join('.') : '—');

export const MONTHS_SHORT = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyun', 'Iyul', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
export const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];

export const WEEKDAYS: Array<{ value: WeekDay; short: string; long: string }> = [
  { value: 1, short: 'Du', long: 'Dushanba' },
  { value: 2, short: 'Se', long: 'Seshanba' },
  { value: 3, short: 'Cho', long: 'Chorshanba' },
  { value: 4, short: 'Pa', long: 'Payshanba' },
  { value: 5, short: 'Ju', long: 'Juma' },
  { value: 6, short: 'Sh', long: 'Shanba' },
  { value: 0, short: 'Ya', long: 'Yakshanba' },
];

/** [1,3,5] → "Du, Cho, Ju" */
export const daysLabel = (days: WeekDay[]): string =>
  WEEKDAYS.filter((w) => days.includes(w.value)).map((w) => w.short).join(', ');

/** "2026-12" → "Dekabr 2026" */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${MONTHS[(m ?? 1) - 1]} ${y}`;
}
